-- Hype SuperApp · 027 · agenda: grade semanal, agendamentos, encaixe, SPA e plantão
-- Desenho: 02-processos/01-agenda.md, 12-venda-do-spa.md, 04-maquinas-de-estado.md (agendamento). Decisões D-29, D-43, D-47, D-52, D-56, D-59, D-63.

create table if not exists grades (
  id serial primary key,
  pessoa_id text not null references pessoas(id) on delete cascade,
  semana date not null,                      -- segunda-feira
  publicada_em timestamptz,
  publicada_por text references pessoas(id),
  unique (pessoa_id, semana)
);
create table if not exists grade_periodos (
  id serial primary key,
  grade_id int not null references grades(id) on delete cascade,
  dia date not null,
  inicio time not null,
  fim time not null check (fim > inicio)
);
create index if not exists grade_periodos_dia on grade_periodos (dia);

create table if not exists agendamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id),
  barbeiro_id text not null references pessoas(id),
  inicio timestamptz not null,
  fim timestamptz not null check (fim > inicio),
  tipo text not null default 'normal' check (tipo in ('normal','encaixe')),
  status text not null default 'marcado' check (status in ('marcado','confirmado','em_atendimento','concluido','faltou','cancelado')),
  canal text not null default 'balcao' check (canal in ('balcao','whatsapp','ia','app','instagram','importacao')),
  sala_id int references salas(id),
  observacao text,
  espera_min int not null default 0,
  espera_ciente_por text references pessoas(id),        -- D-43
  confirmado_em timestamptz,
  checkin_em timestamptz,
  iniciado_em timestamptz,
  concluido_em timestamptz,
  cancelado_em timestamptz, cancelado_por text, cancelado_motivo text, cancelado_pelo_cliente boolean,
  remarcado_de uuid references agendamentos(id),
  criado_em timestamptz not null default now(),
  criado_por text references pessoas(id)
);
create index if not exists agendamentos_dia on agendamentos (inicio);
create index if not exists agendamentos_barbeiro on agendamentos (barbeiro_id, inicio);
create index if not exists agendamentos_cliente on agendamentos (cliente_id, inicio desc);

create table if not exists agendamento_servicos (
  id serial primary key,
  agendamento_id uuid not null references agendamentos(id) on delete cascade,
  servico_id uuid not null references servicos(id),
  duracao_min int not null,
  preco_previsto numeric(12,2) not null default 0,
  ordem int not null default 0
);
create index if not exists agendamento_servicos_ag on agendamento_servicos (agendamento_id);

-- Quem está na caixa de entrada (D-04): plantão separado da função
create table if not exists plantoes (
  id serial primary key,
  dia date not null,
  pessoa_id text not null references pessoas(id),
  inicio time not null default '09:00',
  fim time not null default '20:00',
  unique (dia, pessoa_id, inicio)
);

/* ---------------- Funções de apoio ---------------- */
create or replace function semana_de(d date) returns date language sql immutable as $$ select d - ((extract(isodow from d)::int) - 1) $$;
create or replace function ts_recife(d date, t time) returns timestamptz language sql immutable as $$ select (d + t) at time zone 'America/Recife' $$;
create or replace function dia_recife(t timestamptz) returns date language sql stable as $$ select (t at time zone 'America/Recife')::date $$;

-- Duração dos serviços para quem faz (D-47)
create or replace function duracao_servicos(pessoa text, servs uuid[]) returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(coalesce(d.duracao_min, s.duracao_min)), 0)::int from unnest(servs) u(id) join servicos s on s.id = u.id
  left join servico_duracoes d on d.servico_id = s.id and d.pessoa_id = pessoa $$;

-- Expediente publicado da pessoa no dia, descontando ausência e dia fechado
create or replace function expediente(pessoa text, d date) returns table (inicio timestamptz, fim timestamptz)
language sql stable security definer set search_path = public as $$
  select ts_recife(gp.dia, gp.inicio), ts_recife(gp.dia, gp.fim)
  from grades g join grade_periodos gp on gp.grade_id = g.id
  where g.pessoa_id = pessoa and gp.dia = d and g.publicada_em is not null
    and not exists (select 1 from dias_fechados f where f.data = d)
    and not exists (select 1 from ausencias a where a.pessoa_id = pessoa and d between a.inicio and a.fim)
  order by 1 $$;

