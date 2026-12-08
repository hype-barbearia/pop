-- Hype SuperApp · 032 · rotinas (pg_cron), fila do n8n (ADR-003/009), avisos à equipe, painel do dono e painel técnico
-- Desenho: 06-integracoes.md, 07-arquitetura.md §monitoramento, 02-processos/08. Os fluxos começam desligados (ligam na Configuração).

/* ---------------- Fila de eventos para o n8n ---------------- */
-- O n8n lê o que ainda não foi entregue e confirma. Sem n8n configurado, a fila só acumula (o painel técnico mostra).
create or replace function eventos_para_n8n(limite int default 100) returns setof eventos
language sql security definer set search_path = public as $$
  select * from eventos where enviado_n8n_em is null and registrado_em > now() - interval '7 days' order by id limit limite $$;

create or replace function confirmar_eventos_n8n(ids bigint[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update eventos set enviado_n8n_em = now() where id = any(ids) and enviado_n8n_em is null;
  get diagnostics n = row_count;
  return n;
end $$;

-- Empurra para o webhook do n8n, se a URL estiver em privado.config ('n8n_webhook'). Sem URL, não faz nada.
create or replace function disparar_n8n() returns void
language plpgsql security definer set search_path = public, privado as $$
declare url text; segredo text;
begin
  select valor into url from privado.config where chave = 'n8n_webhook';
  if url is null then return; end if;
  select valor into segredo from privado.config where chave = 'n8n_segredo';
  if not exists (select 1 from eventos where enviado_n8n_em is null) and not exists (select 1 from envios where status = 'agendado' and agendado_para <= now()) then return; end if;
  perform net.http_post(url := url, headers := jsonb_build_object('Content-Type', 'application/json', 'x-hype-segredo', coalesce(segredo, '')), body := '{"acao":"processar"}'::jsonb);
exception when others then
  insert into erros_app (msg, ctx) values ('disparar_n8n: ' || sqlerrm, 'rotina');
end $$;

/* ---------------- Rotinas ---------------- */
-- A cada 10 minutos: pedidos de nota, confirmações de amanhã, avisos de conversa parada e tarefas vencendo
create or replace function rotina_frequente() returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_nota int := 0; n_conf int := 0; n_aviso int := 0; x record; g record;
begin
  -- S1: pedido de nota X horas depois de fechar a comanda
  for x in select k.id, k.cliente_id, k.fechada_em from comandas k join clientes c on c.id = k.cliente_id
           where k.status = 'fechada' and k.fechada_em between now() - interval '1 day' and now() - make_interval(hours => param_num('horas_apos_atendimento', 2)::int)
             and exists (select 1 from comanda_itens i where i.comanda_id = k.id and i.tipo = 'servico') loop
    if agendar_envio('S1', x.cliente_id, x.id::text, jsonb_build_object('nome', (select split_part(nome, ' ', 1) from clientes where id = x.cliente_id))) is not null then n_nota := n_nota + 1; end if;
  end loop;
  -- C4: confirmação na véspera, a partir das 10h
  if extract(hour from now() at time zone 'America/Recife') >= 10 then
    for g in select a.id, a.cliente_id, a.inicio, p.nome barbeiro from agendamentos a join pessoas p on p.id = a.barbeiro_id
             where a.status = 'marcado' and dia_recife(a.inicio) = hoje() + 1 and a.cliente_id is not null loop
      if agendar_envio('C4', g.cliente_id, g.id::text, jsonb_build_object('nome', (select split_part(nome, ' ', 1) from clientes where id = g.cliente_id),
          'data', to_char(g.inicio at time zone 'America/Recife', 'DD/MM'), 'hora', to_char(g.inicio at time zone 'America/Recife', 'HH24:MI'), 'barbeiro', split_part(g.barbeiro, ' ', 1))) is not null then
        n_conf := n_conf + 1;
      end if;
    end loop;
  end if;
  -- Conversa esperando humano além do prazo: avisa a gerência no app
  for x in select c.id, c.contato, c.passada_em from conversas c where c.estado = 'aguardando_humano'
           and c.passada_em < now() - make_interval(mins => param_num('prazo_resposta_humana', 120)::int) loop
    for g in select id from pessoas where ativo and papel in ('socio','gerente') loop
      perform notificar(g.id, 'conversa:' || x.id || ':' || g.id, 'Conversa esperando resposta', 'Um cliente está esperando no WhatsApp desde ' || to_char(x.passada_em at time zone 'America/Recife', 'HH24:MI') || '.');
      n_aviso := n_aviso + 1;
    end loop;
  end loop;
  perform disparar_n8n();
  return jsonb_build_object('pedidos_nota', n_nota, 'confirmacoes', n_conf, 'avisos', n_aviso);
end $$;

-- Uma vez por dia (06h em Recife): assinaturas, situação dos clientes, healthscore no dia 1, pré-cálculo das comissões, avisos de tarefas atrasadas
create or replace function rotina_diaria() returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb := '{}'; d int := extract(day from hoje()); g record; atras int;
begin
  begin r := r || jsonb_build_object('assinaturas', rotina_assinaturas()); exception when others then r := r || jsonb_build_object('erro_assinaturas', sqlerrm); end;
  begin r := r || jsonb_build_object('situacoes', atualizar_situacoes()); exception when others then r := r || jsonb_build_object('erro_situacoes', sqlerrm); end;
  if d = 1 then
    begin r := r || jsonb_build_object('healthscores', calcular_healthscores((hoje() - 1))); exception when others then r := r || jsonb_build_object('erro_healthscore', sqlerrm); end;
    -- fecha a 2ª quinzena do mês anterior (calcula; a publicação é da gerência)
    begin perform calcular_quinzena(inicio_quinzena(hoje() - 1)); exception when others then r := r || jsonb_build_object('erro_quinzena', sqlerrm); end;
  elsif d = 16 then
    begin perform calcular_quinzena(inicio_quinzena(hoje() - 1)); exception when others then r := r || jsonb_build_object('erro_quinzena', sqlerrm); end;
  end if;
  select count(*) into atras from tarefas where status in ('aberta','em_andamento') and prazo < now();
  if atras > 0 then
    for g in select id from pessoas where ativo and papel in ('socio','gerente') loop
      perform notificar(g.id, 'tarefas_atrasadas:' || hoje() || ':' || g.id, atras || ' tarefa(s) de cliente atrasada(s)', 'Veja em Clientes › Tarefas.');
    end loop;
  end if;
  insert into eventos (tipo, ator_tipo, dados, enviado_n8n_em) values ('rotina.diaria', 'sistema', r || jsonb_build_object('tarefas_atrasadas', atras), now());
  return r;
end $$;

do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    if not exists (select 1 from cron.job where jobname = 'hype_sa_frequente') then
      perform cron.schedule('hype_sa_frequente', '*/10 * * * *', $c$ select public.rotina_frequente(); $c$);
    end if;
    if not exists (select 1 from cron.job where jobname = 'hype_sa_diaria') then
      perform cron.schedule('hype_sa_diaria', '0 9 * * *', $c$ select public.rotina_diaria(); $c$);   -- 06h em Recife
    end if;
  end if;
end $$;

/* ---------------- Painel do dono ---------------- */
create or replace function painel_dono(mes date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare m date := date_trunc('month', coalesce(mes, hoje()))::date; f date := (date_trunc('month', coalesce(mes, hoje())) + interval '1 month - 1 day')::date;
  ativos int; inicio_mes int; cancel int;
begin
  perform exigir(ve_tudo(), 'Sem permissão.');
  select count(*) into ativos from assinaturas where status in ('ativa','em_falha');
  select count(*) into cancel from assinaturas where cancelada_em::date between m and f;
  select count(*) into inicio_mes from assinaturas where data_adesao < m and (cancelada_em is null or cancelada_em::date >= m) and status <> 'pendente';
  return jsonb_build_object(
    'mes', m,
    'assinantes_ativos', ativos,
    'em_falha', (select count(*) from assinaturas where status = 'em_falha'),
    'suspensas', (select count(*) from assinaturas where status = 'suspensa'),
    'mrr', (select coalesce(sum(valor), 0) from assinaturas where status in ('ativa','em_falha')),
    'novas_assinaturas', (select count(*) from assinaturas where data_adesao between m and f and status <> 'pendente'),
    'cancelamentos', cancel,
    'churn_pct', case when inicio_mes > 0 then round(100.0 * cancel / inicio_mes, 1) else 0 end,
    'receita_assinaturas', (select coalesce(sum(valor), 0) from cobrancas_assinatura where status = 'aprovada' and dia_recife(pago_em) between m and f),
    'receita_balcao', (select coalesce(sum(total), 0) from comandas where status = 'fechada' and caixa_data between m and f),
    'atendimentos', (select count(*) from comandas where status = 'fechada' and caixa_data between m and f),
    'ticket_medio', (select coalesce(round(avg(total), 2), 0) from comandas where status = 'fechada' and caixa_data between m and f and total > 0),
    'despesas', (select coalesce(sum(valor), 0) from lancamentos where tipo = 'saida' and not estornado and data between m and f),
    'entradas', (select coalesce(sum(valor), 0) from lancamentos where tipo = 'entrada' and not estornado and data between m and f),
    'nps', (select case when count(*) = 0 then null else round(100.0 * (count(*) filter (where nota >= 9) - count(*) filter (where nota <= 6)) / count(*)) end
      from notas where em::date between m and f),
    'notas', (select count(*) from notas where em::date between m and f),
    'clientes_risco', (select count(*) from clientes where situacao = 'risco'),
    'clientes_atencao', (select count(*) from clientes where situacao = 'atencao'),
    'leads_mes', (select count(*) from clientes where criado_em::date between m and f and anonimizado_em is null),
    'oportunidades_abertas', (select count(*) from oportunidades where status = 'aberta'),
    'tarefas_abertas', (select count(*) from tarefas where status in ('aberta','em_andamento')),
    'tarefas_atrasadas', (select count(*) from tarefas where status in ('aberta','em_andamento') and prazo < now()),
    'conversas_esperando', (select count(*) from conversas where estado = 'aguardando_humano'),
    'contas_vencendo', (select count(*) from contas where status = 'aberta' and vencimento <= hoje() + 7),
    'divergencias', (select count(*) from divergencias where status = 'aberta'),
    'uso_planos', coalesce((select jsonb_agg(x) from (
      select p.nome plano, count(distinct a.id) assinantes, coalesce(sum(a.valor), 0) receita,
        (select count(*) from comanda_itens i join comandas k on k.id = i.comanda_id where i.coberto_plano and k.status = 'fechada' and k.caixa_data between m and f
           and i.assinatura_id in (select id from assinaturas where plano_id = p.id)) usos
      from planos p left join assinaturas a on a.plano_id = p.id and a.status in ('ativa','em_falha') group by p.id, p.nome order by p.nome) x), '[]'));
end $$;

/* ---------------- Painel técnico (consultor) ---------------- */
create or replace function painel_tecnico() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare jobs jsonb;
begin
  perform exigir(sou_dono() or sou_consultor(), 'Sem permissão.');
  begin
    select jsonb_agg(jsonb_build_object('rotina', j.jobname, 'ultima', d.start_time, 'status', d.status, 'mensagem', left(d.return_message, 200)))
    into jobs from cron.job j left join lateral (select * from cron.job_run_details r where r.jobid = j.jobid order by r.start_time desc limit 1) d on true
    where j.jobname like 'hype_%';
  exception when others then jobs := '[]';
  end;
  return jsonb_build_object(
    'eventos_na_fila', (select count(*) from eventos where enviado_n8n_em is null),
    'evento_mais_antigo', (select min(registrado_em) from eventos where enviado_n8n_em is null),
    'envios', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from envios where criado_em > now() - interval '7 days' group by status) x),
    'envios_retidos', coalesce((select jsonb_agg(jsonb_build_object('motivo', motivo_retencao, 'n', n)) from (select motivo_retencao, count(*) n from envios where status = 'retido' and criado_em > now() - interval '7 days' group by 1) x), '[]'),
    'webhooks_com_erro', (select count(*) from webhooks_recebidos where erro is not null and recebido_em > now() - interval '7 days'),
    'webhooks_pendentes', (select count(*) from webhooks_recebidos where processado_em is null and erro is null),
    'erros_app_hoje', (select count(*) from erros_app where em::date = hoje()),
    'fluxos', (select jsonb_agg(jsonb_build_object('codigo', codigo, 'nome', nome, 'ligado', ligado) order by codigo) from fluxos),
    'n8n_configurado', exists (select 1 from privado.config where chave = 'n8n_webhook'),
    'importacoes', coalesce((select jsonb_agg(to_jsonb(i) - 'erros' order by i.em desc) from (select * from importacoes order by em desc limit 5) i), '[]'),
    'rotinas', coalesce(jobs, '[]'));
end $$;

-- Liga/desliga fluxo (só o dono)
create or replace function ligar_fluxo(codigo text, ligado boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_dono(), 'Só o dono liga e desliga automações.');
  update fluxos f set ligado = ligar_fluxo.ligado where f.codigo = ligar_fluxo.codigo;
  insert into alteracoes_config (tabela, chave, antes, depois, por) values ('fluxos', codigo, jsonb_build_object('ligado', not ligado), jsonb_build_object('ligado', ligado), eu());
end $$;

do $$
declare f text;
begin
  foreach f in array array['painel_dono(date)','painel_tecnico()','ligar_fluxo(text,boolean)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
  revoke execute on function eventos_para_n8n(integer), confirmar_eventos_n8n(bigint[]), disparar_n8n(), rotina_frequente(), rotina_diaria() from public, anon, authenticated;
  grant execute on function eventos_para_n8n(integer), confirmar_eventos_n8n(bigint[]), rotina_frequente(), rotina_diaria() to service_role;
end $$;
