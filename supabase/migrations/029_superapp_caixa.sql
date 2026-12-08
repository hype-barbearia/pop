-- Hype SuperApp · 029 · caixa do dia, comandas, preços do assinante, pagamentos e estoque
-- Desenho: 02-processos/02-atendimento-e-caixa.md, 04-fechamentos.md. Decisões D-18, D-30, D-44, D-60; H-11, H-12, H-112.

create table if not exists caixas_dia (
  data date primary key,
  status text not null default 'aberto' check (status in ('aberto','fechado','conferido')),
  troco_inicial numeric(12,2) not null default 0,
  aberto_por text references pessoas(id), aberto_em timestamptz not null default now(),
  esperado jsonb, contado jsonb, diferenca numeric(12,2),
  justificativa text,
  fechado_por text references pessoas(id), fechado_em timestamptz,
  conferido_por text references pessoas(id), conferido_em timestamptz
);

create table if not exists comandas (
  id uuid primary key default gen_random_uuid(),
  numero serial,
  caixa_data date not null default hoje(),
  cliente_id uuid references clientes(id),
  agendamento_id uuid references agendamentos(id),
  status text not null default 'aberta' check (status in ('aberta','fechada','pendente','estornada')),
  total numeric(12,2) not null default 0,
  pago numeric(12,2) not null default 0,
  observacao text,
  pedido_barbeiro text,                  -- D-18: o que o barbeiro registrou no app
  aberta_por text references pessoas(id), aberta_em timestamptz not null default now(),
  fechada_por text references pessoas(id), fechada_em timestamptz,
  estornada_por text references pessoas(id), estornada_em timestamptz, estorno_motivo text,
  pendente_motivo text
);
create index if not exists comandas_caixa on comandas (caixa_data);
create index if not exists comandas_cliente on comandas (cliente_id);

create table if not exists comanda_itens (
  id serial primary key,
  comanda_id uuid not null references comandas(id) on delete cascade,
  tipo text not null check (tipo in ('servico','produto','avulso')),
  servico_id uuid references servicos(id),
  produto_id uuid references produtos(id),
  descricao text not null,
  quantidade int not null default 1 check (quantidade > 0),
  barbeiro_id text references pessoas(id),
  preco_tabela numeric(12,2) not null default 0,
  desconto numeric(12,2) not null default 0,
  valor_cobrado numeric(12,2) not null default 0,
  coberto_plano boolean not null default false,
  assinatura_id uuid references assinaturas(id),
  regra_preco text,                      -- de onde saiu o preço (plano, fora dos dias, 10% do assinante, cortesia...)
  motivo_desconto text,
  comissao_tipo text not null default 'servico',
  fichas int not null default 0,         -- fichas do pote (só atendimento do plano para assinante, D-45)
  adicionado_por text references pessoas(id),
  adicionado_em timestamptz not null default now()
);
create index if not exists comanda_itens_comanda on comanda_itens (comanda_id);
create index if not exists comanda_itens_barbeiro on comanda_itens (barbeiro_id);

create table if not exists pagamentos (
  id serial primary key,
  comanda_id uuid not null references comandas(id) on delete cascade,
  meio text not null,
  valor numeric(12,2) not null check (valor > 0),
  recebido_por text references pessoas(id),
  recebido_em timestamptz not null default now(),
  id_externo text,
  estornado boolean not null default false
);

create table if not exists movimentos_estoque (
  id bigserial primary key,
  produto_id uuid not null references produtos(id),
  quantidade int not null,
  motivo text not null check (motivo in ('venda','compra','ajuste','perda','contagem','estorno')),
  comanda_id uuid references comandas(id),
  obs text,
  por text references pessoas(id),
  em timestamptz not null default now()
);

