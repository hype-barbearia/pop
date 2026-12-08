-- Hype SuperApp · 028 · assinaturas, cobranças, régua de falha, webhooks e base financeira
-- Desenho: 02-processos/03-assinatura-e-cobranca.md, 04-fechamentos.md, 06-integracoes.md (Celcoin), ADR-002.
-- Decisões: D-11, D-25, D-26, D-27, D-40, D-57, D-58. A tabela "cobrancas" já existe no POP (cobrança de checklist):
-- as cobranças das assinaturas ficam em "cobrancas_assinatura".

/* ---------------- Financeiro (base) ---------------- */
create table if not exists lancamentos (
  id bigserial primary key,
  data date not null default hoje(),
  tipo text not null check (tipo in ('entrada','saida')),
  valor numeric(12,2) not null check (valor >= 0),
  categoria text not null,
  descricao text,
  meio text,
  origem_tabela text, origem_id text,
  conciliado boolean not null default false,
  estornado boolean not null default false,
  criado_por text references pessoas(id),
  criado_em timestamptz not null default now()
);
create index if not exists lancamentos_data on lancamentos (data);
create index if not exists lancamentos_origem on lancamentos (origem_tabela, origem_id);

create table if not exists contas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('pagar','receber')),
  descricao text not null,
  categoria text not null default 'Outras',
  fornecedor text,
  valor numeric(12,2) not null check (valor >= 0),
  vencimento date not null,
  status text not null default 'aberta' check (status in ('aberta','paga','cancelada')),
  pago_em date,
  valor_pago numeric(12,2),
  meio text,
  recorrente_mensal boolean not null default false,
  observacao text,
  documento_path text,
  criado_por text references pessoas(id),
  criado_em timestamptz not null default now()
);
create index if not exists contas_venc on contas (status, vencimento);

-- Conciliação: linhas de extrato (Celcoin, banco, maquininha) e divergências encontradas
create table if not exists extratos (
  id bigserial primary key,
  origem text not null check (origem in ('celcoin','banco','maquininha','outro')),
  data date not null,
  descricao text,
  valor numeric(12,2) not null,
  id_externo text,
  lancamento_id bigint references lancamentos(id),
  importado_em timestamptz not null default now(),
  importado_por text references pessoas(id),
  unique (origem, id_externo)
);
create table if not exists divergencias (
  id serial primary key,
  tipo text not null,
  descricao text not null,
  valor numeric(12,2),
  referencia date,
  ref_tabela text, ref_id text,
  status text not null default 'aberta' check (status in ('aberta','resolvida')),
  resolucao text,
  resolvido_por text references pessoas(id),
  resolvido_em timestamptz,
  criado_em timestamptz not null default now()
);

create or replace function lancar(p_tipo text, p_valor numeric, p_categoria text, p_descricao text, p_meio text default null,
  p_origem_tabela text default null, p_origem_id text default null, p_data date default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare novo bigint;
begin
  insert into lancamentos (data, tipo, valor, categoria, descricao, meio, origem_tabela, origem_id, criado_por)
  values (coalesce(p_data, hoje()), p_tipo, round(p_valor, 2), p_categoria, p_descricao, p_meio, p_origem_tabela, p_origem_id, eu()) returning id into novo;
  return novo;
end $$;
revoke execute on function lancar(text, numeric, text, text, text, text, text, date) from public, anon, authenticated;

/* ---------------- Assinaturas ---------------- */
create table if not exists assinaturas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id),
  plano_id uuid not null references planos(id),
  status text not null default 'pendente' check (status in ('pendente','ativa','em_falha','suspensa','pausada','cancelada','expirada')),
  valor numeric(12,2) not null,
  data_adesao date not null default hoje(),
  dia_cobranca smallint not null default extract(day from now() at time zone 'America/Recife')::smallint check (dia_cobranca between 1 and 28),
  proxima_cobranca date,
  plano_proximo_id uuid references planos(id),         -- D-26: troca vale na próxima cobrança
  valor_proximo numeric(12,2),                          -- D-58: reajuste pela gerente
  canal_adesao text not null default 'balcao' check (canal_adesao in ('balcao','link','importacao','app')),
  vendido_por text references pessoas(id),
  celcoin_id text unique,
  celcoin_cliente_id text,
  link_url text,
  falhas_seguidas int not null default 0,
  vinculada_em timestamptz,
  suspensa_em date,
  pausa_ate date,
  cancelamento_pedido_em timestamptz,
  cancelada_em timestamptz,
  motivo_cancelamento text,
  valida_ate date,                                      -- D-25: usa até o fim do mês já pago
  importada boolean not null default false,
  id_externo text,
  criado_em timestamptz not null default now(),
  criado_por text references pessoas(id)
);
create index if not exists assinaturas_cliente on assinaturas (cliente_id);
create index if not exists assinaturas_status on assinaturas (status);

