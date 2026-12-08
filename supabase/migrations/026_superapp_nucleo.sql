-- Hype SuperApp · 026 · núcleo: acesso, configuração, clientes, linha do tempo e catálogo
-- Desenho: docs/superapp/03-dominio-e-dados.md, 05-permissoes.md, ADR-008 (escrita por funções) e ADR-009 (tabela única de eventos).
-- Tudo em português; valores em numeric(12,2); datas em timestamptz; fuso America/Recife.

/* =========================================================
   1. Acesso
   Os valores de pessoas.papel continuam os do POP (socio = dono, dev = consultor), para não mexer
   no que está no ar (D-19 adiada: ver docs/superapp/pendencias-desenvolvimento.md).
   ========================================================= */
create or replace function sou_dono() returns boolean language sql stable security definer set search_path = public as
$$ select sou_socio() $$;
create or replace function sou_consultor() returns boolean language sql stable security definer set search_path = public as
$$ select sou_dev() $$;
create or replace function meu_papel() returns text language sql stable security definer set search_path = public as
$$ select papel from pessoas where id = eu() $$;
-- Balcão: gerente, atendentes, dono e quem substitui a gerente hoje
create or replace function sou_balcao() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from pessoas where id = eu() and papel in ('socio','gerente','atendente')) or coalesce(substitui_gerente(eu(), hoje()), false) $$;
create or replace function sou_gerencia() returns boolean language sql stable security definer set search_path = public as
$$ select sou_gestor() $$;
create or replace function sou_barbeiro() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from pessoas where id = eu() and papel = 'barbeiro') $$;
-- Lê dados de clientes, caixa e vendas: balcão, quem vê tudo (sócio) e o consultor
create or replace function le_operacao() returns boolean language sql stable security definer set search_path = public as
$$ select sou_balcao() or ve_tudo() $$;
-- Ator da ação: pessoa logada, ou sistema (n8n, cron, Edge Function com a chave de serviço)
create or replace function ator_tipo() returns text language sql stable as
$$ select case when eu() is not null then 'pessoa' when coalesce(auth.jwt()->>'role', current_user) in ('service_role','postgres') then 'sistema' else 'anonimo' end $$;
revoke execute on function sou_dono(), sou_consultor(), meu_papel(), sou_balcao(), sou_gerencia(), sou_barbeiro(), le_operacao(), ator_tipo() from public, anon;
grant execute on function sou_dono(), sou_consultor(), meu_papel(), sou_balcao(), sou_gerencia(), sou_barbeiro(), le_operacao(), ator_tipo() to authenticated, service_role;

-- Dados de quem atende (agenda e SPA) e do parceiro
alter table pessoas add column if not exists atende_agenda boolean not null default false;
alter table pessoas add column if not exists atende_spa boolean not null default false;
alter table pessoas add column if not exists prioridade_spa smallint not null default 9;
alter table pessoas add column if not exists faz_massagem boolean not null default false;
alter table pessoas add column if not exists cnpj_mei text;
alter table pessoas add column if not exists contrato_inicio date;
alter table pessoas add column if not exists contrato_fim date;
alter table pessoas add column if not exists saida_em date;
alter table pessoas add column if not exists recebe_pro_labore boolean not null default false;  -- D-62: o sócio
update pessoas set atende_agenda = true where papel = 'barbeiro' and not atende_agenda;
update pessoas set recebe_pro_labore = true where socio and papel = 'barbeiro';
update pessoas set atende_spa = true where papel = 'atendente' and not atende_spa;   -- D-54: atendentes fazem Head Spa

create or replace function exigir(cond boolean, msg text) returns void language plpgsql immutable as
$$ begin if not coalesce(cond, false) then raise exception '%', msg using errcode = 'P0001'; end if; end $$;

/* =========================================================
   2. Configuração: parâmetros, listas, registro de alterações, campos da ficha, fluxos
   ========================================================= */
create table if not exists parametros (
  chave text primary key,
  valor jsonb not null,
  tipo text not null default 'numero' check (tipo in ('numero','inteiro','texto','booleano','lista','hora')),
  modulo text not null,
  descricao text not null,
  minimo numeric, maximo numeric,
  atualizado_em timestamptz not null default now(),
  atualizado_por text references pessoas(id)
);
create table if not exists listas (
  id serial primary key,
  tipo text not null,
  valor text not null,
  ordem int not null default 0,
  ativo boolean not null default true,
  unique (tipo, valor)
);
create table if not exists alteracoes_config (
  id bigserial primary key,
  tabela text not null, chave text,
  antes jsonb, depois jsonb,
  por text references pessoas(id),
  em timestamptz not null default now()
);
create table if not exists campos_cliente (
  id serial primary key,
  chave text unique not null,
  nome text not null,
  tipo text not null default 'texto' check (tipo in ('texto','numero','data','sim_nao','lista')),
  opcoes text[],
  no_brief boolean not null default false,
  ordem int not null default 0,
  ativo boolean not null default true
);
create table if not exists fluxos (
  codigo text primary key,
  nome text not null,
  grupo text not null,
  ligado boolean not null default false,
  descricao text
);