/* ---------------- Preço para o cliente (catálogo + regras do plano) ---------------- */
create or replace function preco_item(cliente uuid, servico uuid default null, produto uuid default null, d date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v assinaturas; p planos; s servicos; pr produtos; dia date := coalesce(d, hoje()); base numeric; pct numeric;
begin
  if cliente is not null then v := assinatura_vigente(cliente); end if;
  if v.id is not null then select * into p from planos where id = v.plano_id; end if;
  if servico is not null then
    select * into s from servicos where id = servico; base := s.preco;
    if p.id is not null and exists (select 1 from plano_servicos ps where ps.plano_id = p.id and ps.servico_id = s.id) then
      if extract(dow from dia)::smallint = any(p.dias_semana) then
        return jsonb_build_object('preco_tabela', base, 'valor', 0, 'desconto', base, 'coberto', true, 'regra', 'Coberto pelo plano ' || p.nome, 'assinatura_id', v.id, 'fichas', s.fichas_pote);
      elsif p.desconto_fora_dias_pct > 0 then
        return jsonb_build_object('preco_tabela', base, 'valor', round(base * (1 - p.desconto_fora_dias_pct / 100), 2), 'desconto', round(base * p.desconto_fora_dias_pct / 100, 2),
          'coberto', false, 'regra', format('%s%% do Essential fora dos dias do plano', p.desconto_fora_dias_pct::int), 'assinatura_id', v.id, 'fichas', 0);
      end if;
    end if;
  else
    select * into pr from produtos where id = produto; base := pr.preco;
  end if;
  if p.id is not null then
    pct := coalesce(p.desconto_extras_pct, param_num('desconto_extras_assinante_pct'), 10);
    return jsonb_build_object('preco_tabela', base, 'valor', round(base * (1 - pct / 100), 2), 'desconto', round(base * pct / 100, 2), 'coberto', false,
      'regra', format('%s%% do assinante', pct::int), 'assinatura_id', v.id, 'fichas', 0);
  end if;
  return jsonb_build_object('preco_tabela', base, 'valor', base, 'desconto', 0, 'coberto', false, 'regra', 'Tabela', 'assinatura_id', null, 'fichas', 0);
end $$;

create or replace function garantir_caixa(d date default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into caixas_dia (data, aberto_por) values (coalesce(d, hoje()), eu()) on conflict (data) do nothing;
  perform exigir((select status from caixas_dia where data = coalesce(d, hoje())) = 'aberto', 'O caixa deste dia já foi fechado.');
end $$;

create or replace function abrir_caixa(troco numeric default 0) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_balcao(), 'Sem permissão.');
  insert into caixas_dia (data, troco_inicial, aberto_por) values (hoje(), coalesce(troco, 0), eu())
  on conflict (data) do update set troco_inicial = excluded.troco_inicial where caixas_dia.status = 'aberto';
  perform registrar_evento('caixa.aberto', null, 'caixas_dia', hoje()::text, jsonb_build_object('troco', troco));
end $$;

create or replace function recalcular_comanda(comanda uuid) returns void language sql security definer set search_path = public as $$
  update comandas c set total = coalesce((select sum(valor_cobrado * quantidade) from comanda_itens where comanda_id = c.id), 0),
    pago = coalesce((select sum(valor) from pagamentos where comanda_id = c.id and not estornado), 0) where c.id = comanda $$;

create or replace function adicionar_item(comanda uuid, dados jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare c comandas; s servicos; pr produtos; preco jsonb; tipo_ text := coalesce(dados->>'tipo', 'servico'); novo int; valor_ numeric; desc_ numeric := 0;
  qtd int := coalesce((dados->>'quantidade')::int, 1); barb text := nullif(dados->>'barbeiro_id', ''); a agendamentos; dia date;
begin
  select * into c from comandas where id = comanda;
  perform exigir(c.id is not null and c.status = 'aberta', 'A comanda não está aberta.');
  select * into a from agendamentos where id = c.agendamento_id;
  perform exigir(le_operacao() or (a.barbeiro_id = eu() and barb is not distinct from eu()), 'Sem permissão.');
  dia := coalesce(dia_recife(a.inicio), c.caixa_data);
  if tipo_ = 'servico' then
    select * into s from servicos where id = (dados->>'servico_id')::uuid;
    perform exigir(s.id is not null, 'Escolha o serviço.');
    preco := preco_item(c.cliente_id, s.id, null, dia);
    valor_ := (preco->>'valor')::numeric;
    -- "a partir de" (H-84): a recepção informa o valor final, dentro da faixa
    if s.preco_variavel and nullif(dados->>'valor', '') is not null and not (preco->>'coberto')::boolean then
      perform exigir((dados->>'valor')::numeric >= s.preco and (s.preco_maximo is null or (dados->>'valor')::numeric <= s.preco_maximo),
        format('O valor de %s precisa ficar entre %s e %s.', s.nome, s.preco, coalesce(s.preco_maximo::text, 'o máximo')));
      valor_ := round((dados->>'valor')::numeric * (1 - coalesce(nullif(replace(preco->>'regra', '% do assinante', ''), preco->>'regra')::numeric, 0) / 100), 2);
      preco := preco || jsonb_build_object('preco_tabela', (dados->>'valor')::numeric);
    end if;
    insert into comanda_itens (comanda_id, tipo, servico_id, descricao, quantidade, barbeiro_id, preco_tabela, desconto, valor_cobrado, coberto_plano, assinatura_id, regra_preco,
      comissao_tipo, fichas, adicionado_por)
    values (c.id, 'servico', s.id, s.nome, qtd, coalesce(barb, a.barbeiro_id), (preco->>'preco_tabela')::numeric, (preco->>'preco_tabela')::numeric - valor_, valor_,
      (preco->>'coberto')::boolean, nullif(preco->>'assinatura_id', '')::uuid, preco->>'regra', s.comissao_tipo, coalesce((preco->>'fichas')::int, 0), eu())
    returning id into novo;
  elsif tipo_ = 'produto' then
    select * into pr from produtos where id = (dados->>'produto_id')::uuid;
    perform exigir(pr.id is not null and pr.ativo, 'Escolha o produto.');
    preco := preco_item(c.cliente_id, null, pr.id, dia);
    insert into comanda_itens (comanda_id, tipo, produto_id, descricao, quantidade, barbeiro_id, preco_tabela, desconto, valor_cobrado, assinatura_id, regra_preco, comissao_tipo, adicionado_por)
    values (c.id, 'produto', pr.id, pr.nome, qtd, coalesce(barb, a.barbeiro_id), (preco->>'preco_tabela')::numeric, (preco->>'desconto')::numeric, (preco->>'valor')::numeric,
      nullif(preco->>'assinatura_id', '')::uuid, preco->>'regra', 'produto', eu())
    returning id into novo;
  else
    perform exigir(sou_gerencia(), 'Item avulso (valor digitado) só pela gerência.');
    perform exigir(coalesce(trim(dados->>'descricao'), '') <> '' and (dados->>'valor')::numeric >= 0, 'Informe a descrição e o valor.');
    insert into comanda_itens (comanda_id, tipo, descricao, quantidade, barbeiro_id, preco_tabela, valor_cobrado, regra_preco, comissao_tipo, adicionado_por)
    values (c.id, 'avulso', trim(dados->>'descricao'), qtd, barb, (dados->>'valor')::numeric, (dados->>'valor')::numeric, 'Valor informado pela gerência', 'nenhuma', eu())
    returning id into novo;
  end if;
  perform recalcular_comanda(c.id);
  return novo;
end $$;

-- Desconto manual, cortesia (H-112: desconto de 100% com motivo, pela gerente)
create or replace function descontar_item(item int, valor_desconto numeric, motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare i comanda_itens;
begin
  perform exigir(sou_gerencia(), 'Desconto manual e cortesia só pela gerência.');
  perform exigir(coalesce(trim(motivo), '') <> '', 'Informe o motivo do desconto.');
  select * into i from comanda_itens where id = item;
  perform exigir((select status from comandas where id = i.comanda_id) = 'aberta', 'A comanda não está aberta.');
  perform exigir(valor_desconto between 0 and i.preco_tabela, 'Desconto maior que o preço.');
  update comanda_itens set desconto = round(valor_desconto, 2), valor_cobrado = round(preco_tabela - valor_desconto, 2),
    regra_preco = case when valor_desconto >= preco_tabela then 'Cortesia' else 'Desconto da gerência' end, motivo_desconto = motivo where id = item;
  perform recalcular_comanda(i.comanda_id);
end $$;

create or replace function remover_item(item int) returns void
language plpgsql security definer set search_path = public as $$
declare i comanda_itens;
begin
  select * into i from comanda_itens where id = item;
  perform exigir(le_operacao(), 'Sem permissão.');
  perform exigir((select status from comandas where id = i.comanda_id) = 'aberta', 'A comanda não está aberta.');
  delete from comanda_itens where id = item;
  perform recalcular_comanda(i.comanda_id);
end $$;

-- Abre a comanda (do agendamento ou avulsa), já com os serviços agendados
create or replace function abrir_comanda(cliente uuid default null, agendamento uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare a agendamentos; novo uuid; x record;
begin
  perform exigir(le_operacao() or exists (select 1 from agendamentos where id = agendamento and barbeiro_id = eu()), 'Sem permissão.');
  perform garantir_caixa();
  if agendamento is not null then
    select * into a from agendamentos where id = agendamento;
    perform exigir(a.id is not null, 'Agendamento não encontrado.');
    select id into novo from comandas where agendamento_id = a.id and status in ('aberta','pendente','fechada');
    if novo is not null then return novo; end if;
    insert into comandas (cliente_id, agendamento_id, aberta_por) values (a.cliente_id, a.id, eu()) returning id into novo;
    for x in select servico_id from agendamento_servicos where agendamento_id = a.id order by ordem loop
      perform adicionar_item(novo, jsonb_build_object('tipo', 'servico', 'servico_id', x.servico_id, 'barbeiro_id', a.barbeiro_id));
    end loop;
  else
    insert into comandas (cliente_id, aberta_por) values (cliente, eu()) returning id into novo;
  end if;
  return novo;
end $$;

-- D-18: o barbeiro registra no app o que fez e o que o cliente quer levar; a comanda chega pronta ao balcão
create or replace function registrar_pedido_barbeiro(agendamento uuid, servicos_extra jsonb default '[]', produtos jsonb default '[]', obs text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare a agendamentos; c uuid; x text;
begin
  select * into a from agendamentos where id = agendamento;
  perform exigir(a.barbeiro_id = eu() or le_operacao(), 'Só quem atendeu registra o pedido.');
  c := abrir_comanda(null, a.id);
  for x in select * from jsonb_array_elements_text(coalesce(servicos_extra, '[]')) loop
    perform adicionar_item(c, jsonb_build_object('tipo', 'servico', 'servico_id', x, 'barbeiro_id', a.barbeiro_id));
  end loop;
  for x in select * from jsonb_array_elements_text(coalesce(produtos, '[]')) loop
    perform adicionar_item(c, jsonb_build_object('tipo', 'produto', 'produto_id', x, 'barbeiro_id', a.barbeiro_id));
  end loop;
  update comandas set pedido_barbeiro = nullif(trim(obs), '') where id = c;
  if a.status <> 'concluido' then perform terminar_atendimento(a.id); end if;
  return c;
end $$;

create or replace function registrar_pagamento(comanda uuid, meio text, valor numeric) returns void
language plpgsql security definer set search_path = public as $$
declare c comandas;
begin
  perform exigir(sou_balcao(), 'Só o balcão recebe pagamentos.');
  select * into c from comandas where id = comanda;
  perform exigir(c.status in ('aberta','pendente'), 'A comanda não está aberta.');
  perform exigir(valor > 0, 'Informe o valor.');
  perform exigir(exists (select 1 from listas where tipo = 'meio_pagamento' and listas.valor = meio and ativo), 'Meio de pagamento inválido.');
  insert into pagamentos (comanda_id, meio, valor, recebido_por) values (c.id, meio, round(valor, 2), eu());
  perform recalcular_comanda(c.id);
end $$;

create or replace function remover_pagamento(pagamento int) returns void
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  perform exigir(sou_balcao(), 'Sem permissão.');
  select comanda_id into cid from pagamentos where id = pagamento;
  perform exigir((select status from comandas where id = cid) in ('aberta','pendente'), 'A comanda já foi fechada.');
  delete from pagamentos where id = pagamento;
  perform recalcular_comanda(cid);
end $$;

-- Fechar: só a atendente ou a gerência (D-18). Exige pago = total.
create or replace function fechar_comanda(comanda uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c comandas; p record; i record; a agendamentos;
begin
  perform exigir(sou_balcao(), 'Cobrar e fechar é com o balcão (D-18).');
  perform recalcular_comanda(comanda);
  select * into c from comandas where id = comanda for update;
  perform exigir(c.status in ('aberta','pendente'), 'A comanda não está aberta.');
  perform exigir(exists (select 1 from comanda_itens where comanda_id = c.id), 'A comanda está vazia.');
  perform exigir(c.pago = c.total, format('Falta receber R$ %s (total %s, recebido %s).', to_char(c.total - c.pago, 'FM999990D00'), c.total, c.pago));
  perform garantir_caixa(case when c.status = 'pendente' then hoje() else c.caixa_data end);
  update comandas set status = 'fechada', fechada_por = eu(), fechada_em = now(), caixa_data = case when status = 'pendente' then hoje() else caixa_data end where id = c.id;
  for p in select * from pagamentos where comanda_id = c.id and not estornado loop
    perform lancar('entrada', p.valor, 'Atendimentos e produtos', 'Comanda ' || c.numero, p.meio, 'comandas', c.id::text);
  end loop;
  for i in select * from comanda_itens where comanda_id = c.id and produto_id is not null loop
    update produtos set estoque = estoque - i.quantidade where id = i.produto_id;
    insert into movimentos_estoque (produto_id, quantidade, motivo, comanda_id, por) values (i.produto_id, -i.quantidade, 'venda', c.id, eu());
  end loop;
  if c.agendamento_id is not null then
    select * into a from agendamentos where id = c.agendamento_id;
    if a.status in ('marcado','confirmado','em_atendimento') then perform terminar_atendimento(a.id); end if;
  elsif c.cliente_id is not null and exists (select 1 from comanda_itens where comanda_id = c.id and tipo = 'servico') then
    update clientes set ultima_visita = hoje(), visitas = visitas + 1 where id = c.cliente_id;
  end if;
  if c.cliente_id is not null then
    update clientes set situacao = case when (select a2.id from assinatura_vigente(c.cliente_id) a2) is not null then 'saudavel' when situacao in ('lead','inativo','atencao','risco') then 'saudavel' else situacao end where id = c.cliente_id;
    perform registrar_evento(case when exists (select 1 from comanda_itens where comanda_id = c.id and tipo = 'servico') then 'pagamento.balcao' else 'compra' end,
      c.cliente_id, 'comandas', c.id::text, jsonb_build_object('total', c.total, 'itens', (select jsonb_agg(descricao) from comanda_itens where comanda_id = c.id)), false);
    if exists (select 1 from comanda_itens where comanda_id = c.id and produto_id is not null) then
      perform registrar_evento('compra', c.cliente_id, 'comandas', c.id::text,
        jsonb_build_object('produtos', (select jsonb_agg(descricao) from comanda_itens where comanda_id = c.id and produto_id is not null)), true, 'compra:' || c.id);
    end if;
    if c.total > 0 and not exists (select 1 from eventos where cliente_id = c.cliente_id and tipo = 'conversao') then
      perform registrar_evento('conversao', c.cliente_id, 'comandas', c.id::text, jsonb_build_object('tipo', 'avulso', 'valor', c.total));
    end if;
  end if;
end $$;

-- Cliente vai pagar depois: a comanda fica pendente (vira conta a receber)
create or replace function deixar_pendente(comanda uuid, motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare c comandas;
begin
  perform exigir(sou_gerencia(), 'Só a gerência deixa uma comanda pendente.');
  perform exigir(coalesce(trim(motivo), '') <> '', 'Informe o motivo.');
  update comandas set status = 'pendente', pendente_motivo = motivo where id = comanda and status = 'aberta' returning * into c;
  perform exigir(c.id is not null, 'A comanda não está aberta.');
  insert into contas (tipo, descricao, categoria, valor, vencimento, observacao, criado_por)
  values ('receber', 'Comanda ' || c.numero || coalesce(' · ' || (select nome from clientes where id = c.cliente_id), ''), 'Atendimentos e produtos', c.total - c.pago, hoje() + 7, motivo, eu());
end $$;

create or replace function estornar_comanda(comanda uuid, motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare c comandas; i record;
begin
  perform exigir(sou_gerencia(), 'Estorno só pela gerência.');
  perform exigir(coalesce(trim(motivo), '') <> '', 'Informe o motivo do estorno.');
  select * into c from comandas where id = comanda;
  perform exigir(c.status = 'fechada', 'Só uma comanda fechada pode ser estornada.');
  update comandas set status = 'estornada', estornada_por = eu(), estornada_em = now(), estorno_motivo = motivo where id = c.id;
  update pagamentos set estornado = true where comanda_id = c.id;
  update lancamentos set estornado = true where origem_tabela = 'comandas' and origem_id = c.id::text;
  perform lancar('saida', c.total, 'Estornos', 'Estorno da comanda ' || c.numero || ': ' || motivo, null, 'comandas', c.id::text);
  for i in select * from comanda_itens where comanda_id = c.id and produto_id is not null loop
    update produtos set estoque = estoque + i.quantidade where id = i.produto_id;
    insert into movimentos_estoque (produto_id, quantidade, motivo, comanda_id, por, obs) values (i.produto_id, i.quantidade, 'estorno', c.id, eu(), motivo);
  end loop;
  perform registrar_evento('comanda.estornada', c.cliente_id, 'comandas', c.id::text, jsonb_build_object('motivo', motivo, 'total', c.total));
end $$;

-- Fechamento do caixa: esperado por meio x contado; diferença exige justificativa (processo 04)
create or replace function previa_caixa(d date default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'data', coalesce(d, hoje()),
    'esperado', coalesce((select jsonb_object_agg(meio, total) from (select p.meio, sum(p.valor) total from pagamentos p join comandas c on c.id = p.comanda_id
        where c.caixa_data = coalesce(d, hoje()) and c.status = 'fechada' and not p.estornado group by p.meio) x), '{}'),
    'troco', (select troco_inicial from caixas_dia where data = coalesce(d, hoje())),
    'abertas', (select count(*) from comandas where caixa_data = coalesce(d, hoje()) and status = 'aberta'),
    'comandas', (select count(*) from comandas where caixa_data = coalesce(d, hoje()) and status = 'fechada'),
    'total', (select coalesce(sum(total), 0) from comandas where caixa_data = coalesce(d, hoje()) and status = 'fechada')) $$;

create or replace function fechar_caixa(d date, contado jsonb, justificativa text default null) returns void
language plpgsql security definer set search_path = public as $$
declare pv jsonb := previa_caixa(d); dif numeric := 0; k text; esp numeric; cont numeric;
begin
  perform exigir(sou_balcao(), 'Sem permissão.');
  perform exigir((pv->>'abertas')::int = 0, 'Ainda há comandas abertas neste dia. Feche ou deixe pendentes antes.');
  for k in select distinct x from (select jsonb_object_keys(pv->'esperado') x union select jsonb_object_keys(coalesce(contado, '{}'))) s loop
    esp := coalesce((pv->'esperado'->>k)::numeric, 0) + case when k = 'Dinheiro' then coalesce((pv->>'troco')::numeric, 0) else 0 end;
    cont := coalesce((contado->>k)::numeric, 0);
    dif := dif + (cont - esp);
  end loop;
  perform exigir(dif = 0 or coalesce(trim(justificativa), '') <> '', format('Diferença de R$ %s. Escreva a justificativa.', to_char(dif, 'FM999990D00')));
  insert into caixas_dia (data, aberto_por) values (d, eu()) on conflict (data) do nothing;
  update caixas_dia set status = 'fechado', esperado = pv->'esperado', contado = fechar_caixa.contado, diferenca = dif, justificativa = fechar_caixa.justificativa,
    fechado_por = eu(), fechado_em = now() where data = d and status = 'aberto';
  if dif <> 0 then
    insert into divergencias (tipo, descricao, valor, referencia, ref_tabela, ref_id) values ('caixa', 'Diferença no fechamento: ' || coalesce(justificativa, ''), dif, d, 'caixas_dia', d::text);
  end if;
  perform registrar_evento('caixa.fechado', null, 'caixas_dia', d::text, jsonb_build_object('diferenca', dif));
end $$;

create or replace function conferir_caixa(d date) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_gerencia(), 'Conferência do caixa é da gerência.');
  update caixas_dia set status = 'conferido', conferido_por = eu(), conferido_em = now() where data = d and status = 'fechado';
end $$;

create or replace function reabrir_caixa(d date, motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_gerencia() and coalesce(trim(motivo), '') <> '', 'Só a gerência reabre, com motivo.');
  update caixas_dia set status = 'aberto', justificativa = coalesce(justificativa || ' · ', '') || 'Reaberto: ' || motivo where data = d;
  perform registrar_evento('caixa.reaberto', null, 'caixas_dia', d::text, jsonb_build_object('motivo', motivo));
end $$;

-- Estoque: compra, ajuste, perda e contagem física (H-108)
create or replace function movimentar_estoque(produto uuid, quantidade int, motivo text, obs text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_gerencia(), 'Estoque é com a gerência.');
  perform exigir(motivo in ('compra','ajuste','perda','contagem'), 'Motivo inválido.');
  if motivo = 'contagem' then
    insert into movimentos_estoque (produto_id, quantidade, motivo, obs, por) select id, movimentar_estoque.quantidade - estoque, 'contagem', obs, eu() from produtos where id = produto;
    update produtos set estoque = movimentar_estoque.quantidade where id = produto;
  else
    insert into movimentos_estoque (produto_id, quantidade, motivo, obs, por) values (produto, case when motivo = 'perda' then -abs(quantidade) else quantidade end, motivo, obs, eu());
    update produtos set estoque = estoque + case when motivo = 'perda' then -abs(movimentar_estoque.quantidade) else movimentar_estoque.quantidade end where id = produto;
  end if;
end $$;

/* ---------------- RLS ---------------- */
do $$
declare t text;
begin
  foreach t in array array['caixas_dia','comandas','pagamentos','movimentos_estoque'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists ler on %I', t);
    execute format('create policy ler on %I for select to authenticated using ((select le_operacao()) or (select sou_dev()))', t);
  end loop;
  alter table comanda_itens enable row level security;
  drop policy if exists ler on comanda_itens;
  -- o barbeiro vê os itens que ele fez (base da cota-parte), sem o resto da comanda
  create policy ler on comanda_itens for select to authenticated using ((select le_operacao()) or (select sou_dev()) or barbeiro_id = (select eu()));
end $$;

do $$
declare f text;
begin
  foreach f in array array['preco_item(uuid,uuid,uuid,date)','abrir_caixa(numeric)','adicionar_item(uuid,jsonb)','descontar_item(integer,numeric,text)','remover_item(integer)',
    'abrir_comanda(uuid,uuid)','registrar_pedido_barbeiro(uuid,jsonb,jsonb,text)','registrar_pagamento(uuid,text,numeric)','remover_pagamento(integer)','fechar_comanda(uuid)',
    'deixar_pendente(uuid,text)','estornar_comanda(uuid,text)','previa_caixa(date)','fechar_caixa(date,jsonb,text)','conferir_caixa(date)','reabrir_caixa(date,text)',
    'movimentar_estoque(uuid,integer,text,text)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
  revoke execute on function garantir_caixa(date), recalcular_comanda(uuid) from public, anon, authenticated;
end $$;