create table if not exists cobrancas_assinatura (
  id uuid primary key default gen_random_uuid(),
  assinatura_id uuid not null references assinaturas(id),
  referencia date not null,                             -- 1º dia do mês coberto
  valor numeric(12,2) not null,
  vencimento date not null,
  status text not null default 'prevista' check (status in ('prevista','aprovada','falhou','perdida','cancelada','estornada')),
  tentativas int not null default 0,
  ultima_tentativa_em timestamptz,
  proxima_tentativa_em date,
  pago_em timestamptz,
  meio text not null default 'cartao' check (meio in ('cartao','pix','link','dinheiro','outro')),
  taxa numeric(12,2),
  motivo_falha text,
  celcoin_id text unique,
  criado_em timestamptz not null default now(),
  unique (assinatura_id, referencia)
);
create index if not exists cobrancas_assinatura_status on cobrancas_assinatura (status, vencimento);

create table if not exists tentativas_cobranca (
  id bigserial primary key,
  cobranca_id uuid not null references cobrancas_assinatura(id) on delete cascade,
  em timestamptz not null default now(),
  aprovada boolean not null,
  motivo text,
  id_externo text
);
create table if not exists links_pagamento (
  id uuid primary key default gen_random_uuid(),
  assinatura_id uuid references assinaturas(id),
  cobranca_id uuid references cobrancas_assinatura(id),
  url text,
  celcoin_id text unique,
  criado_em timestamptz not null default now(),
  aberto_em timestamptz,
  pago_em timestamptz,
  expira_em timestamptz
);
create table if not exists webhooks_recebidos (
  id bigserial primary key,
  origem text not null,
  id_externo text not null,
  tipo text,
  payload jsonb not null default '{}',
  recebido_em timestamptz not null default now(),
  processado_em timestamptz,
  erro text,
  unique (origem, id_externo)
);

-- Assinatura que vale hoje para o cliente: ativa, em falha (atende como assinante até suspender, H-17) ou cancelada ainda no mês pago (D-25)
create or replace function assinatura_vigente(cliente uuid) returns assinaturas
language sql stable security definer set search_path = public as $$
  select * from assinaturas a where a.cliente_id = cliente
    and (a.status in ('ativa','em_falha') or (a.status = 'cancelada' and a.valida_ate >= hoje()))
  order by a.criado_em desc limit 1 $$;

create or replace function mes_de(d date) returns date language sql immutable as $$ select date_trunc('month', d)::date $$;
create or replace function data_no_mes(ref date, dia int) returns date language sql immutable as
$$ select least(mes_de(ref) + (dia - 1), (mes_de(ref) + interval '1 month - 1 day')::date) $$;