-- Horários livres de um profissional para uma duração, de intervalo em intervalo (D-43)
create or replace function horarios_livres(pessoa text, d date, duracao int) returns table (inicio timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare passo int := coalesce(param_num('intervalo_agenda_min'), 15)::int; e record; t timestamptz;
begin
  for e in select * from expediente(pessoa, d) loop
    t := e.inicio;
    while t + make_interval(mins => duracao) <= e.fim loop
      if t >= now() and not exists (select 1 from agendamentos a where a.barbeiro_id = pessoa and a.status not in ('cancelado','faltou')
            and a.inicio < t + make_interval(mins => duracao) and a.fim > t) then
        inicio := t; return next;
      end if;
      t := t + make_interval(mins => passo);
    end loop;
  end loop;
end $$;

/* ---------------- Grade semanal (processo 01, seção 1; D-63: montada pela gerente) ---------------- */
-- Monta a semana copiando a anterior; sem semana anterior, usa o horário da casa e a folga de cada um
create or replace function montar_semana(semana date) returns int
language plpgsql security definer set search_path = public as $$
declare s date := semana_de(semana); p record; g int; n int := 0; ant int; d date;
begin
  perform exigir(sou_gerencia(), 'Só a gerência monta a grade.');
  for p in select * from pessoas where ativo and (atende_agenda or atende_spa or faz_massagem) loop
    if exists (select 1 from grades where pessoa_id = p.id and grades.semana = s) then continue; end if;
    insert into grades (pessoa_id, semana) values (p.id, s) returning id into g; n := n + 1;
    select id into ant from grades where pessoa_id = p.id and grades.semana = s - 7;
    if ant is not null then
      insert into grade_periodos (grade_id, dia, inicio, fim) select g, gp.dia + 7, gp.inicio, gp.fim from grade_periodos gp where gp.grade_id = ant;
    else
      for k in 0..5 loop
        d := s + k;
        if p.folga is not null and extract(dow from d)::int = p.folga then continue; end if;
        insert into grade_periodos (grade_id, dia, inicio, fim) values (g, d, '09:00', case when k = 5 then '18:00'::time else '20:00'::time end);
      end loop;
    end if;
  end loop;
  return n;
end $$;

create or replace function salvar_grade_dia(pessoa text, d date, periodos jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare g int; x jsonb;
begin
  perform exigir(sou_gerencia(), 'Só a gerência altera a grade.');
  insert into grades (pessoa_id, semana) values (pessoa, semana_de(d)) on conflict (pessoa_id, semana) do nothing;
  select id into g from grades where pessoa_id = pessoa and semana = semana_de(d);
  delete from grade_periodos where grade_id = g and dia = d;
  for x in select * from jsonb_array_elements(coalesce(periodos, '[]')) loop
    insert into grade_periodos (grade_id, dia, inicio, fim) values (g, d, (x->>'inicio')::time, (x->>'fim')::time);
  end loop;
  perform registrar_evento('grade.alterada', null, 'grades', g::text, jsonb_build_object('pessoa', pessoa, 'dia', d, 'periodos', periodos));
end $$;

create or replace function publicar_semana(semana date) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform exigir(sou_gerencia(), 'Só a gerência publica a grade.');
  update grades set publicada_em = now(), publicada_por = eu() where grades.semana = semana_de(publicar_semana.semana);
  get diagnostics n = row_count;
  perform registrar_evento('grade.publicada', null, 'grades', null, jsonb_build_object('semana', semana_de(publicar_semana.semana), 'pessoas', n));
  return n;
end $$;

/* ---------------- Agendar ---------------- */
create or replace function agendar(dados jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  cli clientes; prof pessoas; servs uuid[]; dur int; ini timestamptz; fim_ timestamptz; novo uuid; espera int := 0; conflito timestamptz;
  canal_ text := coalesce(nullif(dados->>'canal', ''), 'balcao'); tipo_ text := coalesce(nullif(dados->>'tipo', ''), 'normal'); sala int; s record;
  balcao boolean := le_operacao(); spa_n int;
begin
  perform exigir(balcao or ator_tipo() = 'sistema', 'Sem permissão para agendar.');
  select * into cli from clientes where id = (dados->>'cliente_id')::uuid;
  perform exigir(cli.id is not null, 'Escolha o cliente.');
  select * into prof from pessoas where id = dados->>'barbeiro_id' and ativo;
  perform exigir(prof.id is not null, 'Escolha quem vai atender.');
  select array_agg(x::uuid) into servs from jsonb_array_elements_text(dados->'servicos') x;
  perform exigir(coalesce(array_length(servs, 1), 0) > 0, 'Escolha pelo menos um serviço.');
  ini := (dados->>'inicio')::timestamptz;
  perform exigir(ini is not null, 'Escolha o horário.');
  -- D-59 / H-114: bloqueado só agenda pelo balcão, com motivo
  if cli.bloqueado_ate is not null and cli.bloqueado_ate >= hoje() then
    perform exigir(balcao and coalesce(trim(dados->>'liberar_motivo'), '') <> '',
      format('Cliente bloqueado até %s por cancelamento em cima da hora. Para agendar, informe o motivo da liberação.', to_char(cli.bloqueado_ate, 'DD/MM')));
    update clientes set bloqueado_ate = null, bloqueio_motivo = null where id = cli.id;
    perform registrar_evento('cliente.desbloqueado', cli.id, 'clientes', cli.id::text, jsonb_build_object('motivo', dados->>'liberar_motivo'));
  end if;
  if not balcao then
    perform exigir(dia_recife(ini) <= hoje() + coalesce(param_num('antecedencia_maxima_dias'), 7)::int, 'Fora do prazo de agendamento.');
  end if;
  perform exigir(ini >= now() - interval '10 minutes' or balcao, 'Horário já passou.');
  -- Regras do SPA (D-56): massagem só com a massagista; Head Spa com massagista ou atendente
  for s in select * from servicos where id = any(servs) loop
    perform exigir(s.ativo, format('%s está desativado no catálogo.', s.nome));
    if s.so_massagista then perform exigir(prof.faz_massagem, format('%s só é feito pela massagista.', s.nome)); end if;
    if s.spa and not s.so_massagista then perform exigir(prof.atende_spa or prof.faz_massagem, format('%s precisa de quem faz o SPA.', s.nome)); end if;
    if not s.spa then perform exigir(prof.atende_agenda, format('%s não atende %s.', prof.nome, s.nome)); end if;
  end loop;
  dur := coalesce(nullif(dados->>'duracao_min', '')::int, duracao_servicos(prof.id, servs));
  fim_ := ini + make_interval(mins => dur);
  -- Dentro do expediente publicado (o balcão pode encaixar fora, como encaixe)
  if not exists (select 1 from expediente(prof.id, dia_recife(ini)) e where ini >= e.inicio and fim_ <= e.fim) then
    perform exigir(balcao and tipo_ = 'encaixe', format('%s não está na grade neste horário. Para atender assim mesmo, marque como encaixe.', prof.nome));
  end if;
  -- Conflito: só como encaixe; espera acima do limite pede confirmação (D-43)
  select max(a.fim) into conflito from agendamentos a where a.barbeiro_id = prof.id and a.status not in ('cancelado','faltou','concluido') and a.inicio < fim_ and a.fim > ini;
  if conflito is not null then
    perform exigir(tipo_ = 'encaixe', format('%s já tem atendimento neste horário. Escolha outro ou marque como encaixe.', prof.nome));
    espera := greatest(0, ceil(extract(epoch from conflito - ini) / 60))::int;
    if espera > coalesce(param_num('espera_alerta_min'), 15) and not coalesce((dados->>'confirmar_espera')::boolean, false) then
      raise exception 'ESPERA:%', espera using errcode = 'P0002', hint = format('O cliente pode esperar cerca de %s min. Confirme para seguir; você fica registrado(a) como ciente.', espera);
    end if;
  end if;
  -- SPA: limite de procedimentos ao mesmo tempo (D-52) e sala livre para maca
  if exists (select 1 from servicos where id = any(servs) and spa) then
    select count(*) into spa_n from agendamentos a where a.status not in ('cancelado','faltou','concluido') and a.inicio < fim_ and a.fim > ini
      and exists (select 1 from agendamento_servicos x join servicos sv on sv.id = x.servico_id where x.agendamento_id = a.id and sv.spa);
    perform exigir(spa_n < coalesce(param_num('spa_simultaneos'), 3), 'O SPA já está no limite de procedimentos ao mesmo tempo neste horário.');
  end if;
  if exists (select 1 from servicos where id = any(servs) and usa_sala) then
    select sl.id into sala from salas sl where sl.ativo and not exists (select 1 from agendamentos a where a.sala_id = sl.id and a.status not in ('cancelado','faltou','concluido') and a.inicio < fim_ and a.fim > ini) order by sl.id limit 1;
    perform exigir(sala is not null, 'A maca está ocupada neste horário.');
  end if;
  insert into agendamentos (cliente_id, barbeiro_id, inicio, fim, tipo, canal, sala_id, observacao, espera_min, espera_ciente_por, criado_por, remarcado_de)
  values (cli.id, prof.id, ini, fim_, tipo_, canal_, sala, nullif(dados->>'observacao', ''), espera, case when espera > 0 then eu() end, eu(), nullif(dados->>'remarcado_de', '')::uuid)
  returning id into novo;
  insert into agendamento_servicos (agendamento_id, servico_id, duracao_min, preco_previsto, ordem)
  select novo, s2.id, coalesce(d.duracao_min, s2.duracao_min), s2.preco, row_number() over (order by s2.ordem)
  from servicos s2 left join servico_duracoes d on d.servico_id = s2.id and d.pessoa_id = prof.id where s2.id = any(servs);
  perform registrar_evento(case when tipo_ = 'encaixe' then 'agendamento.encaixe' else 'agendamento.criado' end, cli.id, 'agendamentos', novo::text,
    jsonb_build_object('inicio', ini, 'barbeiro', prof.id, 'canal', canal_, 'servicos', (select jsonb_agg(nome) from servicos where id = any(servs)), 'espera_min', espera), true);
  return novo;
end $$;

-- Sugere quem faz o SPA (D-56): massagista primeiro; atendente só se a massagista estiver ocupada ou ausente
create or replace function sugerir_profissional_spa(servico uuid, ini timestamptz) returns text
language sql stable security definer set search_path = public as $$
  select p.id from pessoas p, servicos s
  where s.id = servico and p.ativo and (p.faz_massagem or (p.atende_spa and not s.so_massagista))
    and exists (select 1 from expediente(p.id, dia_recife(ini)) e where ini >= e.inicio and ini + make_interval(mins => s.duracao_min) <= e.fim)
    and not exists (select 1 from agendamentos a where a.barbeiro_id = p.id and a.status not in ('cancelado','faltou','concluido')
      and a.inicio < ini + make_interval(mins => s.duracao_min) and a.fim > ini)
  order by p.faz_massagem desc, p.prioridade_spa, p.ordem limit 1 $$;

create or replace function remarcar(agendamento uuid, novo_inicio timestamptz, novo_barbeiro text default null, confirmar_espera boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare a agendamentos; novo uuid;
begin
  perform exigir(le_operacao() or ator_tipo() = 'sistema', 'Sem permissão.');
  select * into a from agendamentos where id = agendamento;
  perform exigir(a.status in ('marcado','confirmado'), 'Só dá para remarcar um agendamento marcado ou confirmado.');
  novo := agendar(jsonb_build_object('cliente_id', a.cliente_id, 'barbeiro_id', coalesce(novo_barbeiro, a.barbeiro_id),
    'servicos', (select jsonb_agg(servico_id) from agendamento_servicos where agendamento_id = a.id), 'inicio', novo_inicio, 'canal', a.canal,
    'tipo', a.tipo, 'observacao', a.observacao, 'confirmar_espera', confirmar_espera, 'remarcado_de', a.id,
    'duracao_min', (select sum(duracao_min) from agendamento_servicos where agendamento_id = a.id)));
  update agendamentos set status = 'cancelado', cancelado_em = now(), cancelado_por = eu(), cancelado_motivo = 'Remarcado', cancelado_pelo_cliente = false where id = a.id;
  perform registrar_evento('agendamento.remarcado', a.cliente_id, 'agendamentos', novo::text, jsonb_build_object('de', a.inicio, 'para', novo_inicio), true);
  return novo;
end $$;

-- Cancelar. Pelo cliente com menos de {prazo_alteracao_horas} de antecedência: bloqueio de {bloqueio_cancelamento_tardio_dias} dias (D-59)
create or replace function cancelar_agendamento(agendamento uuid, motivo text, pelo_cliente boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare a agendamentos; dias int := coalesce(param_num('bloqueio_cancelamento_tardio_dias'), 2)::int; tardio boolean;
begin
  perform exigir(le_operacao() or ator_tipo() = 'sistema', 'Sem permissão.');
  select * into a from agendamentos where id = agendamento;
  perform exigir(a.status in ('marcado','confirmado'), 'Este agendamento não pode mais ser cancelado.');
  tardio := pelo_cliente and a.inicio - now() < make_interval(hours => coalesce(param_num('prazo_alteracao_horas'), 1)::int) and a.inicio > now() - interval '1 hour';
  update agendamentos set status = 'cancelado', cancelado_em = now(), cancelado_por = coalesce(eu(), 'sistema'), cancelado_motivo = nullif(trim(motivo), ''), cancelado_pelo_cliente = pelo_cliente where id = a.id;
  if tardio and dias > 0 then
    update clientes set bloqueado_ate = hoje() + dias, bloqueio_motivo = 'Cancelamento com menos de ' || coalesce(param_num('prazo_alteracao_horas'), 1) || 'h de antecedência' where id = a.cliente_id;
  end if;
  perform registrar_evento('agendamento.cancelado', a.cliente_id, 'agendamentos', a.id::text, jsonb_build_object('motivo', motivo, 'pelo_cliente', pelo_cliente, 'tardio', tardio), true);
end $$;

create or replace function confirmar_agendamento(agendamento uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a agendamentos;
begin
  perform exigir(le_operacao() or ator_tipo() = 'sistema', 'Sem permissão.');
  update agendamentos set status = 'confirmado', confirmado_em = now() where id = agendamento and status = 'marcado' returning * into a;
  perform exigir(a.id is not null, 'Só dá para confirmar um agendamento marcado.');
  perform registrar_evento('agendamento.confirmado', a.cliente_id, 'agendamentos', a.id::text, '{}', true);
end $$;

create or replace function checkin(agendamento uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a agendamentos;
begin
  perform exigir(le_operacao(), 'Sem permissão.');
  update agendamentos set checkin_em = now(), status = case when status = 'marcado' then 'confirmado' else status end
   where id = agendamento and status in ('marcado','confirmado') returning * into a;
  perform exigir(a.id is not null, 'Agendamento não está aguardando chegada.');
  perform registrar_evento('checkin', a.cliente_id, 'agendamentos', a.id::text, '{}', true);
end $$;

-- Começar o atendimento: o barbeiro (o próprio) ou o balcão
create or replace function iniciar_atendimento(agendamento uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a agendamentos;
begin
  select * into a from agendamentos where id = agendamento;
  perform exigir(le_operacao() or a.barbeiro_id = eu(), 'Sem permissão.');
  perform exigir(a.status in ('marcado','confirmado'), 'Este atendimento não pode ser iniciado.');
  update agendamentos set status = 'em_atendimento', iniciado_em = now(), checkin_em = coalesce(checkin_em, now()) where id = a.id;
  perform registrar_evento('atendimento.iniciado', a.cliente_id, 'agendamentos', a.id::text, '{}', true);
end $$;

-- Falta: só depois da tolerância (D-29)
create or replace function marcar_falta(agendamento uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a agendamentos;
begin
  perform exigir(le_operacao() or ator_tipo() = 'sistema', 'Sem permissão.');
  select * into a from agendamentos where id = agendamento;
  perform exigir(a.status in ('marcado','confirmado') and a.checkin_em is null, 'Este agendamento não pode virar falta.');
  perform exigir(now() >= a.inicio + make_interval(mins => coalesce(param_num('tolerancia_atraso_min'), 15)::int),
    format('Ainda dentro da tolerância de %s minutos.', coalesce(param_num('tolerancia_atraso_min'), 15)));
  update agendamentos set status = 'faltou' where id = a.id;
  perform registrar_evento('falta', a.cliente_id, 'agendamentos', a.id::text, '{}', true);
end $$;

-- Atendimento terminado antes: libera o tempo para encaixe (D-43). Chamado ao abrir a comanda ou pelo barbeiro.
create or replace function terminar_atendimento(agendamento uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a agendamentos;
begin
  select * into a from agendamentos where id = agendamento;
  perform exigir(le_operacao() or a.barbeiro_id = eu(), 'Sem permissão.');
  perform exigir(a.status in ('confirmado','em_atendimento','marcado'), 'Atendimento já encerrado.');
  update agendamentos set status = 'concluido', concluido_em = now(), fim = least(fim, greatest(now(), inicio + interval '5 minutes')),
    iniciado_em = coalesce(iniciado_em, inicio) where id = a.id;
  update clientes set ultima_visita = dia_recife(a.inicio), visitas = visitas + 1 where id = a.cliente_id;
  perform registrar_evento('atendimento.concluido', a.cliente_id, 'agendamentos', a.id::text,
    jsonb_build_object('barbeiro', a.barbeiro_id, 'servicos', (select jsonb_agg(s.nome) from agendamento_servicos x join servicos s on s.id = x.servico_id where x.agendamento_id = a.id)), true);
end $$;

/* ---------------- Visão do barbeiro: só o que ele pode ver (05-permissoes, regra 3) ---------------- */
create or replace function minha_agenda(d date default null, pessoa text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id, 'inicio', a.inicio, 'fim', a.fim, 'status', a.status, 'tipo', a.tipo, 'observacao', a.observacao,
    'cliente', split_part(c.nome, ' ', 1), 'cliente_id', a.cliente_id, 'assinante', exists (select 1 from information_schema.tables where table_name = 'assinaturas'),
    'visitas', c.visitas, 'ultima_visita', c.ultima_visita, 'lembrete', c.lembrete_agendar, 'menor', c.menor,
    'preferencias', (select coalesce(jsonb_object_agg(cc.nome, c.preferencias->cc.chave), '{}') from campos_cliente cc where cc.no_brief and cc.ativo and c.preferencias ? cc.chave),
    'servicos', (select jsonb_agg(s.nome order by x.ordem) from agendamento_servicos x join servicos s on s.id = x.servico_id where x.agendamento_id = a.id)
  ) order by a.inicio), '[]')
  from agendamentos a join clientes c on c.id = a.cliente_id
  where a.barbeiro_id = coalesce(case when ve_tudo() or sou_balcao() then pessoa end, eu())
    and dia_recife(a.inicio) = coalesce(d, hoje()) and a.status <> 'cancelado' $$;

/* ---------------- RLS ---------------- */
alter table grades enable row level security; alter table grade_periodos enable row level security; alter table plantoes enable row level security;
alter table agendamentos enable row level security; alter table agendamento_servicos enable row level security;
drop policy if exists ler on grades; create policy ler on grades for select to authenticated using ((select sou_membro()));
drop policy if exists ler on grade_periodos; create policy ler on grade_periodos for select to authenticated using ((select sou_membro()));
drop policy if exists ler on plantoes; create policy ler on plantoes for select to authenticated using ((select sou_membro()));
drop policy if exists ler on agendamentos; create policy ler on agendamentos for select to authenticated using ((select le_operacao()) or (select sou_dev()) or barbeiro_id = (select eu()));
drop policy if exists ler on agendamento_servicos; create policy ler on agendamento_servicos for select to authenticated
  using ((select le_operacao()) or (select sou_dev()) or exists (select 1 from agendamentos a where a.id = agendamento_id and a.barbeiro_id = (select eu())));

create or replace function salvar_plantao(d date, pessoa text, ini time default '09:00', fim_ time default '20:00', remover boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_gerencia(), 'Só a gerência monta o plantão.');
  if remover then delete from plantoes where dia = d and pessoa_id = pessoa;
  else insert into plantoes (dia, pessoa_id, inicio, fim) values (d, pessoa, ini, fim_) on conflict (dia, pessoa_id, inicio) do update set fim = excluded.fim; end if;
end $$;

do $$
declare f text;
begin
  foreach f in array array['duracao_servicos(text,uuid[])','expediente(text,date)','horarios_livres(text,date,integer)','montar_semana(date)','salvar_grade_dia(text,date,jsonb)',
    'publicar_semana(date)','agendar(jsonb)','sugerir_profissional_spa(uuid,timestamptz)','remarcar(uuid,timestamptz,text,boolean)','cancelar_agendamento(uuid,text,boolean)',
    'confirmar_agendamento(uuid)','checkin(uuid)','iniciar_atendimento(uuid)','marcar_falta(uuid)','terminar_atendimento(uuid)','minha_agenda(date,text)','salvar_plantao(date,text,time,time,boolean)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end $$;
