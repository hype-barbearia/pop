-- Hype SuperApp · 030 · comissões: pote do mês, avulsos, produtos, SPA, quinzenas, metas e evolução
-- Desenho: 02-processos/04-fechamentos.md §4. Decisões D-22, D-38, D-45, D-49, D-55, D-61, D-62, D-64; H-85, H-96, H-99, H-100, H-101, H-115.

-- Comissão diferenciada por pessoa (H-101): pontos extras no pote e nos avulsos, pagos pela barbearia, fora do pote
alter table pessoas add column if not exists extra_pote_pts numeric(5,2) not null default 0;
alter table pessoas add column if not exists extra_avulso_pts numeric(5,2) not null default 0;

-- Regras versionadas: o fechamento guarda a versão usada
create table if not exists regras_pote (
  versao serial primary key,
  vigente_desde date not null default hoje(),
  pote_pct numeric(5,2) not null default 35,
  servico_pct numeric(5,2) not null default 35,
  produto_pct numeric(5,2) not null default 15,
  headspa_pct numeric(5,2) not null default 25,
  massagem_pct numeric(5,2) not null default 35,
  fichas jsonb not null default '{}',          -- foto das fichas por serviço no momento da versão
  observacao text,
  criado_por text references pessoas(id), criado_em timestamptz not null default now()
);
insert into regras_pote (vigente_desde, pote_pct, servico_pct, produto_pct, headspa_pct, massagem_pct, fichas, observacao)
select '2026-01-01', param_num('pote_pct'), param_num('comissao_servico_pct'), param_num('comissao_produto_pct'), param_num('comissao_headspa_pct'), param_num('comissao_massagem_pct'),
  (select jsonb_object_agg(nome, fichas_pote) from servicos where fichas_pote > 0), 'Regra de hoje no Cashbarber (D-22, D-45, D-49, D-55)'
where not exists (select 1 from regras_pote);

create table if not exists quinzenas (
  periodo date primary key check (extract(day from periodo) in (1, 16)),
  status text not null default 'aberta' check (status in ('aberta','calculada','publicada','paga')),
  regra_versao int references regras_pote(versao),
  base_pote numeric(12,2),                -- faturamento das assinaturas no mês (só na 2ª quinzena)
  valor_pote numeric(12,2),
  fichas_total int,
  calculado_em timestamptz, calculado_por text references pessoas(id),
  publicado_em timestamptz, publicado_por text references pessoas(id),
  pago_em timestamptz
);

create table if not exists comissoes (
  periodo date not null references quinzenas(periodo) on delete cascade,
  pessoa_id text not null references pessoas(id),
  fichas int not null default 0,
  pote numeric(12,2) not null default 0,
  extra_pote numeric(12,2) not null default 0,
  servicos_base numeric(12,2) not null default 0, servicos numeric(12,2) not null default 0,
  produtos_base numeric(12,2) not null default 0, produtos numeric(12,2) not null default 0,
  headspa_base numeric(12,2) not null default 0, headspa numeric(12,2) not null default 0,
  massagem_base numeric(12,2) not null default 0, massagem numeric(12,2) not null default 0,
  ajustes numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  atendimentos int not null default 0,
  primary key (periodo, pessoa_id)
);

create table if not exists ajustes_comissao (
  id serial primary key,
  periodo date not null,
  pessoa_id text not null references pessoas(id),
  valor numeric(12,2) not null,
  motivo text not null,
  por text references pessoas(id), em timestamptz not null default now()
);

-- Ajuste de receita do pote com motivo (H-85): entra ou sai da base do mês
create table if not exists ajustes_pote (
  id serial primary key,
  mes date not null,
  valor numeric(12,2) not null,
  motivo text not null,
  por text references pessoas(id), em timestamptz not null default now()
);

-- Metas (D-16, D-46), na aba "Sua evolução" (D-64)
create table if not exists metas (
  id uuid primary key default gen_random_uuid(),
  mes date not null,
  pessoa_id text references pessoas(id),        -- vazio = meta da casa
  indicador text not null check (indicador in ('atendimentos','faturamento','produtos','assinaturas','headspa','fichas','nps')),
  alvo numeric(12,2) not null,
  descricao text,
  criado_por text references pessoas(id), criado_em timestamptz not null default now()
);
create index if not exists metas_mes on metas (mes);