-- Vender: cria a assinatura pendente. A vinculação do cartão (no balcão ou pelo link) a ativa e conta a conversão (D-11, D-40)
create or replace function criar_assinatura(cliente uuid, plano uuid, canal text default 'balcao', dia int default null, vendido_por text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare p planos; novo uuid;
begin
  perform exigir(le_operacao() or ator_tipo() = 'sistema', 'Sem permissão para vender planos.');
  select * into p from planos where id = plano and ativo;
  perform exigir(p.id is not null, 'Plano não encontrado ou desativado.');
  perform exigir((select a.id from assinatura_vigente(cliente) a) is null and not exists (select 1 from assinaturas where cliente_id = cliente and status in ('pendente','suspensa','pausada')),
    'O cliente já tem uma assinatura. Use troca de plano ou reative a existente.');
  insert into assinaturas (cliente_id, plano_id, valor, canal_adesao, dia_cobranca, vendido_por, criado_por)
  values (cliente, plano, p.preco, coalesce(canal, 'balcao'), least(28, coalesce(dia, extract(day from now() at time zone 'America/Recife')::int)), coalesce(vendido_por, eu()), eu())
  returning id into novo;
  perform registrar_evento('assinatura.criada', cliente, 'assinaturas', novo::text, jsonb_build_object('plano', p.nome, 'valor', p.preco, 'canal', canal));
  return novo;
end $$;

-- Cartão vinculado (balcão confirma, ou 1º aviso de tentativa da Celcoin no link): ativa e gera a 1ª cobrança
create or replace function vincular_assinatura(assinatura uuid, celcoin text default null, cliente_celcoin text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a assinaturas;
begin
  perform exigir(le_operacao() or ator_tipo() = 'sistema', 'Sem permissão.');
  select * into a from assinaturas where id = assinatura;
  perform exigir(a.status = 'pendente', 'Esta assinatura já foi vinculada.');
  update assinaturas set status = 'ativa', vinculada_em = now(), celcoin_id = coalesce(celcoin, celcoin_id), celcoin_cliente_id = coalesce(cliente_celcoin, celcoin_cliente_id),
    proxima_cobranca = hoje() where id = a.id;
  update clientes set situacao = 'saudavel' where id = a.cliente_id and situacao in ('lead','inativo','cancelado','atencao','risco');
  perform registrar_evento('assinatura.ativada', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('canal', a.canal_adesao));
  perform registrar_evento('conversao', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('tipo', 'assinatura', 'valor', a.valor));
  perform gerar_cobranca(a.id, hoje());
end $$;

-- Cobrança do mês (uma por mês de assinatura); aplica troca de plano e reajuste pendentes (D-26, D-58)
create or replace function gerar_cobranca(assinatura uuid, ref date default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare a assinaturas; novo uuid; r date := mes_de(coalesce(ref, hoje())); valor_ numeric;
begin
  select * into a from assinaturas where id = assinatura;
  if a.plano_proximo_id is not null then
    update assinaturas set plano_id = plano_proximo_id, valor = coalesce(valor_proximo, (select preco from planos where id = plano_proximo_id)), plano_proximo_id = null, valor_proximo = null
     where id = a.id returning * into a;
    perform registrar_evento('assinatura.trocada', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('plano', (select nome from planos where id = a.plano_id)));
  elsif a.valor_proximo is not null then
    update assinaturas set valor = valor_proximo, valor_proximo = null where id = a.id returning * into a;
  end if;
  valor_ := a.valor;
  insert into cobrancas_assinatura (assinatura_id, referencia, valor, vencimento, proxima_tentativa_em)
  values (a.id, r, valor_, greatest(hoje(), data_no_mes(r, a.dia_cobranca)), greatest(hoje(), data_no_mes(r, a.dia_cobranca)))
  on conflict (assinatura_id, referencia) do nothing returning id into novo;
  update assinaturas set proxima_cobranca = data_no_mes((r + interval '1 month')::date, a.dia_cobranca) where id = a.id;
  if novo is not null then
    perform registrar_evento('cobranca.prevista', a.cliente_id, 'cobrancas_assinatura', novo::text, jsonb_build_object('valor', valor_, 'referencia', r, 'celcoin', a.celcoin_id));
  end if;
  return novo;
end $$;

-- Resultado de uma tentativa (webhook da Celcoin pelo n8n/Edge Function, ou registro manual de Pix/dinheiro pela gerência). Régua de falha (processo 03, seção 4)
create or replace function registrar_resultado_cobranca(cobranca uuid, aprovada boolean, motivo text default null, id_externo text default null,
  taxa numeric default null, meio text default null) returns void
language plpgsql security definer set search_path = public as $$
declare c cobrancas_assinatura; a assinaturas; tx numeric; limite int := coalesce(param_num('regua_tentativas_suspensao'), 3)::int;
begin
  perform exigir(sou_gerencia() or ator_tipo() = 'sistema', 'Só a gerência registra pagamentos de assinatura.');
  select * into c from cobrancas_assinatura where id = cobranca for update;
  perform exigir(c.id is not null, 'Cobrança não encontrada.');
  if id_externo is not null and exists (select 1 from tentativas_cobranca t where t.id_externo = registrar_resultado_cobranca.id_externo) then return; end if;
  if c.status = 'aprovada' then return; end if;
  select * into a from assinaturas where id = c.assinatura_id;
  insert into tentativas_cobranca (cobranca_id, aprovada, motivo, id_externo) values (c.id, aprovada, motivo, id_externo);
  -- D-40: na assinatura por link, o 1º aviso de tentativa marca a vinculação
  if a.status = 'pendente' then
    update assinaturas set status = 'ativa', vinculada_em = now(), proxima_cobranca = coalesce(proxima_cobranca, hoje()) where id = a.id;
    perform registrar_evento('conversao', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('tipo', 'assinatura', 'valor', a.valor, 'canal', 'link'));
    select * into a from assinaturas where id = a.id;
  end if;
  if aprovada then
    tx := coalesce(taxa, case when coalesce(meio, c.meio) in ('cartao','link') then round(c.valor * coalesce(param_num('custo_cobranca_pct'), 0) / 100 + coalesce(param_num('custo_cobranca_fixo'), 0), 2) else 0 end);
    update cobrancas_assinatura set status = 'aprovada', tentativas = tentativas + 1, ultima_tentativa_em = now(), pago_em = now(), taxa = tx,
      meio = coalesce(registrar_resultado_cobranca.meio, cobrancas_assinatura.meio), celcoin_id = coalesce(cobrancas_assinatura.celcoin_id, id_externo), proxima_tentativa_em = null where id = c.id;
    update assinaturas set status = case when status in ('em_falha','suspensa') then 'ativa' else status end, falhas_seguidas = 0, suspensa_em = null,
      valida_ate = greatest(coalesce(valida_ate, hoje()), (mes_de(c.referencia) + interval '1 month - 1 day')::date) where id = a.id;
    perform lancar('entrada', c.valor, 'Assinaturas', 'Mensalidade ' || to_char(c.referencia, 'MM/YYYY'), coalesce(meio, c.meio), 'cobrancas_assinatura', c.id::text);
    if tx > 0 then perform lancar('saida', tx, 'Taxas de cartão e gateway', 'Taxa da cobrança ' || to_char(c.referencia, 'MM/YYYY'), coalesce(meio, c.meio), 'cobrancas_assinatura', c.id::text); end if;
    perform registrar_evento(case when a.status = 'suspensa' then 'assinatura.reativada' else 'cobranca.aprovada' end, a.cliente_id, 'cobrancas_assinatura', c.id::text,
      jsonb_build_object('valor', c.valor, 'referencia', c.referencia), false, 'cobranca.aprovada:' || c.id);
  else
    update cobrancas_assinatura set status = 'falhou', tentativas = tentativas + 1, ultima_tentativa_em = now(), motivo_falha = motivo,
      proxima_tentativa_em = hoje() + coalesce(param_num('regua_intervalo_dias'), 3)::int where id = c.id;
    update assinaturas set falhas_seguidas = falhas_seguidas + 1,
      status = case when falhas_seguidas + 1 >= limite then 'suspensa' else 'em_falha' end,
      suspensa_em = case when falhas_seguidas + 1 >= limite then hoje() else suspensa_em end where id = a.id returning * into a;
    perform registrar_evento(case when a.status = 'suspensa' then 'assinatura.suspensa' else 'cobranca.falhou' end, a.cliente_id, 'cobrancas_assinatura', c.id::text,
      jsonb_build_object('tentativa', a.falhas_seguidas, 'motivo', motivo, 'valor', c.valor));
    perform criar_tarefa(case when a.status = 'suspensa' then 'risco' else 'cobranca' end, a.cliente_id,
      case when a.status = 'suspensa' then 'Plano suspenso por falta de pagamento' when a.falhas_seguidas = 1 then 'Cobrança recusada: avisar o cliente e mandar o link'
           else 'Cobrança recusada de novo: ligar para o cliente' end,
      'gerente', now() + interval '1 day', 'cobrancas_assinatura', c.id::text);
  end if;
end $$;

-- Pagamento por Pix ou dinheiro de uma mensalidade em atraso (gerência)
create or replace function pagar_mensalidade_manual(cobranca uuid, meio text, obs text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_gerencia(), 'Só a gerência registra este pagamento.');
  perform exigir(meio in ('pix','dinheiro','link','outro'), 'Meio inválido.');
  perform registrar_resultado_cobranca(cobranca, true, obs, null, 0, meio);
end $$;

create or replace function trocar_plano(assinatura uuid, plano uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a assinaturas;
begin
  perform exigir(sou_gerencia(), 'Troca de plano é com a gerente (D-07).');
  select * into a from assinaturas where id = assinatura;
  perform exigir(a.status in ('ativa','em_falha','pausada'), 'Assinatura não está ativa.');
  perform exigir(exists (select 1 from planos where id = plano and ativo), 'Plano inválido.');
  update assinaturas set plano_proximo_id = plano, valor_proximo = null where id = a.id;
  perform registrar_evento('assinatura.troca_agendada', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('plano', (select nome from planos where id = plano), 'vale_em', a.proxima_cobranca));
end $$;

-- D-58: reajuste só pela gerente, assinante por assinante, vale na próxima cobrança (H-113)
create or replace function reajustar_assinatura(assinatura uuid, valor numeric, motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare a assinaturas;
begin
  perform exigir(sou_gerencia(), 'Só a gerente reajusta assinaturas (D-58).');
  perform exigir(valor > 0 and coalesce(trim(motivo), '') <> '', 'Informe o novo valor e o motivo.');
  select * into a from assinaturas where id = assinatura;
  update assinaturas set valor_proximo = round(valor, 2) where id = a.id;
  perform registrar_evento('assinatura.reajustada', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('de', a.valor, 'para', valor, 'motivo', motivo));
end $$;

create or replace function pausar_assinatura(assinatura uuid, ate date, motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare a assinaturas;
begin
  perform exigir(sou_gerencia(), 'Pausa é com a gerente.');
  perform exigir(ate > hoje(), 'A pausa precisa terminar depois de hoje.');
  update assinaturas set status = 'pausada', pausa_ate = ate where id = assinatura and status in ('ativa','em_falha') returning * into a;
  perform exigir(a.id is not null, 'Assinatura não pode ser pausada.');
  perform registrar_evento('assinatura.pausada', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('ate', ate, 'motivo', motivo));
end $$;

-- Cancelar: gerente decide (D-07, D-28). Usa até o fim do mês pago (D-25). Atendente só registra o pedido (tarefa).
create or replace function cancelar_assinatura(assinatura uuid, motivo text, obs text default null) returns void
language plpgsql security definer set search_path = public as $$
declare a assinaturas;
begin
  select * into a from assinaturas where id = assinatura;
  perform exigir(a.id is not null, 'Assinatura não encontrada.');
  if not sou_gerencia() then
    perform exigir(le_operacao(), 'Sem permissão.');
    update assinaturas set cancelamento_pedido_em = now() where id = a.id;
    perform criar_tarefa('cancelamento', a.cliente_id, 'Pedido de cancelamento: ' || coalesce(motivo, 'sem motivo'), 'gerente', now() + interval '1 day', 'assinaturas', a.id::text);
    perform registrar_evento('cancelamento.pedido', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('motivo', motivo, 'obs', obs));
    return;
  end if;
  perform exigir(coalesce(trim(motivo), '') <> '', 'Escolha o motivo do cancelamento.');
  perform exigir(a.status not in ('cancelada','expirada'), 'Assinatura já cancelada.');
  update assinaturas set status = 'cancelada', cancelada_em = now(), motivo_cancelamento = motivo,
    valida_ate = coalesce((select max((mes_de(referencia) + interval '1 month - 1 day')::date) from cobrancas_assinatura where assinatura_id = a.id and status = 'aprovada'), hoje())
   where id = a.id;
  update cobrancas_assinatura set status = 'cancelada' where assinatura_id = a.id and status in ('prevista','falhou');
  perform registrar_evento('assinatura.cancelada', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('motivo', motivo, 'obs', obs));
end $$;

create or replace function reativar_assinatura(assinatura uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a assinaturas;
begin
  perform exigir(sou_gerencia(), 'Reativação é com a gerente.');
  update assinaturas set status = 'ativa', pausa_ate = null, suspensa_em = null, falhas_seguidas = 0, cancelada_em = null, motivo_cancelamento = null
   where id = assinatura and status in ('pausada','suspensa','cancelada') returning * into a;
  perform exigir(a.id is not null, 'Assinatura não pode ser reativada.');
  perform registrar_evento('assinatura.reativada', a.cliente_id, 'assinaturas', a.id::text, '{}');
  perform gerar_cobranca(a.id, hoje());
end $$;

-- Rotina diária: gera as cobranças do dia, aplica a régua e os prazos (pg_cron)
create or replace function rotina_assinaturas() returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_cob int := 0; n_canc int := 0; n_pausa int := 0; a record;
begin
  for a in select id from assinaturas where status in ('ativa','em_falha') and proxima_cobranca <= hoje() loop
    if gerar_cobranca(a.id, (select proxima_cobranca from assinaturas where id = a.id)) is not null then n_cob := n_cob + 1; end if;
  end loop;
  -- D-27: suspensa há mais de 30 dias vira cancelada
  for a in select id, cliente_id from assinaturas where status = 'suspensa' and suspensa_em <= hoje() - coalesce(param_num('suspensa_para_cancelada_dias'), 30)::int loop
    update assinaturas set status = 'cancelada', cancelada_em = now(), motivo_cancelamento = 'Suspensa sem pagamento', valida_ate = hoje() where id = a.id;
    update cobrancas_assinatura set status = 'perdida' where assinatura_id = a.id and status in ('prevista','falhou');
    perform registrar_evento('assinatura.cancelada', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('motivo', 'Suspensa sem pagamento'), false, null, null, 'sistema');
    n_canc := n_canc + 1;
  end loop;
  for a in select id, cliente_id from assinaturas where status = 'pausada' and pausa_ate <= hoje() loop
    update assinaturas set status = 'ativa', pausa_ate = null where id = a.id;
    perform registrar_evento('assinatura.reativada', a.cliente_id, 'assinaturas', a.id::text, jsonb_build_object('fim_da_pausa', true), false, null, null, 'sistema');
    n_pausa := n_pausa + 1;
  end loop;
  update assinaturas set status = 'expirada' where status = 'cancelada' and valida_ate < hoje() - 1;
  return jsonb_build_object('cobrancas', n_cob, 'canceladas', n_canc, 'pausas_encerradas', n_pausa);
end $$;

-- Webhook: grava antes de processar; repetido é ignorado (06-integracoes, seção 2)
create or replace function receber_webhook(origem text, id_externo text, tipo text, payload jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare novo bigint;
begin
  perform exigir(ator_tipo() = 'sistema', 'Só o sistema registra webhooks.');
  insert into webhooks_recebidos (origem, id_externo, tipo, payload) values (origem, id_externo, tipo, payload) on conflict do nothing returning id into novo;
  return novo is not null;
end $$;
revoke execute on function receber_webhook(text, text, text, jsonb) from public, anon, authenticated;
grant execute on function receber_webhook(text, text, text, jsonb) to service_role;

/* ---------------- Contas a pagar e a receber ---------------- */
create or replace function salvar_conta(dados jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare novo uuid := nullif(dados->>'id', '')::uuid;
begin
  perform exigir(sou_gerencia(), 'Só a gerência lança contas.');
  perform exigir(coalesce(trim(dados->>'descricao'), '') <> '' and (dados->>'valor')::numeric >= 0 and nullif(dados->>'vencimento', '') is not null, 'Preencha descrição, valor e vencimento.');
  if novo is null then
    insert into contas (tipo, descricao, categoria, fornecedor, valor, vencimento, recorrente_mensal, observacao, criado_por)
    values (coalesce(dados->>'tipo', 'pagar'), trim(dados->>'descricao'), coalesce(nullif(dados->>'categoria', ''), 'Outras'), nullif(dados->>'fornecedor', ''),
      round((dados->>'valor')::numeric, 2), (dados->>'vencimento')::date, coalesce((dados->>'recorrente_mensal')::boolean, false), nullif(dados->>'observacao', ''), eu())
    returning id into novo;
  else
    update contas set descricao = trim(dados->>'descricao'), categoria = coalesce(nullif(dados->>'categoria', ''), categoria), fornecedor = nullif(dados->>'fornecedor', ''),
      valor = round((dados->>'valor')::numeric, 2), vencimento = (dados->>'vencimento')::date, recorrente_mensal = coalesce((dados->>'recorrente_mensal')::boolean, recorrente_mensal),
      observacao = nullif(dados->>'observacao', '') where id = novo and status = 'aberta';
  end if;
  return novo;
end $$;

create or replace function baixar_conta(conta uuid, pago_em date default null, valor_pago numeric default null, meio text default null) returns void
language plpgsql security definer set search_path = public as $$
declare c contas;
begin
  perform exigir(sou_gerencia(), 'Só a gerência baixa contas.');
  update contas set status = 'paga', pago_em = coalesce(baixar_conta.pago_em, hoje()), valor_pago = coalesce(baixar_conta.valor_pago, valor), meio = baixar_conta.meio
   where id = conta and status = 'aberta' returning * into c;
  perform exigir(c.id is not null, 'Conta já baixada ou cancelada.');
  perform lancar(case when c.tipo = 'pagar' then 'saida' else 'entrada' end, c.valor_pago, c.categoria, c.descricao, c.meio, 'contas', c.id::text, c.pago_em);
  if c.recorrente_mensal then
    insert into contas (tipo, descricao, categoria, fornecedor, valor, vencimento, recorrente_mensal, observacao, criado_por)
    values (c.tipo, c.descricao, c.categoria, c.fornecedor, c.valor, (c.vencimento + interval '1 month')::date, true, c.observacao, eu());
  end if;
end $$;

create or replace function cancelar_conta(conta uuid, motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_gerencia(), 'Só a gerência cancela contas.');
  update contas set status = 'cancelada', observacao = coalesce(observacao || ' · ', '') || 'Cancelada: ' || coalesce(motivo, '') where id = conta and status = 'aberta';
end $$;

-- Conciliação: linhas de extrato importadas e casamento automático por valor e data
create or replace function importar_extrato(origem text, linhas jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x jsonb; n int := 0; casadas int := 0; e bigint; l bigint;
begin
  perform exigir(sou_gerencia(), 'Só a gerência importa extratos.');
  for x in select * from jsonb_array_elements(linhas) loop
    insert into extratos (origem, data, descricao, valor, id_externo, importado_por)
    values (origem, (x->>'data')::date, x->>'descricao', (x->>'valor')::numeric, coalesce(nullif(x->>'id', ''), md5(x::text)), eu())
    on conflict do nothing returning id into e;
    if e is null then continue; end if;
    n := n + 1;
    select lc.id into l from lancamentos lc where not lc.conciliado and not lc.estornado
      and lc.valor = abs((x->>'valor')::numeric) and lc.tipo = case when (x->>'valor')::numeric >= 0 then 'entrada' else 'saida' end
      and lc.data between (x->>'data')::date - 3 and (x->>'data')::date + 3 order by abs(lc.data - (x->>'data')::date) limit 1;
    if l is not null then update extratos set lancamento_id = l where id = e; update lancamentos set conciliado = true where id = l; casadas := casadas + 1; end if;
  end loop;
  return jsonb_build_object('importadas', n, 'casadas', casadas);
end $$;

create or replace function resolver_divergencia(divergencia int, resolucao text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_gerencia(), 'Só a gerência resolve divergências.');
  perform exigir(coalesce(trim(resolucao), '') <> '', 'Descreva o que foi feito.');
  update divergencias set status = 'resolvida', resolucao = resolver_divergencia.resolucao, resolvido_por = eu(), resolvido_em = now() where id = divergencia;
end $$;

-- Lançamento avulso (despesa ou receita sem conta)
create or replace function lancar_manual(tipo text, valor numeric, categoria text, descricao text, meio text default null, data date default null) returns bigint
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_gerencia(), 'Só a gerência faz lançamentos.');
  perform exigir(valor > 0 and coalesce(trim(descricao), '') <> '', 'Informe valor e descrição.');
  return lancar(tipo, valor, categoria, descricao, meio, 'manual', null, data);
end $$;

/* ---------------- RLS ---------------- */
do $$
declare t text;
begin
  foreach t in array array['assinaturas','cobrancas_assinatura','tentativas_cobranca','links_pagamento'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists ler on %I', t);
    execute format('create policy ler on %I for select to authenticated using ((select le_operacao()) or (select sou_dev()))', t);
  end loop;
  foreach t in array array['lancamentos','contas','extratos','divergencias'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists ler on %I', t);
    execute format('create policy ler on %I for select to authenticated using ((select sou_gerencia()) or (select ve_tudo()) or (select sou_dev()))', t);
  end loop;
  alter table webhooks_recebidos enable row level security;
  drop policy if exists ler on webhooks_recebidos;
  create policy ler on webhooks_recebidos for select to authenticated using ((select sou_dev()) or (select sou_dono()));
end $$;

do $$
declare f text;
begin
  foreach f in array array['assinatura_vigente(uuid)','criar_assinatura(uuid,uuid,text,integer,text)','vincular_assinatura(uuid,text,text)','gerar_cobranca(uuid,date)',
    'registrar_resultado_cobranca(uuid,boolean,text,text,numeric,text)','pagar_mensalidade_manual(uuid,text,text)','trocar_plano(uuid,uuid)','reajustar_assinatura(uuid,numeric,text)',
    'pausar_assinatura(uuid,date,text)','cancelar_assinatura(uuid,text,text)','reativar_assinatura(uuid)','salvar_conta(jsonb)','baixar_conta(uuid,date,numeric,text)',
    'cancelar_conta(uuid,text)','importar_extrato(text,jsonb)','resolver_divergencia(integer,text)','lancar_manual(text,numeric,text,text,text,date)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
  revoke execute on function rotina_assinaturas() from public, anon, authenticated;
  revoke execute on function gerar_cobranca(uuid, date) from authenticated;
end $$;

-- A agenda do barbeiro mostra se o cliente é assinante (sem valores)
create or replace function minha_agenda(d date default null, pessoa text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id, 'inicio', a.inicio, 'fim', a.fim, 'status', a.status, 'tipo', a.tipo, 'observacao', a.observacao,
    'cliente', split_part(c.nome, ' ', 1), 'cliente_id', a.cliente_id,
    'plano', (select p.nome from assinatura_vigente(c.id) v join planos p on p.id = v.plano_id),
    'visitas', c.visitas, 'ultima_visita', c.ultima_visita, 'lembrete', c.lembrete_agendar, 'menor', c.menor,
    'preferencias', (select coalesce(jsonb_object_agg(cc.nome, c.preferencias->cc.chave), '{}') from campos_cliente cc where cc.no_brief and cc.ativo and c.preferencias ? cc.chave),
    'servicos', (select jsonb_agg(s.nome order by x.ordem) from agendamento_servicos x join servicos s on s.id = x.servico_id where x.agendamento_id = a.id)
  ) order by a.inicio), '[]')
  from agendamentos a join clientes c on c.id = a.cliente_id
  where a.barbeiro_id = coalesce(case when ve_tudo() or sou_balcao() then pessoa end, eu())
    and dia_recife(a.inicio) = coalesce(d, hoje()) and a.status <> 'cancelado' $$;