create or replace function param(k text) returns jsonb language sql stable security definer set search_path = public as
$$ select valor from parametros where chave = k $$;
create or replace function param_num(k text, padrao numeric default null) returns numeric language sql stable security definer set search_path = public as
$$ select coalesce((select (valor #>> '{}')::numeric from parametros where chave = k), padrao) $$;
create or replace function param_txt(k text, padrao text default null) returns text language sql stable security definer set search_path = public as
$$ select coalesce((select valor #>> '{}' from parametros where chave = k), padrao) $$;
create or replace function param_bool(k text, padrao boolean default false) returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select (valor #>> '{}')::boolean from parametros where chave = k), padrao) $$;

insert into parametros (chave, valor, tipo, modulo, descricao, minimo, maximo) values
 ('antecedencia_maxima_dias', '7', 'inteiro', 'agenda', 'Com quantos dias de antecedência o cliente pode agendar', 1, 90),
 ('intervalo_agenda_min', '15', 'inteiro', 'agenda', 'Intervalo entre horários da agenda, em minutos (D-43)', 5, 60),
 ('prazo_alteracao_horas', '1', 'inteiro', 'agenda', 'Até quantas horas antes o cliente pode remarcar ou cancelar sem penalidade', 0, 48),
 ('bloqueio_cancelamento_tardio_dias', '2', 'inteiro', 'agenda', 'Dias sem poder agendar para quem cancela em cima da hora (D-59; 0 desliga)', 0, 30),
 ('tolerancia_atraso_min', '15', 'inteiro', 'agenda', 'Minutos de tolerância antes de poder marcar falta (D-29)', 0, 60),
 ('espera_alerta_min', '15', 'inteiro', 'agenda', 'Espera estimada que gera alerta e pede confirmação (D-43)', 0, 60),
 ('spa_simultaneos', '3', 'inteiro', 'agenda', 'Procedimentos do SPA ao mesmo tempo (D-52)', 1, 10),
 ('folga_alerta_min', '10', 'inteiro', 'agenda', 'Folga mínima entre atendimentos antes de alertar', 0, 60),
 ('desconto_extras_assinante_pct', '10', 'numero', 'assinatura', 'Desconto do assinante em serviços extras e produtos (D-60)', 0, 100),
 ('desconto_essential_fora_pct', '50', 'numero', 'assinatura', 'Desconto do Essential no serviço do plano fora dos dias (quinta a sábado)', 0, 100),
 ('regua_intervalo_dias', '3', 'inteiro', 'assinatura', 'Dias entre as tentativas de cobrança (H-16)', 1, 15),
 ('regua_tentativas_suspensao', '3', 'inteiro', 'assinatura', 'Falhas seguidas que suspendem o plano', 1, 10),
 ('suspensa_para_cancelada_dias', '30', 'inteiro', 'assinatura', 'Dias de suspensão sem pagamento até cancelar (D-27)', 1, 120),
 ('pote_pct', '35', 'numero', 'comissao', 'Percentual do faturamento das assinaturas que forma o pote (D-45)', 0, 100),
 ('comissao_servico_pct', '35', 'numero', 'comissao', 'Comissão dos serviços avulsos (D-49)', 0, 100),
 ('comissao_produto_pct', '15', 'numero', 'comissao', 'Comissão dos produtos (D-49)', 0, 100),
 ('comissao_headspa_pct', '25', 'numero', 'comissao', 'Comissão do Head Spa para quem faz (D-55)', 0, 100),
 ('comissao_massagem_pct', '35', 'numero', 'comissao', 'Comissão das massagens (D-55)', 0, 100),
 ('pagamento_dia_1', '16', 'inteiro', 'comissao', 'Dia do 1º pagamento do mês (avulsos da 1ª quinzena). P-64 em aberto', 1, 31),
 ('pagamento_dia_2', '1', 'inteiro', 'comissao', 'Dia do 2º pagamento (pote do mês e avulsos da 2ª quinzena), no mês seguinte. P-64 em aberto', 1, 31),
 ('risco_assinante_dias', '15', 'inteiro', 'cs', 'Assinante sem vir há este número de dias entra em risco', 1, 120),
 ('risco_avulso_dias', '30', 'inteiro', 'cs', 'Avulso sem vir há este número de dias entra em atenção', 1, 180),
 ('inativo_avulso_dias', '90', 'inteiro', 'cs', 'Avulso sem vir há este número de dias fica inativo', 1, 365),
 ('uso_plano_limite_pct', '100', 'numero', 'cs', 'Uso do plano acima do qual o assinante dá prejuízo (D-44)', 1, 500),
 ('horas_apos_atendimento', '2', 'inteiro', 'cs', 'Horas depois de fechar a comanda para pedir a nota de 0 a 10', 0, 48),
 ('dias_acompanhamento', '7', 'inteiro', 'cs', 'Dias para reabrir uma tarefa de acompanhamento', 1, 60),
 ('spa_retorno_dias', '30', 'inteiro', 'cs', 'Dias sem voltar ao SPA para sugerir de novo (H-93)', 1, 180),
 ('spa_sugestao_pausa_dias', '30', 'inteiro', 'cs', 'Pausa depois de o cliente recusar o SPA (H-95)', 1, 180),
 ('prazo_resposta_humana', '120', 'inteiro', 'conversas', 'Minutos para a equipe responder quando a IA passa a conversa', 5, 1440),
 ('tentativas_sem_progresso', '3', 'inteiro', 'conversas', 'Trocas sem avanço antes de a IA passar para humano', 1, 10),
 ('prazo_liberacao_min', '15', 'inteiro', 'agenda', 'Minutos antes do horário para liberar a vaga de quem não confirmou (H-72)', 0, 240),
 ('balcao_minimo_pessoas', '1', 'inteiro', 'agenda', 'Pessoas mínimas no balcão (H-98)', 0, 5),
 ('limite_envios_semana', '2', 'inteiro', 'conversas', 'Mensagens de marketing por cliente por semana', 0, 14),
 ('janela_envio_inicio', '"09:00"', 'hora', 'conversas', 'Início da janela de envio de mensagens automáticas', null, null),
 ('janela_envio_fim', '"20:00"', 'hora', 'conversas', 'Fim da janela de envio', null, null),
 ('custo_cobranca_pct', '6.48', 'numero', 'financeiro', 'Taxa do gateway por cobrança, em % (D-57: 3,99 + 2,49)', 0, 20),
 ('custo_cobranca_fixo', '2.69', 'numero', 'financeiro', 'Tarifa fixa por cobrança, em R$ (D-57)', 0, 20)
on conflict (chave) do nothing;

insert into listas (tipo, valor, ordem) values
 ('meio_pagamento','Cartão de crédito',1), ('meio_pagamento','Cartão de débito',2), ('meio_pagamento','Pix',3), ('meio_pagamento','Dinheiro',4),
 ('motivo_cancelamento','Preço',1), ('motivo_cancelamento','Mudou de cidade ou bairro',2), ('motivo_cancelamento','Não usa o suficiente',3),
 ('motivo_cancelamento','Insatisfeito com o atendimento',4), ('motivo_cancelamento','Problema financeiro',5), ('motivo_cancelamento','Troca de barbeiro ou de barbearia',6), ('motivo_cancelamento','Outro',9),
 ('motivo_perda','Achou caro',1), ('motivo_perda','Sem horário',2), ('motivo_perda','Não respondeu',3), ('motivo_perda','Foi para outra barbearia',4), ('motivo_perda','Outro',9),
 ('motivo_passagem','Pedido do cliente',1), ('motivo_passagem','Reclamação',2), ('motivo_passagem','Assunto fora da lista da IA',3), ('motivo_passagem','Sem progresso',4), ('motivo_passagem','Pagamento',5),
 ('canal_origem','Balcão',1), ('canal_origem','WhatsApp',2), ('canal_origem','Instagram',3), ('canal_origem','Landing page',4), ('canal_origem','Indicação',5), ('canal_origem','Parceria',6), ('canal_origem','Google',7), ('canal_origem','Importado do Cashbarber',8),
 ('categoria_despesa','Aluguel',1), ('categoria_despesa','Produtos para revenda',2), ('categoria_despesa','Material de uso',3), ('categoria_despesa','Comissões e cota-parte',4),
 ('categoria_despesa','Salários e encargos',5), ('categoria_despesa','Pró-labore',6), ('categoria_despesa','Taxas de cartão e gateway',7), ('categoria_despesa','Marketing',8),
 ('categoria_despesa','Energia, água e internet',9), ('categoria_despesa','Manutenção',10), ('categoria_despesa','Impostos',11), ('categoria_despesa','Outras',99),
 ('motivo_ajuste','Correção de lançamento',1), ('motivo_ajuste','Cortesia',2), ('motivo_ajuste','Erro de cobrança',3), ('motivo_ajuste','Outro',9),
 ('motivo_estorno','Cobrado em duplicidade',1), ('motivo_estorno','Serviço não realizado',2), ('motivo_estorno','Cliente insatisfeito',3), ('motivo_estorno','Outro',9)
on conflict (tipo, valor) do nothing;

insert into fluxos (codigo, nome, grupo, descricao) values
 ('C4','Confirmação de horário','Clientes','Confirma o agendamento e lembra na véspera'),
 ('C11','Boas-vindas do assinante','Clientes','Mensagem quando a assinatura é ativada'),
 ('F1','Comprovante de pagamento','Financeiro','Envia o comprovante quando a cobrança é aprovada'),
 ('F2','Cobrança recusada','Financeiro','Avisa o cliente e manda o link para atualizar o cartão'),
 ('S1','Pedido de nota','CS','Pede a nota de 0 a 10 depois do atendimento'),
 ('S5','Cliente em risco','CS','Cria tarefa para a gerente quando o cliente entra em risco'),
 ('S8','Reativação','CS','Chama de volta quem está inativo'),
 ('M1','Conversões para Meta e Google','Marketing','Envia as conversões aos anúncios')
on conflict (codigo) do nothing;

/* Salvar configuração: uma função para todas as tabelas de catálogo e configuração.
   Grava só colunas que existem, registra antes e depois em alteracoes_config. */
create or replace function config_salvar(tabela text, dados jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  permitidas text[] := array['servicos','servico_duracoes','planos','plano_servicos','produtos','descontos','ofertas','parcerias','salas',
    'listas','parametros','campos_cliente','fluxos','modelos_mensagem','metas','funis','funil_etapas','campanhas','regras_pote','categorias_financeiras','modelos_tarefa'];
  gerencia text[] := array['listas','salas','metas','funil_etapas','campanhas'];
  pk text; idv text; cols text; sets text; antes jsonb; depois jsonb; novo text;
begin
  perform exigir(tabela = any(permitidas), 'Tabela não pode ser editada por aqui.');
  perform exigir(sou_dono() or (tabela = any(gerencia) and sou_gerencia()), 'Só o dono altera esta configuração.');
  select a.attname into pk from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey)
   where i.indrelid = ('public.' || tabela)::regclass and i.indisprimary limit 1;
  idv := dados ->> pk;
  select string_agg(quote_ident(c.column_name), ','), string_agg(format('%1$I = r.%1$I', c.column_name), ',')
    into cols, sets
    from information_schema.columns c where c.table_schema = 'public' and c.table_name = tabela and dados ? c.column_name
     and c.column_name <> pk and c.column_name not in ('criado_em','atualizado_em','atualizado_por');
  if idv is not null then
    execute format('select to_jsonb(t) from %I t where %I::text = $1', tabela, pk) into antes using idv;
  end if;
  if antes is not null then
    if sets is not null then
      execute format('update %I t set %s from jsonb_populate_record(null::%I, $1) r where t.%I::text = $2', tabela, sets, tabela, pk) using dados, idv;
    end if;
    novo := idv;
  else
    if idv is not null then cols := coalesce(cols || ',', '') || quote_ident(pk); end if;
    execute format('insert into %I (%s) select %s from jsonb_populate_record(null::%I, $1) r returning %I::text', tabela, cols,
      (select string_agg('r.' || x, ',') from unnest(string_to_array(cols, ',')) x), tabela, pk) into novo using dados;
  end if;
  if tabela = 'parametros' then update parametros set atualizado_em = now(), atualizado_por = eu() where chave = novo; end if;
  execute format('select to_jsonb(t) from %I t where %I::text = $1', tabela, pk) into depois using novo;
  insert into alteracoes_config (tabela, chave, antes, depois, por) values (tabela, novo, antes, depois, eu());
  return novo;
end $$;
revoke execute on function config_salvar(text, jsonb) from public, anon;
grant execute on function config_salvar(text, jsonb) to authenticated;

/* =========================================================
   3. Clientes e linha do tempo
   ========================================================= */
create or replace function normalizar_telefone(t text) returns text language plpgsql immutable as $$
declare d text := regexp_replace(coalesce(t, ''), '\D', '', 'g');
begin
  if d = '' then return null; end if;
  if left(d, 2) = '00' then d := substr(d, 3); end if;
  if length(d) in (10, 11) then d := '55' || d; end if;
  -- celular sem o 9 (8 dígitos depois do DDD): acrescenta o 9
  if length(d) = 12 and left(d, 2) = '55' and substr(d, 5, 1) in ('6','7','8','9') then d := left(d, 4) || '9' || substr(d, 5); end if;
  return '+' || d;
end $$;

create table if not exists parcerias (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo text,
  contato text,
  beneficio text,
  desconto_pct numeric(5,2),
  so_infinity boolean not null default false,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table if not exists clientes (
  id uuid primary key default gen_random_uuid(),
  telefone text unique,
  nome text not null,
  email text,
  cpf text,
  nascimento date,
  profissao text,
  instagram text,
  barbeiro_preferido_id text references pessoas(id),
  situacao text not null default 'lead' check (situacao in ('lead','saudavel','atencao','risco','inativo','cancelado')),
  healthscore smallint,
  origem_canal text,
  origem_campanha_id uuid,
  origem_criativo text,
  parceria_id uuid references parcerias(id),
  indicador_id uuid references clientes(id),
  origem_detalhe jsonb not null default '{}',
  preferencias jsonb not null default '{}',
  saude text,                                  -- D-33: dado sensível, só com consentimento próprio
  lembrete_agendar text,                       -- H-111
  bloqueado_ate date,                          -- D-59
  bloqueio_motivo text,
  menor boolean not null default false,        -- D-34
  responsavel_nome text,
  importado_de text,
  id_externo text,
  ultima_visita date,
  visitas int not null default 0,
  anonimizado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  criado_por text references pessoas(id)
);
create index if not exists clientes_nome on clientes (lower(nome));
create index if not exists clientes_situacao on clientes (situacao);

create table if not exists consentimentos (
  id bigserial primary key,
  cliente_id uuid not null references clientes(id) on delete cascade,
  tipo text not null check (tipo in ('marketing','saude','imagem')),
  aceito boolean not null,
  canal text not null default 'balcao',
  texto_versao int not null default 1,
  em timestamptz not null default now(),
  por text references pessoas(id)
);
create index if not exists consentimentos_cliente on consentimentos (cliente_id, tipo, em desc);

-- ADR-009: uma tabela para a linha do tempo do cliente e para a fila do n8n
create table if not exists eventos (
  id bigserial primary key,
  cliente_id uuid references clientes(id) on delete set null,
  tipo text not null,
  ocorrido_em timestamptz not null default now(),
  registrado_em timestamptz not null default now(),
  ator_tipo text not null default 'sistema' check (ator_tipo in ('cliente','pessoa','ia','sistema','integracao','anonimo')),
  ator_id text,
  ref_tabela text,
  ref_id text,
  dados jsonb not null default '{}',
  visivel_barbeiro boolean not null default false,
  chave text unique,
  enviado_n8n_em timestamptz
);
create index if not exists eventos_cliente on eventos (cliente_id, ocorrido_em desc);
create index if not exists eventos_tipo on eventos (tipo, ocorrido_em desc);
create index if not exists eventos_fila on eventos (id) where enviado_n8n_em is null;

-- Grava o evento junto com a mudança de estado (mesma transação). Uso interno das funções.
create or replace function registrar_evento(p_tipo text, p_cliente uuid, p_ref_tabela text default null, p_ref_id text default null,
  p_dados jsonb default '{}', p_visivel boolean default false, p_chave text default null, p_ocorrido timestamptz default null, p_ator_tipo text default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare novo bigint;
begin
  insert into eventos (cliente_id, tipo, ocorrido_em, ator_tipo, ator_id, ref_tabela, ref_id, dados, visivel_barbeiro, chave)
  values (p_cliente, p_tipo, coalesce(p_ocorrido, now()), coalesce(p_ator_tipo, ator_tipo()), eu(), p_ref_tabela, p_ref_id, coalesce(p_dados, '{}'), p_visivel, p_chave)
  on conflict (chave) do nothing returning id into novo;
  return novo;
end $$;
revoke execute on function registrar_evento(text, uuid, text, text, jsonb, boolean, text, timestamptz, text) from public, anon, authenticated;
grant execute on function registrar_evento(text, uuid, text, text, jsonb, boolean, text, timestamptz, text) to service_role;

-- Cadastro e edição do cliente pelo balcão
create or replace function salvar_cliente(dados jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(dados->>'id', '')::uuid; tel text := normalizar_telefone(dados->>'telefone'); outro uuid; antes clientes;
begin
  perform exigir(le_operacao(), 'Sem permissão para cadastrar clientes.');
  perform exigir(coalesce(trim(dados->>'nome'), '') <> '', 'Informe o nome do cliente.');
  if tel is not null then select id into outro from clientes where telefone = tel and id is distinct from v_id; end if;
  perform exigir(outro is null, 'Já existe um cliente com este telefone. Abra a ficha dele ou una os cadastros.');
  if v_id is null then
    insert into clientes (telefone, nome, email, cpf, nascimento, profissao, instagram, barbeiro_preferido_id, origem_canal, origem_campanha_id, origem_criativo,
      parceria_id, indicador_id, origem_detalhe, preferencias, lembrete_agendar, menor, responsavel_nome, situacao, criado_por)
    values (tel, trim(dados->>'nome'), nullif(dados->>'email', ''), nullif(dados->>'cpf', ''), nullif(dados->>'nascimento', '')::date, nullif(dados->>'profissao', ''),
      nullif(dados->>'instagram', ''), nullif(dados->>'barbeiro_preferido_id', ''), coalesce(nullif(dados->>'origem_canal', ''), 'Balcão'),
      nullif(dados->>'origem_campanha_id', '')::uuid, nullif(dados->>'origem_criativo', ''), nullif(dados->>'parceria_id', '')::uuid,
      nullif(dados->>'indicador_id', '')::uuid, coalesce(dados->'origem_detalhe', '{}'), coalesce(dados->'preferencias', '{}'),
      nullif(dados->>'lembrete_agendar', ''), coalesce((dados->>'menor')::boolean, false), nullif(dados->>'responsavel_nome', ''),
      coalesce(nullif(dados->>'situacao', ''), 'lead'), eu())
    returning id into v_id;
    perform registrar_evento('cliente.criado', v_id, 'clientes', v_id::text, jsonb_build_object('origem', coalesce(nullif(dados->>'origem_canal', ''), 'Balcão')));
    if nullif(dados->>'indicador_id', '') is not null then
      perform registrar_evento('indicacao.feita', (dados->>'indicador_id')::uuid, 'clientes', v_id::text, jsonb_build_object('indicado', trim(dados->>'nome')));
    end if;
  else
    select * into antes from clientes where id = v_id;
    perform exigir(antes.id is not null, 'Cliente não encontrado.');
    update clientes set telefone = coalesce(tel, telefone), nome = coalesce(nullif(trim(dados->>'nome'), ''), nome),
      email = case when dados ? 'email' then nullif(dados->>'email', '') else email end,
      cpf = case when dados ? 'cpf' then nullif(dados->>'cpf', '') else cpf end,
      nascimento = case when dados ? 'nascimento' then nullif(dados->>'nascimento', '')::date else nascimento end,
      profissao = case when dados ? 'profissao' then nullif(dados->>'profissao', '') else profissao end,
      instagram = case when dados ? 'instagram' then nullif(dados->>'instagram', '') else instagram end,
      barbeiro_preferido_id = case when dados ? 'barbeiro_preferido_id' then nullif(dados->>'barbeiro_preferido_id', '') else barbeiro_preferido_id end,
      preferencias = case when dados ? 'preferencias' then preferencias || (dados->'preferencias') else preferencias end,
      lembrete_agendar = case when dados ? 'lembrete_agendar' then nullif(dados->>'lembrete_agendar', '') else lembrete_agendar end,
      menor = coalesce((dados->>'menor')::boolean, menor),
      responsavel_nome = case when dados ? 'responsavel_nome' then nullif(dados->>'responsavel_nome', '') else responsavel_nome end,
      origem_canal = case when dados ? 'origem_canal' then nullif(dados->>'origem_canal', '') else origem_canal end,
      parceria_id = case when dados ? 'parceria_id' then nullif(dados->>'parceria_id', '')::uuid else parceria_id end,
      indicador_id = case when dados ? 'indicador_id' then nullif(dados->>'indicador_id', '')::uuid else indicador_id end,
      atualizado_em = now()
    where id = v_id;
    perform registrar_evento('cliente.atualizado', v_id, 'clientes', v_id::text,
      (select jsonb_object_agg(k, true) from jsonb_object_keys(dados) k where k not in ('id','saude','cpf')));
  end if;
  return v_id;
end $$;

-- Dado de saúde (D-33): só com consentimento específico registrado
create or replace function salvar_saude_cliente(cliente uuid, texto text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(le_operacao(), 'Sem permissão.');
  perform exigir(coalesce((select aceito from consentimentos where cliente_id = cliente and tipo = 'saude' order by em desc limit 1), false),
    'Registre antes o consentimento do cliente para guardar dados de saúde.');
  update clientes set saude = nullif(trim(texto), ''), atualizado_em = now() where id = cliente;
  perform registrar_evento('cliente.saude_atualizada', cliente, 'clientes', cliente::text, '{}');
end $$;

create or replace function registrar_consentimento(cliente uuid, tipo text, aceito boolean, canal text default 'balcao', versao int default 1) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(le_operacao() or ator_tipo() = 'sistema', 'Sem permissão.');
  insert into consentimentos (cliente_id, tipo, aceito, canal, texto_versao, por) values (cliente, tipo, aceito, canal, versao, eu());
  if tipo = 'saude' and not aceito then update clientes set saude = null where id = cliente; end if;
  perform registrar_evento(case when aceito then 'consentimento.aceito' else 'consentimento.retirado' end, cliente, 'consentimentos', null, jsonb_build_object('tipo', tipo, 'canal', canal));
end $$;

-- Une dois cadastros do mesmo cliente: tudo passa para o que fica
create or replace function unir_clientes(manter uuid, remover uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t record;
begin
  perform exigir(sou_gerencia(), 'Só a gerência une cadastros.');
  perform exigir(manter <> remover, 'Escolha dois cadastros diferentes.');
  for t in select c.table_name, c.column_name from information_schema.columns c
           join information_schema.tables tb on tb.table_name = c.table_name and tb.table_schema = 'public' and tb.table_type = 'BASE TABLE'
           where c.table_schema = 'public' and c.column_name in ('cliente_id','indicador_id','indicado_id') and c.data_type = 'uuid' and c.table_name <> 'eventos'
  loop
    execute format('update %I set %I = $1 where %I = $2', t.table_name, t.column_name, t.column_name) using manter, remover;
  end loop;
  update eventos set cliente_id = manter where cliente_id = remover;
  update clientes k set email = coalesce(k.email, r.email), cpf = coalesce(k.cpf, r.cpf), nascimento = coalesce(k.nascimento, r.nascimento),
    preferencias = r.preferencias || k.preferencias, visitas = k.visitas + r.visitas, ultima_visita = greatest(k.ultima_visita, r.ultima_visita)
    from clientes r where k.id = manter and r.id = remover;
  delete from clientes where id = remover;
  perform registrar_evento('cliente.unido', manter, 'clientes', remover::text, jsonb_build_object('removido', remover));
end $$;

-- LGPD (H-46): apaga os dados pessoais e mantém os registros financeiros como "cliente removido"
create or replace function anonimizar_cliente(cliente uuid, motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(sou_dono(), 'Só o dono atende pedidos de exclusão.');
  perform exigir(coalesce(trim(motivo), '') <> '', 'Informe o motivo (pedido do titular, prazo de retenção...).');
  update clientes set nome = 'Cliente removido', telefone = null, email = null, cpf = null, nascimento = null, profissao = null, instagram = null,
    preferencias = '{}', saude = null, origem_detalhe = '{}', lembrete_agendar = null, responsavel_nome = null, anonimizado_em = now() where id = cliente;
  update eventos set dados = '{}' where cliente_id = cliente;
  perform registrar_evento('cliente.anonimizado', cliente, 'clientes', cliente::text, jsonb_build_object('motivo', motivo));
end $$;

create or replace function desbloquear_cliente(cliente uuid, motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir(le_operacao(), 'Sem permissão.');
  perform exigir(coalesce(trim(motivo), '') <> '', 'Informe o motivo da liberação.');
  update clientes set bloqueado_ate = null, bloqueio_motivo = null where id = cliente;
  perform registrar_evento('cliente.desbloqueado', cliente, 'clientes', cliente::text, jsonb_build_object('motivo', motivo));
end $$;

/* =========================================================
   4. Catálogo
   ========================================================= */
create table if not exists servicos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  grupo text not null,
  duracao_min int not null default 30 check (duracao_min between 5 and 600),
  preco numeric(12,2) not null default 0,
  preco_variavel boolean not null default false,  -- "a partir de" (H-84)
  preco_maximo numeric(12,2),
  fichas_pote int not null default 0,
  comissao_tipo text not null default 'servico' check (comissao_tipo in ('servico','headspa','massagem','nenhuma')),
  recompra_dias int,
  encaixe boolean not null default false,
  spa boolean not null default false,
  so_massagista boolean not null default false,  -- D-56: massagens só com a massagista
  usa_sala boolean not null default false,
  nome_cashbarber text,
  ordem int not null default 0,
  ativo boolean not null default true
);
-- D-47: cada profissional pode ter a sua duração
create table if not exists servico_duracoes (
  id serial primary key,
  servico_id uuid not null references servicos(id) on delete cascade,
  pessoa_id text not null references pessoas(id) on delete cascade,
  duracao_min int not null check (duracao_min between 5 and 600),
  unique (servico_id, pessoa_id)
);
create table if not exists planos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  nivel text not null check (nivel in ('essential','infinity')),
  cobertura text not null check (cobertura in ('cabelo','barba','cabelo_barba')),
  preco numeric(12,2) not null,
  dias_semana smallint[] not null,
  desconto_fora_dias_pct numeric(5,2) not null default 0,
  desconto_extras_pct numeric(5,2) not null default 10,
  celcoin_plano_id text,
  ordem int not null default 0,
  ativo boolean not null default true
);
create table if not exists plano_servicos (
  id serial primary key,
  plano_id uuid not null references planos(id) on delete cascade,
  servico_id uuid not null references servicos(id) on delete cascade,
  teto_por_ciclo int,  -- vazio: sem teto (D-44)
  unique (plano_id, servico_id)
);
create table if not exists produtos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  categoria text not null default 'Cosmético',
  preco numeric(12,2) not null default 0,
  custo numeric(12,2),
  estoque int not null default 0,
  estoque_minimo int not null default 0,
  duracao_uso_dias int,
  comissao_pct numeric(5,2),
  ativo boolean not null default true
);
create table if not exists descontos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo text not null default 'pct' check (tipo in ('pct','valor')),
  valor numeric(12,2) not null,
  aplica_a text not null default 'tudo' check (aplica_a in ('tudo','servicos','produtos')),
  exige_gerencia boolean not null default true,
  ativo boolean not null default true
);
create table if not exists ofertas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text,
  desconto_id uuid references descontos(id),
  servico_id uuid references servicos(id),
  ativo boolean not null default true
);
create table if not exists salas (
  id serial primary key,
  nome text not null,
  tipo text not null default 'maca',
  ativo boolean not null default true
);

-- Catálogo inicial: arte de preços de 08/12/2026 e durações do Cashbarber (referencias/levantamentos)
insert into servicos (nome, grupo, duracao_min, preco, preco_variavel, fichas_pote, comissao_tipo, recompra_dias, encaixe, spa, so_massagista, usa_sala, nome_cashbarber, ordem, ativo)
select * from (values
 ('Cabelo','Cortes e barba',40,75.00,false,40,'servico',null::int,false,false,false,false,'Corte',1,true),
 ('Barba','Cortes e barba',30,55.00,false,30,'servico',7,false,false,false,false,'Barba',2,true),
 ('Cabelo e Barba','Cortes e barba',60,110.00,false,60,'servico',null,false,false,false,false,'Combo (cabelo&barba)',3,true),
 ('Acabamento','Cortes e barba',15,30.00,false,15,'servico',null,true,false,false,false,'Acabamento',4,true),
 ('Penteado','Cortes e barba',15,29.90,false,0,'servico',10,true,false,false,false,'Penteado',5,true),
 ('Barboterapia','Cortes e barba',40,79.90,false,0,'servico',null,true,false,false,false,'Barboterapia',6,true),
 ('Corte Kids','Cortes e barba',40,75.00,false,40,'servico',null,false,false,false,false,'Corte Kids',7,true),
 ('Corte Feminino','Cortes e barba',40,75.00,false,40,'servico',null,false,false,false,false,'Corte Feminino',8,false),
 ('Hidratação Capilar','Tratamentos',20,30.00,true,0,'servico',15,true,false,false,false,'Hidratação Capilar',10,true),
 ('Hidratação na Barba','Tratamentos',20,30.00,true,0,'servico',15,true,false,false,false,'Hidratação na Barba',11,true),
 ('Pigmentação na Barba','Tratamentos',25,35.00,false,0,'servico',20,true,false,false,false,'Pigmentação na Barba',12,true),
 ('Camuflagem de Fios Brancos','Tratamentos',30,50.00,true,0,'servico',25,true,false,false,false,'Camuflagem de fios brancos',13,true),
 ('Botox Capilar','Tratamentos',60,129.90,true,0,'servico',30,false,false,false,false,'Botox Capilar',14,true),
 ('Reflexo Alinhado (Luzes)','Coloração',60,129.90,true,0,'servico',90,false,false,false,false,'Reflexo Alinhado (luzes)',20,true),
 ('Platinado (Nevou)','Coloração',180,199.90,true,0,'servico',150,false,false,false,false,'Platinado (Nevou)',21,true),
 ('Hype Head Spa 15 min','Head Spa e massagens',15,39.90,false,0,'headspa',null,true,true,false,false,'Head Spa 15 min',30,true),
 ('Hype Head Spa 30 min','Head Spa e massagens',30,66.90,false,0,'headspa',null,true,true,false,false,'Head Spa 30 min',31,true),
 ('Quick Massage 15 min','Head Spa e massagens',15,39.90,false,0,'massagem',null,false,true,true,false,'Quick Massage 15 min',32,true),
 ('Quick Massage 30 min','Head Spa e massagens',30,66.90,false,0,'massagem',null,false,true,true,false,'Quick Massage 30 min',33,true),
 ('Massagem Relaxante na Maca 30 min','Head Spa e massagens',30,84.90,false,0,'massagem',null,false,true,true,true,'Massagem relaxante 30 min',34,true),
 ('Massagem Relaxante na Maca 50 min','Head Spa e massagens',50,139.90,false,0,'massagem',null,false,true,true,true,'Massagem relaxante 50 min',35,true),
 ('Liberação Miofascial / Massagem Desportiva','Head Spa e massagens',60,180.00,false,0,'massagem',7,false,true,true,true,'Liberação miofascial / desportiva',36,true),
 ('Depilação Nariz','Estética facial',15,29.90,false,0,'servico',30,true,false,false,false,'Depilação de Nariz',40,true),
 ('Depilação Orelha','Estética facial',15,34.90,false,0,'servico',30,true,false,false,false,'Depilação de Orelha',41,true),
 ('Depilação Nariz + Orelha','Estética facial',25,49.90,false,0,'servico',30,true,false,false,false,'Combo depilação nariz e orelha',42,true),
 ('Sobrancelha','Estética facial',20,29.90,true,0,'servico',7,true,false,false,false,'Sobrancelha',43,true)
) v(nome, grupo, duracao_min, preco, preco_variavel, fichas_pote, comissao_tipo, recompra_dias, encaixe, spa, so_massagista, usa_sala, nome_cashbarber, ordem, ativo)
where not exists (select 1 from servicos);

insert into planos (nome, nivel, cobertura, preco, dias_semana, desconto_fora_dias_pct, desconto_extras_pct, ordem)
select * from (values
 ('Essential Cabelo','essential','cabelo',129.90,'{1,2,3}'::smallint[],50.00,10.00,1),
 ('Essential Barba','essential','barba',149.90,'{1,2,3}'::smallint[],50.00,10.00,2),
 ('Essential Cabelo e Barba','essential','cabelo_barba',189.90,'{1,2,3}'::smallint[],50.00,10.00,3),
 ('Infinity Cabelo','infinity','cabelo',149.90,'{0,1,2,3,4,5,6}'::smallint[],0.00,10.00,4),
 ('Infinity Barba','infinity','barba',164.90,'{0,1,2,3,4,5,6}'::smallint[],0.00,10.00,5),
 ('Infinity Cabelo e Barba','infinity','cabelo_barba',219.90,'{0,1,2,3,4,5,6}'::smallint[],0.00,10.00,6)
) v(nome, nivel, cobertura, preco, dias_semana, desconto_fora_dias_pct, desconto_extras_pct, ordem)
where not exists (select 1 from planos);

-- O que cada plano cobre: Cabelo inclui acabamento e penteado (D-44); Cabelo e Barba cobre os dois
insert into plano_servicos (plano_id, servico_id)
select p.id, s.id from planos p join servicos s on
  (p.cobertura = 'cabelo' and s.nome in ('Cabelo','Acabamento','Penteado','Corte Kids'))
  or (p.cobertura = 'barba' and s.nome in ('Barba'))
  or (p.cobertura = 'cabelo_barba' and s.nome in ('Cabelo','Barba','Cabelo e Barba','Acabamento','Penteado','Corte Kids'))
on conflict do nothing;

insert into salas (nome, tipo) select 'Maca', 'maca' where not exists (select 1 from salas);

/* =========================================================
   5. Regras de acesso (RLS): leitura; escrita só pelas funções
   ========================================================= */
do $$
declare t text;
begin
  foreach t in array array['parametros','listas','campos_cliente','fluxos','servicos','servico_duracoes','planos','plano_servicos','produtos','descontos','ofertas','salas','parcerias'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists ler on %I', t);
    execute format('create policy ler on %I for select to authenticated using ((select sou_membro()))', t);
  end loop;
  foreach t in array array['clientes','consentimentos','eventos'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists ler on %I', t);
    execute format('create policy ler on %I for select to authenticated using ((select le_operacao()) or (select sou_dev()))', t);
  end loop;
  alter table alteracoes_config enable row level security;
  drop policy if exists ler on alteracoes_config;
  create policy ler on alteracoes_config for select to authenticated using ((select ve_tudo()) or (select sou_dev()));
end $$;

do $$
declare f text;
begin
  foreach f in array array['param(text)','param_num(text,numeric)','param_txt(text,text)','param_bool(text,boolean)','salvar_cliente(jsonb)','salvar_saude_cliente(uuid,text)',
    'registrar_consentimento(uuid,text,boolean,text,integer)','unir_clientes(uuid,uuid)','anonimizar_cliente(uuid,text)','desbloquear_cliente(uuid,text)','normalizar_telefone(text)'] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end $$;
