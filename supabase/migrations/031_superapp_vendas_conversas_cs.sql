-- Hype SuperApp · 031 · vendas (funil, campanhas, indicações), conversas (WhatsApp/IA/humano), envios e CS (tarefas, notas, saúde, eventos da casa)
-- Desenho: 02-processos/06, 07, 08; 03-dominio-e-dados.md §3.3. Decisões D-17, D-23, D-24, D-36, D-37, D-41; H-07 (situação), H-50 (healthscore).

/* ---------------- Tarefas (usada pelas assinaturas, conversas e CS) ---------------- */
create table if not exists tarefas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null,                             -- risco, nota_baixa, cobranca, troca_plano, cancelamento, lgpd, ligar, conversa, outro
  cliente_id uuid references clientes(id) on delete set null,
  titulo text not null,
  detalhe text,
  responsavel_funcao text not null default 'gerente' check (responsavel_funcao in ('gerente','balcao','plantao','dono','dev')),
  responsavel_id text references pessoas(id),
  prazo timestamptz,
  status text not null default 'aberta' check (status in ('aberta','em_andamento','concluida','cancelada')),
  resultado text,
  ref_tabela text, ref_id text,
  criado_por text references pessoas(id), criado_em timestamptz not null default now(),
  concluido_por text references pessoas(id), concluido_em timestamptz
);
create index if not exists tarefas_abertas on tarefas (status, prazo) where status in ('aberta','em_andamento');
create unique index if not exists tarefas_uma_aberta on tarefas (tipo, cliente_id, coalesce(ref_id, '')) where status in ('aberta','em_andamento');