/* ---------------- Cálculo ---------------- */
create or replace function inicio_quinzena(d date) returns date language sql immutable as $$
  select case when extract(day from d) >= 16 then date_trunc('month', d)::date + 15 else date_trunc('month', d)::date end $$;
create or replace function fim_quinzena(p date) returns date language sql immutable as $$
  select case when extract(day from p) = 1 then p + 14 else (date_trunc('month', p) + interval '1 month - 1 day')::date end $$;

-- Faturamento das assinaturas no mês: bruto − estornos (H-100) ± ajustes com motivo (H-85)
create or replace function base_pote(mes date) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce((select sum(valor) from cobrancas_assinatura where status = 'aprovada'
      and dia_recife(pago_em) between date_trunc('month', mes)::date and (date_trunc('month', mes) + interval '1 month - 1 day')::date), 0)
    + coalesce((select sum(valor) from ajustes_pote where mes = date_trunc('month', base_pote.mes)::date), 0) $$;

create or replace function calcular_quinzena(p_periodo date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r regras_pote; ini date := p_periodo; fim date := fim_quinzena(p_periodo); segunda boolean := extract(day from p_periodo) = 16;
  mes_ini date := date_trunc('month', p_periodo)::date; v_base numeric := 0; v_pote numeric := 0; tf int := 0; st text;
begin
  perform exigir(sou_gerencia() or ator_tipo() = 'sistema', 'Só a gerência calcula as comissões.');
  perform exigir(extract(day from p_periodo) in (1, 16), 'Período inválido.');
  select status into st from quinzenas where quinzenas.periodo = p_periodo;
  perform exigir(st is null or st in ('aberta','calculada'), 'Esta quinzena já foi publicada.');
  select * into r from regras_pote where vigente_desde <= fim order by vigente_desde desc, versao desc limit 1;
  insert into quinzenas (periodo) values (p_periodo) on conflict do nothing;
  delete from comissoes where comissoes.periodo = p_periodo;

  -- avulsos, produtos e SPA da quinzena (comandas fechadas)
  insert into comissoes (periodo, pessoa_id, servicos_base, produtos_base, headspa_base, massagem_base, atendimentos)
  select p_periodo, i.barbeiro_id,
    sum(case when i.tipo = 'servico' and i.comissao_tipo = 'servico' and not i.coberto_plano then i.valor_cobrado * i.quantidade else 0 end),
    sum(case when i.tipo = 'produto' then i.valor_cobrado * i.quantidade else 0 end),
    sum(case when i.comissao_tipo = 'headspa' then i.valor_cobrado * i.quantidade else 0 end),
    sum(case when i.comissao_tipo = 'massagem' then i.valor_cobrado * i.quantidade else 0 end),
    count(distinct c.id) filter (where i.tipo = 'servico')
  from comanda_itens i join comandas c on c.id = i.comanda_id
  where c.status = 'fechada' and c.caixa_data between ini and fim and i.barbeiro_id is not null
  group by i.barbeiro_id;

  -- pote do mês na 2ª quinzena: fichas do mês inteiro (D-45)
  if segunda then
    v_base := base_pote(mes_ini);
    v_pote := round(v_base * r.pote_pct / 100, 2);
    insert into comissoes (periodo, pessoa_id, fichas)
    select p_periodo, i.barbeiro_id, sum(i.fichas * i.quantidade)
    from comanda_itens i join comandas c on c.id = i.comanda_id
    where c.status = 'fechada' and c.caixa_data between mes_ini and fim and i.barbeiro_id is not null and i.fichas > 0
    group by i.barbeiro_id
    on conflict (periodo, pessoa_id) do update set fichas = excluded.fichas;
    select coalesce(sum(fichas), 0) into tf from comissoes where comissoes.periodo = p_periodo;
    if tf > 0 then
      update comissoes c set pote = round(v_pote * c.fichas / tf, 2),
        extra_pote = round(v_base * p.extra_pote_pts / 100 * c.fichas / tf, 2)
      from pessoas p where p.id = c.pessoa_id and c.periodo = p_periodo;
    end if;
  end if;

  update comissoes c set
    servicos = round(servicos_base * (r.servico_pct + p.extra_avulso_pts) / 100, 2),
    produtos = round(produtos_base * r.produto_pct / 100, 2),
    headspa = round(headspa_base * r.headspa_pct / 100, 2),
    massagem = round(massagem_base * r.massagem_pct / 100, 2),
    ajustes = coalesce((select sum(valor) from ajustes_comissao a where a.periodo = c.periodo and a.pessoa_id = c.pessoa_id), 0)
  from pessoas p where p.id = c.pessoa_id and c.periodo = p_periodo;
  insert into comissoes (periodo, pessoa_id, ajustes)
  select p_periodo, a.pessoa_id, sum(a.valor) from ajustes_comissao a where a.periodo = p_periodo group by a.pessoa_id
  on conflict (periodo, pessoa_id) do nothing;
  update comissoes set total = pote + extra_pote + servicos + produtos + headspa + massagem + ajustes where comissoes.periodo = p_periodo;

  update quinzenas q set status = 'calculada', regra_versao = r.versao, base_pote = case when segunda then v_base end, valor_pote = case when segunda then v_pote end,
    fichas_total = case when segunda then tf end, calculado_em = now(), calculado_por = eu() where q.periodo = p_periodo;
  return jsonb_build_object('periodo', p_periodo, 'regra', r.versao, 'base_pote', v_base, 'pote', v_pote, 'fichas', tf,
    'total', (select coalesce(sum(total), 0) from comissoes where comissoes.periodo = p_periodo));
end $$;

create or replace function ajustar_comissao(periodo date, pessoa text, valor numeric, motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_gerencia(), 'Só a gerência ajusta comissões.');
  perform exigir(coalesce(trim(motivo), '') <> '', 'Informe o motivo do ajuste.');
  perform exigir(coalesce((select status from quinzenas q where q.periodo = ajustar_comissao.periodo), 'aberta') in ('aberta','calculada'), 'Quinzena já publicada.');
  insert into ajustes_comissao (periodo, pessoa_id, valor, motivo, por) values (periodo, pessoa, valor, motivo, eu());
end $$;

create or replace function ajustar_pote(mes date, valor numeric, motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_dono(), 'Ajuste da receita do pote só pelo dono (H-85).');
  perform exigir(coalesce(trim(motivo), '') <> '', 'Informe o motivo.');
  insert into ajustes_pote (mes, valor, motivo, por) values (date_trunc('month', mes)::date, valor, motivo, eu());
  perform registrar_evento('pote.ajustado', null, 'ajustes_pote', mes::text, jsonb_build_object('valor', valor, 'motivo', motivo));
end $$;

-- Publica: grava a cota-parte como valor da nota dos parceiros (o sócio fica de fora, D-62) e lança a saída no financeiro
create or replace function publicar_quinzena(periodo date) returns void
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  perform exigir(sou_dono() or sou_gerencia(), 'Só a gerência publica as comissões.');
  perform exigir((select status from quinzenas q where q.periodo = publicar_quinzena.periodo) = 'calculada', 'Calcule a quinzena antes de publicar.');
  for c in select cm.*, p.parceiro from comissoes cm join pessoas p on p.id = cm.pessoa_id where cm.periodo = publicar_quinzena.periodo and cm.total > 0 loop
    if c.parceiro then
      insert into nf_valores (pessoa_id, periodo, valor, definido_por) values (c.pessoa_id, publicar_quinzena.periodo, c.total, eu())
      on conflict on constraint nf_valores_pkey do update set valor = excluded.valor, definido_por = excluded.definido_por, em = now();
    end if;
    perform lancar('saida', c.total, case when c.parceiro then 'Cota-parte dos parceiros' else 'Comissões' end,
      'Quinzena ' || to_char(publicar_quinzena.periodo, 'DD/MM') || ' · ' || (select nome from pessoas where id = c.pessoa_id), null, 'quinzenas',
      publicar_quinzena.periodo::text || ':' || c.pessoa_id, fim_quinzena(publicar_quinzena.periodo));
  end loop;
  update quinzenas q set status = 'publicada', publicado_em = now(), publicado_por = eu() where q.periodo = publicar_quinzena.periodo;
  perform registrar_evento('comissao.publicada', null, 'quinzenas', publicar_quinzena.periodo::text, jsonb_build_object('total', (select sum(total) from comissoes cm where cm.periodo = publicar_quinzena.periodo)));
end $$;

create or replace function marcar_quinzena_paga(periodo date) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_dono() or sou_gerencia(), 'Sem permissão.');
  update quinzenas q set status = 'paga', pago_em = now() where q.periodo = marcar_quinzena_paga.periodo and status = 'publicada';
end $$;

-- "Sua cota-parte": o que a pessoa acumulou até agora na quinzena aberta (D-64). Pote em fichas até o fechamento (H-99).
create or replace function minha_cota(pessoa text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare quem text := coalesce(pessoa, eu()); ini date := inicio_quinzena(hoje()); fim date := fim_quinzena(inicio_quinzena(hoje()));
  mes_ini date := date_trunc('month', hoje())::date; r regras_pote; x record; fichas_mes int; fichas_casa int; ext numeric;
begin
  perform exigir(quem = eu() or ve_tudo(), 'Sem permissão.');
  select * into r from regras_pote where vigente_desde <= hoje() order by vigente_desde desc, versao desc limit 1;
  select extra_avulso_pts into ext from pessoas where id = quem;
  select
    coalesce(sum(case when i.tipo = 'servico' and i.comissao_tipo = 'servico' and not i.coberto_plano then i.valor_cobrado * i.quantidade end), 0) sb,
    coalesce(sum(case when i.tipo = 'produto' then i.valor_cobrado * i.quantidade end), 0) pb,
    coalesce(sum(case when i.comissao_tipo = 'headspa' then i.valor_cobrado * i.quantidade end), 0) hb,
    coalesce(sum(case when i.comissao_tipo = 'massagem' then i.valor_cobrado * i.quantidade end), 0) mb,
    count(distinct c.id) filter (where i.tipo = 'servico') at
  into x
  from comanda_itens i join comandas c on c.id = i.comanda_id
  where c.status = 'fechada' and c.caixa_data between ini and fim and i.barbeiro_id = quem;
  select coalesce(sum(i.fichas * i.quantidade), 0) into fichas_mes from comanda_itens i join comandas c on c.id = i.comanda_id
    where c.status = 'fechada' and c.caixa_data between mes_ini and hoje() and i.barbeiro_id = quem;
  select coalesce(sum(i.fichas * i.quantidade), 0) into fichas_casa from comanda_itens i join comandas c on c.id = i.comanda_id
    where c.status = 'fechada' and c.caixa_data between mes_ini and hoje();
  return jsonb_build_object('periodo', ini, 'fim', fim, 'atendimentos', x.at,
    'servicos', round(x.sb * (r.servico_pct + coalesce(ext, 0)) / 100, 2), 'produtos', round(x.pb * r.produto_pct / 100, 2),
    'headspa', round(x.hb * r.headspa_pct / 100, 2), 'massagem', round(x.mb * r.massagem_pct / 100, 2),
    'fichas_mes', fichas_mes, 'fichas_casa', fichas_casa,
    'parte_pote_pct', case when fichas_casa > 0 then round(100.0 * fichas_mes / fichas_casa, 1) else 0 end,
    'historico', coalesce((select jsonb_agg(jsonb_build_object('periodo', cm.periodo, 'total', cm.total, 'pote', cm.pote + cm.extra_pote, 'fichas', cm.fichas) order by cm.periodo desc)
      from (select * from comissoes cm join quinzenas q using (periodo) where cm.pessoa_id = quem and q.status in ('publicada','paga') order by periodo desc limit 6) cm), '[]'));
end $$;

-- "Sua evolução" (D-64): a pessoa contra ela mesma e contra a meta; ranking só com a própria posição e o topo, sem expor as últimas posições (H-115)
create or replace function minha_evolucao(pessoa text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare quem text := coalesce(pessoa, eu()); mes_ini date := date_trunc('month', hoje())::date; ant_ini date := (date_trunc('month', hoje()) - interval '1 month')::date;
  ranking jsonb; minha int; total int;
begin
  perform exigir(quem = eu() or ve_tudo(), 'Sem permissão.');
  with base as (
    select i.barbeiro_id pid, count(distinct c.id) filter (where i.tipo = 'servico') at, sum(i.valor_cobrado * i.quantidade) fat,
      sum(case when i.tipo = 'produto' then i.quantidade else 0 end) prod, sum(i.fichas * i.quantidade) fichas
    from comanda_itens i join comandas c on c.id = i.comanda_id
    where c.status = 'fechada' and c.caixa_data >= mes_ini and i.barbeiro_id in (select id from pessoas where papel = 'barbeiro' and ativo)
    group by i.barbeiro_id),
  pos as (select pid, at, row_number() over (order by at desc, fichas desc) n from base)
  select (select n from pos where pid = quem), (select count(*) from pos),
    (select jsonb_agg(jsonb_build_object('nome', split_part(p.nome, ' ', 1), 'posicao', n) order by n) from pos join pessoas p on p.id = pid where n <= 3)
  into minha, total, ranking;
  return jsonb_build_object(
    'mes', mes_ini,
    'este_mes', (select jsonb_build_object('atendimentos', count(distinct c.id) filter (where i.tipo = 'servico'), 'produtos', coalesce(sum(i.quantidade) filter (where i.tipo = 'produto'), 0),
        'fichas', coalesce(sum(i.fichas * i.quantidade), 0), 'headspa', count(*) filter (where i.comissao_tipo = 'headspa'))
      from comanda_itens i join comandas c on c.id = i.comanda_id where c.status = 'fechada' and c.caixa_data >= mes_ini and i.barbeiro_id = quem),
    'mes_passado_ate_hoje', (select jsonb_build_object('atendimentos', count(distinct c.id) filter (where i.tipo = 'servico'), 'produtos', coalesce(sum(i.quantidade) filter (where i.tipo = 'produto'), 0),
        'fichas', coalesce(sum(i.fichas * i.quantidade), 0))
      from comanda_itens i join comandas c on c.id = i.comanda_id where c.status = 'fechada' and c.caixa_data between ant_ini and ant_ini + (hoje() - mes_ini) and i.barbeiro_id = quem),
    'metas', coalesce((select jsonb_agg(jsonb_build_object('indicador', indicador, 'alvo', alvo, 'descricao', descricao)) from metas where mes = mes_ini and (pessoa_id = quem or pessoa_id is null)), '[]'),
    'posicao', case when minha is not null and minha <= greatest(3, total / 2) then minha end,  -- sem destaque para as últimas posições
    'participantes', total,
    'destaques', coalesce(ranking, '[]'));
end $$;

-- Painel da gerência: ranking completo do mês (só gestão)
create or replace function ranking_mes(mes date default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when not ve_tudo() then null else coalesce((select jsonb_agg(x order by x.atendimentos desc) from (
    select p.id, p.nome, count(distinct c.id) filter (where i.tipo = 'servico') atendimentos, coalesce(sum(i.valor_cobrado * i.quantidade), 0) faturamento,
      coalesce(sum(i.quantidade) filter (where i.tipo = 'produto'), 0) produtos, coalesce(sum(i.fichas * i.quantidade), 0) fichas
    from pessoas p left join comanda_itens i on i.barbeiro_id = p.id
      left join comandas c on c.id = i.comanda_id and c.status = 'fechada' and c.caixa_data >= date_trunc('month', coalesce(mes, hoje()))::date
        and c.caixa_data < (date_trunc('month', coalesce(mes, hoje())) + interval '1 month')::date
    where p.ativo and (p.papel = 'barbeiro' or p.atende_spa or p.faz_massagem) group by p.id, p.nome) x), '[]') end $$;

/* ---------------- RLS ---------------- */
do $$
begin
  alter table regras_pote enable row level security;
  drop policy if exists ler on regras_pote;
  create policy ler on regras_pote for select to authenticated using ((select sou_membro()));
  alter table quinzenas enable row level security;
  drop policy if exists ler on quinzenas;
  create policy ler on quinzenas for select to authenticated using ((select sou_membro()));
  alter table comissoes enable row level security;
  drop policy if exists ler on comissoes;
  create policy ler on comissoes for select to authenticated using (pessoa_id = (select eu()) or (select ve_tudo()));
  alter table ajustes_comissao enable row level security;
  drop policy if exists ler on ajustes_comissao;
  create policy ler on ajustes_comissao for select to authenticated using (pessoa_id = (select eu()) or (select ve_tudo()));
  alter table ajustes_pote enable row level security;
  drop policy if exists ler on ajustes_pote;
  create policy ler on ajustes_pote for select to authenticated using ((select ve_tudo()));
  alter table metas enable row level security;
  drop policy if exists ler on metas;
  create policy ler on metas for select to authenticated using (pessoa_id is null or pessoa_id = (select eu()) or (select ve_tudo()));
end $$;

do $$
declare f text;
begin
  foreach f in array array['calcular_quinzena(date)','ajustar_comissao(date,text,numeric,text)','ajustar_pote(date,numeric,text)','publicar_quinzena(date)',
    'marcar_quinzena_paga(date)','minha_cota(text)','minha_evolucao(text)','ranking_mes(date)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
  revoke execute on function base_pote(date) from public, anon, authenticated;
end $$;