create or replace function criar_tarefa(tipo text, cliente uuid, titulo text, responsavel_funcao text default 'gerente', prazo timestamptz default null,
  ref_tabela text default null, ref_id text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare novo uuid;
begin
  -- uma tarefa aberta por tipo, cliente e referência: não duplica
  select id into novo from tarefas t where t.tipo = criar_tarefa.tipo and t.cliente_id is not distinct from cliente and coalesce(t.ref_id, '') = coalesce(criar_tarefa.ref_id, '')
    and t.status in ('aberta','em_andamento');
  if novo is not null then return novo; end if;
  insert into tarefas (tipo, cliente_id, titulo, responsavel_funcao, prazo, ref_tabela, ref_id, criado_por)
  values (tipo, cliente, titulo, coalesce(responsavel_funcao, 'gerente'), coalesce(prazo, now() + interval '1 day'), ref_tabela, ref_id, eu())
  returning id into novo;
  perform registrar_evento('tarefa.criada', cliente, 'tarefas', novo::text, jsonb_build_object('tipo', tipo, 'titulo', titulo));
  return novo;
end $$;

create or replace function nova_tarefa(dados jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(le_operacao(), 'Sem permissão.');
  perform exigir(coalesce(trim(dados->>'titulo'), '') <> '', 'Escreva a tarefa.');
  return criar_tarefa(coalesce(dados->>'tipo', 'outro'), nullif(dados->>'cliente_id', '')::uuid, trim(dados->>'titulo'),
    coalesce(dados->>'responsavel_funcao', 'gerente'), coalesce(nullif(dados->>'prazo', '')::timestamptz, now() + interval '1 day'), null,
    case when coalesce(dados->>'tipo', 'outro') = 'outro' then gen_random_uuid()::text end);
end $$;

create or replace function concluir_tarefa(tarefa uuid, resultado text, reabrir_em_dias int default null) returns void
language plpgsql security definer set search_path = public as $$
declare t tarefas;
begin
  perform exigir(le_operacao(), 'Sem permissão.');
  perform exigir(coalesce(trim(resultado), '') <> '', 'Escreva o que foi feito.');
  update tarefas set status = 'concluida', resultado = concluir_tarefa.resultado, concluido_por = eu(), concluido_em = now()
  where id = tarefa and status in ('aberta','em_andamento') returning * into t;
  perform exigir(t.id is not null, 'Tarefa não encontrada ou já concluída.');
  perform registrar_evento('tarefa.concluida', t.cliente_id, 'tarefas', t.id::text, jsonb_build_object('tipo', t.tipo, 'resultado', resultado));
  if reabrir_em_dias is not null and reabrir_em_dias > 0 then
    insert into tarefas (tipo, cliente_id, titulo, responsavel_funcao, prazo, ref_tabela, ref_id, criado_por)
    values (t.tipo, t.cliente_id, 'Acompanhar: ' || t.titulo, t.responsavel_funcao, now() + make_interval(days => reabrir_em_dias), t.ref_tabela, coalesce(t.ref_id, '') || ':acomp', eu());
  end if;
end $$;

create or replace function assumir_tarefa(tarefa uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(le_operacao(), 'Sem permissão.');
  update tarefas set status = 'em_andamento', responsavel_id = eu() where id = tarefa and status in ('aberta','em_andamento');
end $$;

create or replace function cancelar_tarefa(tarefa uuid, motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_gerencia(), 'Só a gerência cancela tarefas.');
  update tarefas set status = 'cancelada', resultado = motivo, concluido_por = eu(), concluido_em = now() where id = tarefa and status in ('aberta','em_andamento');
end $$;

/* ---------------- Vendas: funis, oportunidades, campanhas, indicações ---------------- */
create table if not exists funis (
  id serial primary key,
  nome text not null unique,
  ativo boolean not null default true
);
create table if not exists funil_etapas (
  id serial primary key,
  funil_id int not null references funis(id) on delete cascade,
  nome text not null,
  ordem int not null default 0,
  prazo_horas int,                    -- tempo sem andar que gera alerta
  unique (funil_id, nome)
);
insert into funis (nome) values ('Assinatura'), ('Primeira visita') on conflict do nothing;
insert into funil_etapas (funil_id, nome, ordem, prazo_horas)
select f.id, e.nome, e.ordem, e.prazo from funis f, (values ('Novo contato', 1, 2), ('Em conversa', 2, 24), ('Visita agendada', 3, 72), ('Proposta feita', 4, 48)) e(nome, ordem, prazo)
where f.nome = 'Assinatura' on conflict do nothing;
insert into funil_etapas (funil_id, nome, ordem, prazo_horas)
select f.id, e.nome, e.ordem, e.prazo from funis f, (values ('Novo contato', 1, 2), ('Em conversa', 2, 24), ('Agendado', 3, 72)) e(nome, ordem, prazo)
where f.nome = 'Primeira visita' on conflict do nothing;

create table if not exists campanhas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  canal text not null default 'Meta',            -- Meta, Google, Instagram orgânico, Parceria, Evento
  id_externo text unique,
  objetivo text,
  inicio date, fim date,
  orcamento numeric(12,2),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'clientes_origem_campanha_fk') then
    alter table clientes add constraint clientes_origem_campanha_fk foreign key (origem_campanha_id) references campanhas(id) on delete set null;
  end if;
end $$;

create table if not exists gastos_diarios (
  campanha_id uuid not null references campanhas(id) on delete cascade,
  data date not null,
  gasto numeric(12,2) not null default 0,
  impressoes int, cliques int, resultados int,
  atualizado_em timestamptz not null default now(),
  primary key (campanha_id, data)
);

create table if not exists oportunidades (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id) on delete cascade,
  funil_id int not null references funis(id),
  etapa_id int references funil_etapas(id),
  status text not null default 'aberta' check (status in ('aberta','convertida','perdida')),
  responsavel_id text references pessoas(id),
  interesse text,                               -- plano ou serviço de interesse
  valor numeric(12,2),
  motivo_perda text,
  conversao text check (conversao in ('assinatura','avulso')),
  etapa_desde timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  fechado_em timestamptz
);
create unique index if not exists oportunidade_uma_aberta on oportunidades (cliente_id, funil_id) where status = 'aberta';

create or replace function abrir_oportunidade(cliente uuid, funil text default 'Assinatura', interesse text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare f funis; novo uuid;
begin
  perform exigir(le_operacao() or ator_tipo() = 'sistema', 'Sem permissão.');
  select * into f from funis where nome = funil;
  perform exigir(f.id is not null, 'Funil não encontrado.');
  select id into novo from oportunidades where cliente_id = cliente and funil_id = f.id and status = 'aberta';
  if novo is not null then return novo; end if;
  insert into oportunidades (cliente_id, funil_id, etapa_id, interesse, responsavel_id)
  values (cliente, f.id, (select id from funil_etapas where funil_id = f.id order by ordem limit 1), interesse, case when ator_tipo() = 'pessoa' then eu() end)
  returning id into novo;
  perform registrar_evento('oportunidade.aberta', cliente, 'oportunidades', novo::text, jsonb_build_object('funil', funil, 'interesse', interesse));
  return novo;
end $$;

create or replace function mover_oportunidade(oportunidade uuid, etapa int) returns void
language plpgsql security definer set search_path = public as $$
declare o oportunidades;
begin
  perform exigir(le_operacao(), 'Sem permissão.');
  update oportunidades set etapa_id = etapa, etapa_desde = now(), responsavel_id = coalesce(responsavel_id, eu())
  where id = oportunidade and status = 'aberta' and exists (select 1 from funil_etapas e where e.id = etapa and e.funil_id = oportunidades.funil_id)
  returning * into o;
  perform exigir(o.id is not null, 'Oportunidade ou etapa inválida.');
  perform registrar_evento('oportunidade.etapa', o.cliente_id, 'oportunidades', o.id::text, jsonb_build_object('etapa', (select nome from funil_etapas where id = etapa)));
end $$;

create or replace function perder_oportunidade(oportunidade uuid, motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare o oportunidades;
begin
  perform exigir(le_operacao(), 'Sem permissão.');
  perform exigir(coalesce(trim(motivo), '') <> '', 'Escolha o motivo da perda.');
  update oportunidades set status = 'perdida', motivo_perda = motivo, fechado_em = now() where id = oportunidade and status = 'aberta' returning * into o;
  perform exigir(o.id is not null, 'Oportunidade não está aberta.');
  perform registrar_evento('oportunidade.perdida', o.cliente_id, 'oportunidades', o.id::text, jsonb_build_object('motivo', motivo));
end $$;

create table if not exists conversoes_enviadas (
  id bigserial primary key,
  cliente_id uuid references clientes(id) on delete set null,
  evento_id bigint references eventos(id) on delete set null,
  destino text not null check (destino in ('meta','google')),
  status text not null default 'enviada' check (status in ('enviada','aceita','rejeitada')),
  resposta jsonb,
  em timestamptz not null default now()
);

create table if not exists indicacoes (
  id uuid primary key default gen_random_uuid(),
  indicador_id uuid not null references clientes(id) on delete cascade,
  indicado_id uuid not null references clientes(id) on delete cascade,
  status text not null default 'pendente' check (status in ('pendente','convertida','expirada')),
  criado_em timestamptz not null default now(),
  convertida_em timestamptz,
  unique (indicado_id)
);

create table if not exists beneficios (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id) on delete cascade,
  indicacao_id uuid references indicacoes(id) on delete set null,
  oferta_id uuid references ofertas(id),
  descricao text not null,
  status text not null default 'liberado' check (status in ('liberado','usado','expirado')),
  valido_ate date,
  usado_em timestamptz, comanda_id uuid references comandas(id),
  criado_em timestamptz not null default now()
);

create or replace function registrar_indicacao(indicador uuid, indicado uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare novo uuid;
begin
  perform exigir(le_operacao() or ator_tipo() = 'sistema', 'Sem permissão.');
  perform exigir(indicador <> indicado, 'O cliente não pode indicar a si mesmo.');
  insert into indicacoes (indicador_id, indicado_id) values (indicador, indicado) on conflict (indicado_id) do nothing returning id into novo;
  update clientes set indicador_id = indicador, origem_canal = coalesce(origem_canal, 'Indicação') where id = indicado and indicador_id is null;
  if novo is not null then perform registrar_evento('indicacao.feita', indicador, 'indicacoes', novo::text, jsonb_build_object('indicado', indicado), true); end if;
  return novo;
end $$;

create or replace function usar_beneficio(beneficio uuid, comanda uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare b beneficios;
begin
  perform exigir(sou_balcao(), 'Sem permissão.');
  update beneficios set status = 'usado', usado_em = now(), comanda_id = comanda where id = beneficio and status = 'liberado' returning * into b;
  perform exigir(b.id is not null, 'Benefício não está disponível.');
  perform registrar_evento('beneficio.usado', b.cliente_id, 'beneficios', b.id::text, jsonb_build_object('descricao', b.descricao), true);
end $$;

-- Conversão (primeiro pagamento): fecha a oportunidade e libera o benefício de quem indicou
create or replace function ao_converter() returns trigger language plpgsql security definer set search_path = public as $$
declare i indicacoes; tipo_ text := coalesce(new.dados->>'tipo', 'avulso');
begin
  if new.tipo <> 'conversao' or new.cliente_id is null then return new; end if;
  update oportunidades set status = 'convertida', conversao = case when tipo_ = 'assinatura' then 'assinatura' else 'avulso' end, fechado_em = now(),
    valor = nullif(new.dados->>'valor', '')::numeric
  where cliente_id = new.cliente_id and status = 'aberta';
  update indicacoes set status = 'convertida', convertida_em = now() where indicado_id = new.cliente_id and status = 'pendente' returning * into i;
  if i.id is not null then
    insert into beneficios (cliente_id, indicacao_id, descricao, valido_ate)
    values (i.indicador_id, i.id, param_txt('beneficio_indicacao', 'Benefício por indicação'), hoje() + param_num('beneficio_validade_dias', 90)::int);
    insert into eventos (cliente_id, tipo, ator_tipo, ref_tabela, ref_id, dados, visivel_barbeiro)
    values (i.indicador_id, 'beneficio.liberado', 'sistema', 'indicacoes', i.id::text, jsonb_build_object('indicado', new.cliente_id), true);
  end if;
  return new;
end $$;
drop trigger if exists ao_converter on eventos;
create trigger ao_converter after insert on eventos for each row when (new.tipo = 'conversao') execute function ao_converter();

insert into parametros (chave, valor, tipo, modulo, descricao) values
 ('beneficio_indicacao', '"Um acabamento cortesia"', 'texto', 'vendas', 'Benefício de quem indica, quando o indicado converte [HIPÓTESE H-117]'),
 ('beneficio_validade_dias', '90', 'inteiro', 'vendas', 'Validade do benefício de indicação, em dias [HIPÓTESE H-117]')
on conflict (chave) do nothing;

create or replace function registrar_gasto(campanha text, data date, gasto numeric, impressoes int default null, cliques int default null, resultados int default null, nome text default null) returns void
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  perform exigir(sou_gerencia() or ator_tipo() = 'sistema', 'Sem permissão.');
  select id into cid from campanhas where id_externo = campanha or id::text = campanha;
  if cid is null then
    insert into campanhas (nome, id_externo) values (coalesce(nome, campanha), campanha) returning id into cid;
  end if;
  insert into gastos_diarios (campanha_id, data, gasto, impressoes, cliques, resultados) values (cid, data, gasto, impressoes, cliques, resultados)
  on conflict (campanha_id, data) do update set gasto = excluded.gasto, impressoes = excluded.impressoes, cliques = excluded.cliques, resultados = excluded.resultados, atualizado_em = now();
end $$;

-- Custo por canal e campanha (processo 06): gasto, leads, conversões, custo por conversão
create or replace function relatorio_canais(ini date, fim date) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when not ve_tudo() then null else jsonb_build_object(
    'canais', coalesce((select jsonb_agg(x) from (
      select coalesce(c.origem_canal, 'Sem origem') canal, count(*) leads,
        count(*) filter (where exists (select 1 from eventos e where e.cliente_id = c.id and e.tipo = 'conversao')) conversoes,
        count(*) filter (where exists (select 1 from assinaturas a where a.cliente_id = c.id and a.status in ('ativa','em_falha'))) assinantes
      from clientes c where c.criado_em::date between ini and fim and c.anonimizado_em is null group by 1 order by 2 desc) x), '[]'),
    'campanhas', coalesce((select jsonb_agg(y) from (
      select k.nome, k.canal, coalesce((select sum(gasto) from gastos_diarios g where g.campanha_id = k.id and g.data between ini and fim), 0) gasto,
        (select count(*) from clientes c where c.origem_campanha_id = k.id and c.criado_em::date between ini and fim) leads,
        (select count(*) from clientes c where c.origem_campanha_id = k.id and exists (select 1 from eventos e where e.cliente_id = c.id and e.tipo = 'conversao'
          and e.ocorrido_em::date between ini and fim)) conversoes
      from campanhas k) y), '[]')) end $$;

/* ---------------- Conversas e mensagens (ADR-005, processo 07) ---------------- */
create table if not exists conversas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references clientes(id) on delete set null,
  canal text not null default 'whatsapp' check (canal in ('whatsapp','instagram')),
  contato text not null,                             -- telefone ou @
  estado text not null default 'ia' check (estado in ('ia','aguardando_humano','humano','encerrada')),
  responsavel_id text references pessoas(id),
  motivo_passagem text,
  passada_em timestamptz,
  ultima_msg_cliente timestamptz,
  ultima_msg timestamptz,
  nao_lidas int not null default 0,
  criado_em timestamptz not null default now()
);
create index if not exists conversas_estado on conversas (estado, ultima_msg desc);
create unique index if not exists conversa_aberta on conversas (canal, contato) where estado <> 'encerrada';

create table if not exists mensagens (
  id bigserial primary key,
  conversa_id uuid not null references conversas(id) on delete cascade,
  direcao text not null check (direcao in ('entrada','saida')),
  autor text not null check (autor in ('cliente','ia','pessoa','automacao')),
  pessoa_id text references pessoas(id),
  tipo text not null default 'texto' check (tipo in ('texto','midia','modelo')),
  texto text,
  midia_url text,
  status text not null default 'pendente' check (status in ('pendente','enviada','entregue','lida','falhou','recebida')),
  id_externo text unique,
  em timestamptz not null default now()
);
create index if not exists mensagens_conversa on mensagens (conversa_id, em);

-- Entrada: o n8n grava cada mensagem recebida ou enviada pela IA (só sistema)
create or replace function registrar_mensagem(dados jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare conv conversas; cli uuid; tel text; novo bigint; dir text := coalesce(dados->>'direcao', 'entrada'); canal_ text := coalesce(dados->>'canal', 'whatsapp');
begin
  perform exigir(ator_tipo() = 'sistema', 'Só a integração grava mensagens recebidas.');
  tel := case when canal_ = 'whatsapp' then normalizar_telefone(dados->>'contato') else dados->>'contato' end;
  if exists (select 1 from mensagens where id_externo = dados->>'id_externo') then return null; end if;
  select * into conv from conversas where canal = canal_ and contato = tel and estado <> 'encerrada';
  if conv.id is null then
    select id into cli from clientes where telefone = tel and canal_ = 'whatsapp';
    if cli is null and canal_ = 'whatsapp' and dir = 'entrada' then
      insert into clientes (telefone, nome, origem_canal, situacao) values (tel, coalesce(nullif(dados->>'nome', ''), 'Contato ' || right(tel, 4)), 'WhatsApp', 'lead') returning id into cli;
      perform registrar_evento('cliente.criado', cli, 'clientes', cli::text, jsonb_build_object('canal', 'WhatsApp'), false, null, null, 'integracao');
    end if;
    insert into conversas (cliente_id, canal, contato) values (cli, canal_, tel) returning * into conv;
  end if;
  insert into mensagens (conversa_id, direcao, autor, tipo, texto, midia_url, status, id_externo, em)
  values (conv.id, dir, coalesce(dados->>'autor', case when dir = 'entrada' then 'cliente' else 'ia' end), coalesce(dados->>'tipo', 'texto'), dados->>'texto', dados->>'midia_url',
    case when dir = 'entrada' then 'recebida' else coalesce(dados->>'status', 'enviada') end, nullif(dados->>'id_externo', ''), coalesce(nullif(dados->>'em', '')::timestamptz, now()))
  returning id into novo;
  update conversas set ultima_msg = now(), ultima_msg_cliente = case when dir = 'entrada' then now() else ultima_msg_cliente end,
    nao_lidas = case when dir = 'entrada' and estado <> 'ia' then nao_lidas + 1 else nao_lidas end where id = conv.id;
  if conv.cliente_id is not null then
    insert into eventos (cliente_id, tipo, ator_tipo, ref_tabela, ref_id, dados, enviado_n8n_em)
    values (conv.cliente_id, case when dir = 'entrada' then 'mensagem.recebida' else 'mensagem.enviada' end, case when dir = 'entrada' then 'cliente' else 'ia' end,
      'mensagens', novo::text, jsonb_build_object('trecho', left(dados->>'texto', 120)), now());   -- não volta para o n8n
  end if;
  return novo;
end $$;

create or replace function atualizar_status_mensagem(id_externo text, status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(ator_tipo() = 'sistema', 'Só a integração.');
  update mensagens m set status = atualizar_status_mensagem.status where m.id_externo = atualizar_status_mensagem.id_externo;
end $$;

-- A IA passa a conversa (ou a equipe puxa): fica aguardando alguém assumir
create or replace function passar_conversa(conversa uuid, motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare c conversas;
begin
  perform exigir(ator_tipo() = 'sistema' or le_operacao(), 'Sem permissão.');
  update conversas set estado = 'aguardando_humano', motivo_passagem = motivo, passada_em = now() where id = conversa and estado = 'ia' returning * into c;
  if c.id is null then return; end if;
  perform registrar_evento('conversa.passada', c.cliente_id, 'conversas', c.id::text, jsonb_build_object('motivo', motivo));
  perform criar_tarefa('conversa', c.cliente_id, 'Responder no WhatsApp: ' || coalesce(motivo, 'pedido de atendimento'), 'balcao',
    now() + make_interval(mins => param_num('prazo_resposta_humana', 120)::int), 'conversas', c.id::text);
end $$;

create or replace function assumir_conversa(conversa uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c conversas;
begin
  perform exigir(sou_balcao(), 'Só o balcão atende as conversas.');
  update conversas set estado = 'humano', responsavel_id = eu(), nao_lidas = 0 where id = conversa and estado in ('ia','aguardando_humano','humano') returning * into c;
  perform exigir(c.id is not null, 'Conversa encerrada.');
  update tarefas set status = 'em_andamento', responsavel_id = eu() where tipo = 'conversa' and ref_id = c.id::text and status = 'aberta';
  perform registrar_evento('conversa.assumida', c.cliente_id, 'conversas', c.id::text, '{}');
end $$;

-- A pessoa responde pelo painel; o n8n envia (outbox) e devolve o status
create or replace function responder_conversa(conversa uuid, texto text) returns bigint
language plpgsql security definer set search_path = public as $$
declare c conversas; novo bigint;
begin
  perform exigir(sou_balcao(), 'Só o balcão responde as conversas.');
  perform exigir(coalesce(trim(texto), '') <> '', 'Escreva a mensagem.');
  select * into c from conversas where id = conversa;
  perform exigir(c.estado = 'humano' and c.responsavel_id = eu(), 'Assuma a conversa antes de responder.');
  perform exigir(c.ultima_msg_cliente > now() - interval '24 hours', 'Fora da janela de 24 h do WhatsApp: use um modelo aprovado.');
  insert into mensagens (conversa_id, direcao, autor, pessoa_id, texto, status) values (c.id, 'saida', 'pessoa', eu(), trim(texto), 'pendente') returning id into novo;
  update conversas set ultima_msg = now(), nao_lidas = 0 where id = c.id;
  insert into eventos (cliente_id, tipo, ator_tipo, ator_id, ref_tabela, ref_id, dados)
  values (c.cliente_id, 'mensagem.enviar', 'pessoa', eu(), 'mensagens', novo::text, jsonb_build_object('canal', c.canal, 'contato', c.contato, 'texto', trim(texto)));
  return novo;
end $$;

create or replace function devolver_para_ia(conversa uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_balcao(), 'Sem permissão.');
  update conversas set estado = 'ia', responsavel_id = null where id = conversa and estado in ('humano','aguardando_humano');
  update tarefas set status = 'concluida', resultado = 'Devolvida para a IA', concluido_por = eu(), concluido_em = now()
  where tipo = 'conversa' and ref_id = conversa::text and status in ('aberta','em_andamento');
end $$;

create or replace function encerrar_conversa(conversa uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c conversas;
begin
  perform exigir(sou_balcao() or ator_tipo() = 'sistema', 'Sem permissão.');
  update conversas set estado = 'encerrada', nao_lidas = 0 where id = conversa and estado <> 'encerrada' returning * into c;
  update tarefas set status = 'concluida', resultado = 'Conversa encerrada', concluido_por = eu(), concluido_em = now()
  where tipo = 'conversa' and ref_id = conversa::text and status in ('aberta','em_andamento');
  if c.id is not null then perform registrar_evento('conversa.encerrada', c.cliente_id, 'conversas', c.id::text, '{}'); end if;
end $$;

create or replace function vincular_conversa(conversa uuid, cliente uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_balcao(), 'Sem permissão.');
  update conversas set cliente_id = cliente where id = conversa;
end $$;

/* ---------------- Modelos e envios automáticos (outbox com regras de frequência) ---------------- */
create table if not exists modelos_mensagem (
  id serial primary key,
  codigo text not null unique,
  fluxo text references fluxos(codigo),
  categoria text not null default 'utilidade' check (categoria in ('utilidade','marketing','autenticacao','servico')),
  texto text not null,
  nome_meta text,                         -- nome do modelo aprovado na Meta
  status_meta text not null default 'rascunho' check (status_meta in ('rascunho','enviado','aprovado','rejeitado')),
  ativo boolean not null default true,
  atualizado_em timestamptz not null default now()
);
insert into modelos_mensagem (codigo, fluxo, categoria, texto) values
 ('confirmacao', 'C4', 'utilidade', 'Oi, {nome}! Seu horário na Hype está marcado para {data} às {hora} com {barbeiro}. Responda 1 para confirmar ou 2 para remarcar.'),
 ('boas_vindas_assinante', 'C11', 'utilidade', 'Bem-vindo ao {plano}, {nome}! Agende pelo link {link} quando quiser.'),
 ('comprovante', 'F1', 'utilidade', 'Recebemos o pagamento de {valor} do seu plano {plano}. Obrigado!'),
 ('cobranca_recusada', 'F2', 'utilidade', 'Oi, {nome}. A cobrança do seu plano não passou. Atualize o cartão por este link: {link}'),
 ('pedido_nota', 'S1', 'utilidade', 'Oi, {nome}! De 0 a 10, quanto você recomendaria a Hype a um amigo?'),
 ('reativacao', 'S8', 'marketing', 'Oi, {nome}! Faz tempo que você não aparece. Que tal marcar um horário esta semana? {link}')
on conflict (codigo) do nothing;

create table if not exists envios (
  id bigserial primary key,
  chave text not null unique,                   -- fluxo + cliente + referência: não manda duas vezes
  fluxo text references fluxos(codigo),
  modelo_id int references modelos_mensagem(id),
  cliente_id uuid references clientes(id) on delete cascade,
  categoria text not null default 'utilidade',
  variaveis jsonb not null default '{}',
  status text not null default 'agendado' check (status in ('agendado','enviado','retido','falhou','cancelado')),
  motivo_retencao text,
  agendado_para timestamptz not null default now(),
  enviado_em timestamptz,
  custo_estimado numeric(8,4),
  criado_em timestamptz not null default now()
);
create index if not exists envios_fila on envios (status, agendado_para);

-- Agenda um envio respeitando: fluxo ligado, consentimento de marketing, limite semanal e janela de horário
create or replace function agendar_envio(fluxo text, cliente uuid, referencia text, variaveis jsonb default '{}', quando timestamptz default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare m modelos_mensagem; f fluxos; novo bigint; st text := 'agendado'; motivo text; q timestamptz := coalesce(quando, now()); hr time;
  ini time := param_txt('janela_envio_inicio', '09:00')::time; fim time := param_txt('janela_envio_fim', '20:00')::time;
begin
  perform exigir(ator_tipo() = 'sistema' or le_operacao(), 'Sem permissão.');
  select * into f from fluxos where codigo = fluxo;
  select * into m from modelos_mensagem where modelos_mensagem.fluxo = agendar_envio.fluxo and ativo order by id limit 1;
  if f.codigo is null or not f.ligado then st := 'retido'; motivo := 'Fluxo desligado'; end if;
  if st = 'agendado' and exists (select 1 from clientes where id = cliente and (anonimizado_em is not null or telefone is null)) then st := 'retido'; motivo := 'Cliente sem telefone'; end if;
  if st = 'agendado' and m.categoria = 'marketing' then
    if not coalesce((select aceito from consentimentos where cliente_id = cliente and tipo = 'marketing' order by em desc limit 1), false) then
      st := 'retido'; motivo := 'Sem consentimento de marketing';
    elsif (select count(*) from envios where cliente_id = cliente and categoria = 'marketing' and status = 'enviado' and enviado_em > now() - interval '7 days')
        >= param_num('limite_envios_semana', 2) then
      st := 'retido'; motivo := 'Limite semanal de mensagens';
    end if;
  end if;
  hr := (q at time zone 'America/Recife')::time;
  if hr < ini then q := ((q at time zone 'America/Recife')::date + ini) at time zone 'America/Recife';
  elsif hr > fim then q := ((q at time zone 'America/Recife')::date + 1 + ini) at time zone 'America/Recife'; end if;
  insert into envios (chave, fluxo, modelo_id, cliente_id, categoria, variaveis, status, motivo_retencao, agendado_para, custo_estimado)
  values (fluxo || ':' || coalesce(cliente::text, '-') || ':' || coalesce(referencia, ''), fluxo, m.id, cliente, coalesce(m.categoria, 'utilidade'), coalesce(variaveis, '{}'), st, motivo, q,
    case coalesce(m.categoria, 'utilidade') when 'marketing' then 0.0625 else 0.0080 end)  -- custo em US$ por mensagem (ADR-005), para o painel
  on conflict (chave) do nothing returning id into novo;
  return novo;
end $$;

create or replace function envios_pendentes(limite int default 50) returns setof envios
language sql security definer set search_path = public as $$
  select * from envios where status = 'agendado' and agendado_para <= now() order by agendado_para limit limite $$;

create or replace function marcar_envio(envio bigint, status text, detalhe text default null) returns void
language plpgsql security definer set search_path = public as $$
declare e envios;
begin
  perform exigir(ator_tipo() = 'sistema', 'Só a integração.');
  update envios set status = marcar_envio.status, enviado_em = case when marcar_envio.status = 'enviado' then now() else enviado_em end,
    motivo_retencao = coalesce(detalhe, motivo_retencao) where id = envio returning * into e;
  if e.status = 'enviado' then
    perform registrar_evento('envio.automatico', e.cliente_id, 'envios', e.id::text, jsonb_build_object('fluxo', e.fluxo), false, null, null, 'sistema');
  end if;
end $$;

/* ---------------- Notas (NPS) ---------------- */
create table if not exists notas (
  id bigserial primary key,
  cliente_id uuid references clientes(id) on delete set null,
  comanda_id uuid references comandas(id) on delete set null,
  barbeiro_id text references pessoas(id),
  nota smallint not null check (nota between 0 and 10),
  comentario text,
  canal text not null default 'whatsapp',
  em timestamptz not null default now(),
  unique (comanda_id)
);

create or replace function registrar_nota(cliente uuid, nota smallint, comentario text default null, comanda uuid default null, canal text default 'whatsapp') returns bigint
language plpgsql security definer set search_path = public as $$
declare novo bigint; c uuid := comanda; barb text;
begin
  perform exigir(ator_tipo() = 'sistema' or sou_balcao(), 'Sem permissão.');
  if c is null then
    select id into c from comandas where cliente_id = cliente and status = 'fechada' and not exists (select 1 from notas n where n.comanda_id = comandas.id)
    order by fechada_em desc limit 1;
  end if;
  select barbeiro_id into barb from comanda_itens where comanda_id = c and tipo = 'servico' order by id limit 1;
  insert into notas (cliente_id, comanda_id, barbeiro_id, nota, comentario, canal) values (cliente, c, barb, nota, nullif(trim(comentario), ''), canal)
  on conflict (comanda_id) do update set nota = excluded.nota, comentario = coalesce(excluded.comentario, notas.comentario), em = now()
  returning id into novo;
  perform registrar_evento('nota.recebida', cliente, 'notas', novo::text, jsonb_build_object('nota', nota, 'comentario', comentario), false);
  if nota <= param_num('nota_baixa_limite', 6) then
    perform criar_tarefa('nota_baixa', cliente, format('Nota %s: ligar para entender%s', nota, coalesce(' · "' || left(comentario, 80) || '"', '')), 'gerente',
      now() + interval '1 day', 'notas', novo::text);
  end if;
  return novo;
end $$;
insert into parametros (chave, valor, tipo, modulo, descricao, minimo, maximo) values
 ('nota_baixa_limite', '6', 'inteiro', 'cs', 'Nota igual ou abaixo desta cria tarefa para a gerente (detrator)', 0, 10)
on conflict (chave) do nothing;

/* ---------------- Saúde do cliente: situação diária e healthscore mensal ---------------- */
create table if not exists healthscores (
  cliente_id uuid not null references clientes(id) on delete cascade,
  mes date not null,
  score smallint not null check (score between 0 and 100),
  componentes jsonb not null default '{}',
  calculado_em timestamptz not null default now(),
  primary key (cliente_id, mes)
);

-- Situação (H-07): lead → saudável/atenção/risco/inativo/cancelado, com os prazos dos parâmetros. Entrar em risco cria a tarefa S5.
create or replace function atualizar_situacoes() returns int
language plpgsql security definer set search_path = public as $$
declare x record; n int := 0; nova text; dias int; assinante boolean;
begin
  perform exigir(ator_tipo() = 'sistema' or sou_gerencia(), 'Sem permissão.');
  for x in select c.*, (select a.status from assinaturas a where a.cliente_id = c.id order by a.criado_em desc limit 1) ass_status
           from clientes c where c.anonimizado_em is null loop
    assinante := x.ass_status in ('ativa','em_falha','suspensa');
    dias := case when x.ultima_visita is null then null else hoje() - x.ultima_visita end;
    nova := case
      when x.ass_status in ('cancelada','expirada') and not assinante and (dias is null or dias > param_num('risco_avulso_dias', 30)) then 'cancelado'
      when assinante and (x.ass_status = 'suspensa' or coalesce(dias, 999) > param_num('risco_assinante_dias', 15)) then 'risco'
      when assinante then 'saudavel'
      when x.ultima_visita is null then 'lead'
      when dias > param_num('inativo_avulso_dias', 90) then 'inativo'
      when dias > param_num('risco_avulso_dias', 30) then 'atencao'
      else 'saudavel' end;
    if nova is distinct from x.situacao then
      update clientes set situacao = nova where id = x.id;
      insert into eventos (cliente_id, tipo, ator_tipo, ref_tabela, ref_id, dados)
      values (x.id, 'situacao.mudou', 'sistema', 'clientes', x.id::text, jsonb_build_object('de', x.situacao, 'para', nova));
      if nova = 'risco' and (select ligado from fluxos where codigo = 'S5') then
        perform criar_tarefa('risco', x.id, 'Assinante em risco: ' || x.nome || coalesce(' · ' || dias || ' dias sem vir', ''), 'gerente', now() + interval '2 days', 'clientes', 'risco:' || to_char(hoje(), 'YYYY-MM'));
      end if;
      if nova = 'inativo' then perform agendar_envio('S8', x.id, to_char(hoje(), 'YYYY-MM')); end if;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- Healthscore 0–100 [HIPÓTESE H-118]: frequência (40), pagamento em dia (25), última nota (20), tempo de casa (15)
create or replace function calcular_healthscores(mes date default null) returns int
language plpgsql security definer set search_path = public as $$
declare m date := date_trunc('month', coalesce(mes, hoje()))::date; n int;
begin
  perform exigir(ator_tipo() = 'sistema' or sou_gerencia(), 'Sem permissão.');
  with base as (
    select c.id,
      least(40, 40 * (select count(*) from comandas k where k.cliente_id = c.id and k.status = 'fechada' and k.caixa_data > hoje() - 90) / 6.0) freq,
      case (select a.status from assinaturas a where a.cliente_id = c.id order by a.criado_em desc limit 1)
        when 'ativa' then 25 when 'em_falha' then 10 when 'suspensa' then 0 else 15 end pag,
      coalesce((select n.nota * 2 from notas n where n.cliente_id = c.id order by n.em desc limit 1), 14) nota,
      least(15, 15 * (hoje() - coalesce((select min(k.caixa_data) from comandas k where k.cliente_id = c.id), hoje())) / 365.0) casa
    from clientes c where c.anonimizado_em is null and c.situacao <> 'lead')
  insert into healthscores (cliente_id, mes, score, componentes)
  select id, m, round(freq + pag + nota + casa)::smallint, jsonb_build_object('frequencia', round(freq), 'pagamento', pag, 'nota', nota, 'tempo_de_casa', round(casa)) from base
  on conflict on constraint healthscores_pkey do update set score = excluded.score, componentes = excluded.componentes, calculado_em = now();
  get diagnostics n = row_count;
  update clientes c set healthscore = h.score from healthscores h where h.cliente_id = c.id and h.mes = m;
  return n;
end $$;

/* ---------------- Eventos da casa e presenças ---------------- */
create table if not exists eventos_casa (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  data date not null,
  descricao text,
  publico text not null default 'todos' check (publico in ('todos','assinantes','convidados')),
  vagas int,
  criado_por text references pessoas(id), criado_em timestamptz not null default now()
);
create table if not exists presencas (
  evento_id uuid not null references eventos_casa(id) on delete cascade,
  cliente_id uuid not null references clientes(id) on delete cascade,
  status text not null default 'confirmado' check (status in ('convidado','confirmado','presente','faltou')),
  em timestamptz not null default now(),
  primary key (evento_id, cliente_id)
);

create or replace function marcar_presenca(evento uuid, cliente uuid, status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_balcao(), 'Sem permissão.');
  insert into presencas (evento_id, cliente_id, status) values (evento, cliente, status)
  on conflict (evento_id, cliente_id) do update set status = excluded.status, em = now();
  if status = 'presente' then
    perform registrar_evento('evento_casa.presenca', cliente, 'eventos_casa', evento::text, jsonb_build_object('evento', (select nome from eventos_casa where id = evento)), true, 'presenca:' || evento || ':' || cliente);
  end if;
end $$;

/* ---------------- Importações (Cashbarber) ---------------- */
create table if not exists importacoes (
  id serial primary key,
  tipo text not null check (tipo in ('clientes','assinaturas','agendamentos','historico','produtos')),
  arquivo text,
  total int not null default 0, importados int not null default 0, atualizados int not null default 0, rejeitados int not null default 0,
  erros jsonb not null default '[]',
  por text references pessoas(id), em timestamptz not null default now()
);

-- Importa clientes do CSV do Cashbarber (processo 05). Telefone é a chave; nunca apaga.
create or replace function importar_clientes(linhas jsonb, arquivo text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare l jsonb; tel text; imp int := 0; atu int := 0; rej int := 0; erros jsonb := '[]'; lote int; existe uuid;
begin
  perform exigir(sou_dono() or sou_consultor(), 'Importação só pelo dono ou pelo consultor.');
  for l in select * from jsonb_array_elements(linhas) loop
    begin
      tel := normalizar_telefone(l->>'telefone');
      if tel is null or coalesce(trim(l->>'nome'), '') = '' then
        rej := rej + 1; erros := erros || jsonb_build_object('linha', l, 'erro', 'Sem nome ou telefone válido'); continue;
      end if;
      select id into existe from clientes where telefone = tel;
      if existe is null then
        insert into clientes (telefone, nome, email, nascimento, origem_canal, importado_de, id_externo, ultima_visita, visitas, situacao)
        values (tel, initcap(trim(l->>'nome')), nullif(trim(l->>'email'), ''), nullif(l->>'nascimento', '')::date, 'Importado do Cashbarber', 'cashbarber', nullif(l->>'id', ''),
          nullif(l->>'ultima_visita', '')::date, coalesce(nullif(l->>'visitas', '')::int, 0), case when nullif(l->>'ultima_visita', '') is null then 'lead' else 'saudavel' end);
        imp := imp + 1;
      else
        update clientes set email = coalesce(email, nullif(trim(l->>'email'), '')), nascimento = coalesce(nascimento, nullif(l->>'nascimento', '')::date),
          ultima_visita = greatest(ultima_visita, nullif(l->>'ultima_visita', '')::date), id_externo = coalesce(id_externo, nullif(l->>'id', ''))
        where id = existe;
        atu := atu + 1;
      end if;
    exception when others then
      rej := rej + 1; erros := erros || jsonb_build_object('linha', l, 'erro', sqlerrm);
    end;
  end loop;
  insert into importacoes (tipo, arquivo, total, importados, atualizados, rejeitados, erros, por)
  values ('clientes', arquivo, jsonb_array_length(linhas), imp, atu, rej, erros, eu()) returning id into lote;
  return jsonb_build_object('lote', lote, 'importados', imp, 'atualizados', atu, 'rejeitados', rej);
end $$;

/* ---------------- Ficha do cliente (uma chamada para a tela) ---------------- */
create or replace function ficha_cliente(cliente uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c clientes; a assinaturas;
begin
  perform exigir(le_operacao() or sou_dev(), 'Sem permissão.');
  select * into c from clientes where id = cliente;
  perform exigir(c.id is not null, 'Cliente não encontrado.');
  a := assinatura_vigente(c.id);
  return jsonb_build_object(
    'cliente', to_jsonb(c) - case when sou_gerencia() then '' else 'saude' end,
    'assinatura', case when a.id is null then (select to_jsonb(x) from assinaturas x where x.cliente_id = c.id order by criado_em desc limit 1)
      else to_jsonb(a) || jsonb_build_object('plano', (select nome from planos where id = a.plano_id)) end,
    'consentimentos', coalesce((select jsonb_object_agg(tipo, aceito) from (select distinct on (tipo) tipo, aceito from consentimentos where cliente_id = c.id order by tipo, em desc) k), '{}'),
    'proximos', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'inicio', g.inicio, 'status', g.status, 'barbeiro', (select nome from pessoas where id = g.barbeiro_id)) order by g.inicio)
      from agendamentos g where g.cliente_id = c.id and g.inicio >= now() - interval '2 hours' and g.status in ('marcado','confirmado','em_atendimento')), '[]'),
    'comandas', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'numero', k.numero, 'data', k.caixa_data, 'total', k.total, 'status', k.status,
        'itens', (select jsonb_agg(descricao) from comanda_itens where comanda_id = k.id)) order by k.aberta_em desc)
      from (select * from comandas where cliente_id = c.id order by aberta_em desc limit 10) k), '[]'),
    'tarefas', coalesce((select jsonb_agg(to_jsonb(t) order by t.prazo) from tarefas t where t.cliente_id = c.id and t.status in ('aberta','em_andamento')), '[]'),
    'notas', coalesce((select jsonb_agg(jsonb_build_object('nota', n.nota, 'comentario', n.comentario, 'em', n.em) order by n.em desc) from notas n where n.cliente_id = c.id), '[]'),
    'beneficios', coalesce((select jsonb_agg(to_jsonb(b)) from beneficios b where b.cliente_id = c.id and b.status = 'liberado'), '[]'),
    'linha_do_tempo', coalesce((select jsonb_agg(jsonb_build_object('tipo', e.tipo, 'em', e.ocorrido_em, 'dados', e.dados) order by e.ocorrido_em desc)
      from (select * from eventos where cliente_id = c.id order by ocorrido_em desc limit 40) e), '[]'));
end $$;

/* ---------------- RLS ---------------- */
do $$
declare t text;
begin
  foreach t in array array['tarefas','oportunidades','conversoes_enviadas','indicacoes','beneficios','conversas','mensagens','envios','notas','healthscores','presencas','gastos_diarios'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists ler on %I', t);
    execute format('create policy ler on %I for select to authenticated using ((select le_operacao()) or (select sou_dev()))', t);
  end loop;
  foreach t in array array['funis','funil_etapas','campanhas','modelos_mensagem','eventos_casa'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists ler on %I', t);
    execute format('create policy ler on %I for select to authenticated using ((select sou_membro()))', t);
  end loop;
  alter table importacoes enable row level security;
  drop policy if exists ler on importacoes;
  create policy ler on importacoes for select to authenticated using ((select ve_tudo()));
end $$;

-- o barbeiro vê as próprias notas (sem nome do cliente na tela)
drop policy if exists barbeiro on notas;
create policy barbeiro on notas for select to authenticated using (barbeiro_id = (select eu()));

do $$
declare f text;
begin
  foreach f in array array['nova_tarefa(jsonb)','concluir_tarefa(uuid,text,integer)','assumir_tarefa(uuid)','cancelar_tarefa(uuid,text)',
    'abrir_oportunidade(uuid,text,text)','mover_oportunidade(uuid,integer)','perder_oportunidade(uuid,text)','registrar_indicacao(uuid,uuid)','usar_beneficio(uuid,uuid)',
    'registrar_gasto(text,date,numeric,integer,integer,integer,text)','relatorio_canais(date,date)',
    'registrar_mensagem(jsonb)','atualizar_status_mensagem(text,text)','passar_conversa(uuid,text)','assumir_conversa(uuid)','responder_conversa(uuid,text)',
    'devolver_para_ia(uuid)','encerrar_conversa(uuid)','vincular_conversa(uuid,uuid)','agendar_envio(text,uuid,text,jsonb,timestamptz)','marcar_envio(bigint,text,text)',
    'registrar_nota(uuid,smallint,text,uuid,text)','atualizar_situacoes()','calcular_healthscores(date)','marcar_presenca(uuid,uuid,text)',
    'importar_clientes(jsonb,text)','ficha_cliente(uuid)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
  revoke execute on function criar_tarefa(text,uuid,text,text,timestamptz,text,text), envios_pendentes(integer) from public, anon, authenticated;
  grant execute on function envios_pendentes(integer) to service_role;
end $$;
