-- Hype POP · 034 · toalhas quentes: duas máquinas e fila por carga
-- Uma máquina serve enquanto a outra aquece. Quem recarrega é o próximo da fila, e a fila anda por carga feita.
-- Nenhuma tabela guarda quem fez cada carga: não há contagem, atraso nem ranking de pessoas.
-- O recurso nasce desligado e só liga com capacidade, marca mínima e aquecimento medidos na loja.

create table if not exists toalha_maquinas (
  id smallint primary key check (id in (1, 2)),
  nome text not null,
  estado text not null default 'vazia' check (estado in ('vazia', 'aquecendo', 'em_uso', 'no_minimo')),
  pronta_em timestamptz,
  espera_desde timestamptz,
  versao int not null default 0,
  capacidade int check (capacidade > 0),
  minimo int check (minimo >= 0),
  aquecimento_min int check (aquecimento_min > 0));
insert into toalha_maquinas (id, nome) values (1, 'Máquina 1'), (2, 'Máquina 2') on conflict do nothing;
create table if not exists toalha_fila (pessoa_id text primary key references pessoas(id), posicao int not null, participa_em date, cedeu_na int);
create table if not exists toalha_controle (id int primary key check (id = 1), carga int not null default 0, chamada int);
insert into toalha_controle (id) values (1) on conflict do nothing;
alter table toalha_maquinas enable row level security;
alter table toalha_fila enable row level security;       -- sem regra de leitura: só as funções
alter table toalha_controle enable row level security;
drop policy if exists ler on toalha_maquinas;
create policy ler on toalha_maquinas for select to authenticated using ((select ve_operacao()));

insert into recursos (chave, nome, descricao, estado) values ('toalhas', 'Toalhas quentes', 'Estados das máquinas e fila por carga.', 'desligado') on conflict (chave) do nothing;
create or replace function proteger_toalhas() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.chave = 'toalhas' and new.estado <> 'desligado' and old.estado is distinct from new.estado
     and exists (select 1 from toalha_maquinas where capacidade is null or minimo is null or aquecimento_min is null) then
    raise exception 'Preencha capacidade, marca mínima e tempo de aquecimento antes de ligar.';
  end if;
  return new;
end $$;
drop trigger if exists proteger_toalhas on recursos;
create trigger proteger_toalhas before update on recursos for each row execute function proteger_toalhas();

/* ---------------- Padrão e itens da rotina ---------------- */
-- A antiga rotina da bancada continua desativada: serve só para guardar a foto de referência
update rotinas set titulo = 'Bancada no padrão HYPE' where id = 'BFE';
do $$ begin
  if exists (select 1 from pops where id = 'POP-13') then raise exception 'POP-13 já está em uso. Use o próximo número livre nesta migração.'; end if;
end $$;
-- Fica fora de pop_base_parceiro: só vale para o parceiro depois de proposto e aceito
insert into pops (id, titulo, area, cargos, quem, dono, frequencia, objetivo, passos, versao, atualizado, aprovado_por, ordem) values
  ('POP-13', 'Reposição de toalhas', 'barbeiros', '{barbeiro}', 'Barbeiros, em fila por carga', 'Sócios', 'A cada carga',
   'Sempre ter toalha quente pronta, com o trabalho dividido por igual.',
   '[{"t": "Pegar toalha só da máquina “Em uso”."},
     {"t": "Ao deixar a máquina na marca mínima, tocar em “Chegou no mínimo”."},
     {"t": "Na sua vez, recarregar com as mãos limpas e só com toalha limpa, úmida, torcida e enrolada, sem passar da capacidade.", "crit": true},
     {"t": "Se estiver com cliente, tocar em “Agora não posso”."},
     {"t": "Toalha usada vai para o cesto da lavanderia e nunca volta para a máquina.", "crit": true}]',
   1, to_char(hoje(), 'DD/MM/YYYY'), null, 13);
insert into rotina_itens (id, rotina_id, ordem, texto, ativo) values
  ('ABR.i9', 'ABR', 9, 'Máquinas de toalha ligadas e primeira carga feita', false),
  ('LIM.i6', 'LIM', 6, 'Toalhas retiradas e máquinas desligadas e limpas', false)
on conflict (id) do nothing;

/* ---------------- Regras ---------------- */
-- Participa: barbeiro que atende, com o padrão vigente (o parceiro, só depois do aceite)
create or replace function toalha_elegivel(p text) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from pessoas x where x.id = p and x.ativo and x.papel = 'barbeiro' and x.vinculo in ('parceiro', 'socio') and padrao_vigente('POP-13', x.id)) $$;

create or replace function toalha_proximo() returns text language sql stable security definer set search_path = public as
$$ select f.pessoa_id from toalha_fila f, toalha_controle c
    where f.participa_em = hoje() and f.cedeu_na is distinct from c.carga and toalha_elegivel(f.pessoa_id) order by f.posicao limit 1 $$;

create or replace function toalha_exigir() returns void language plpgsql security definer set search_path = public as $$
begin
  if not ve_operacao() then raise exception 'As toalhas não fazem parte do seu acesso.'; end if;
  if (select estado from recursos where chave = 'toalhas') <> 'todos' then raise exception 'As toalhas estão desligadas no app.'; end if;
  -- uma linha de controle serializa tudo: dois toques ao mesmo tempo viram um depois do outro
  perform 1 from toalha_controle where id = 1 for update;
end $$;

-- Sem máquina em uso, entra a que ficou pronta primeiro. "Pronta" é calculada pela hora do servidor
create or replace function toalha_sincronizar() returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from toalha_maquinas where estado = 'em_uso') then return; end if;
  update toalha_maquinas set estado = 'em_uso', versao = versao + 1 where id = (
    select id from toalha_maquinas where estado = 'aquecendo' and pronta_em <= now() order by pronta_em, id limit 1);
end $$;

create or replace function toalha_estado() returns jsonb language plpgsql security definer set search_path = public as $$
declare prox text; c toalha_controle;
begin
  perform toalha_sincronizar();
  prox := toalha_proximo();
  select * into c from toalha_controle where id = 1;
  return jsonb_build_object(
    'maquinas', (select jsonb_agg(jsonb_build_object('id', m.id, 'nome', m.nome, 'versao', m.versao, 'pronta_em', m.pronta_em,
        'estado', case when m.estado = 'aquecendo' and m.pronta_em <= now() then 'pronta' else m.estado end) order by m.id) from toalha_maquinas m),
    'proximo', (select jsonb_build_object('id', p.id, 'nome', p.nome) from pessoas p where p.id = prox),
    'sou_proximo', coalesce(prox = eu(), false),
    'participo', exists (select 1 from toalha_fila f where f.pessoa_id = eu() and f.participa_em = hoje()),
    'posso_participar', toalha_elegivel(eu()),
    'chamar_recepcao', prox is null and exists (select 1 from toalha_maquinas where espera_desde is not null),
    'carga', c.carga);
end $$;

-- Chama a recepção uma vez por carga, quando não há ninguém para carregar
create or replace function toalha_chamar_recepcao() returns void language plpgsql security definer set search_path = public as $$
declare c toalha_controle;
begin
  select * into c from toalha_controle where id = 1;
  if toalha_proximo() is not null or c.chamada = c.carga or not exists (select 1 from toalha_maquinas where espera_desde is not null) then return; end if;
  perform notificar(p.id, 'toalha:rec:' || c.carga || ':' || hoje() || ':' || p.id, 'Toalhas: a recepção precisa carregar', 'Ninguém da fila pode agora.')
    from pessoas p where p.papel = 'atendente' and p.vinculo = 'clt' and p.ativo;
  update toalha_controle set chamada = c.carga where id = 1;
end $$;

create or replace function toalha_painel() returns jsonb language plpgsql security definer set search_path = public as $$
begin perform toalha_exigir(); return toalha_estado(); end $$;

create or replace function toalha_abrir() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform toalha_exigir();
  if not e_clt(eu()) then raise exception 'Abrir e fechar é da equipe CLT.'; end if;
  update toalha_maquinas set espera_desde = now(), versao = versao + 1 where estado = 'vazia' and espera_desde is null;
  return toalha_estado();
end $$;

create or replace function toalha_fechar() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform toalha_exigir();
  if not e_clt(eu()) then raise exception 'Abrir e fechar é da equipe CLT.'; end if;
  update toalha_maquinas set estado = 'vazia', pronta_em = null, espera_desde = null, versao = versao + 1;
  update toalha_fila set participa_em = null, cedeu_na = null;
  return toalha_estado();
end $$;

create or replace function toalha_participar(sim boolean) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform toalha_exigir();
  if not toalha_elegivel(eu()) then raise exception 'A fila é de quem atende e já aceitou o padrão das toalhas.'; end if;
  insert into toalha_fila (pessoa_id, posicao) values (eu(), (select coalesce(max(posicao), 0) + 1 from toalha_fila)) on conflict do nothing;
  update toalha_fila set participa_em = case when sim then hoje() end where pessoa_id = eu();
  return toalha_estado();
end $$;

create or replace function toalha_minimo(m int, versao int) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform toalha_exigir();
  if not (e_clt(eu()) or toalha_elegivel(eu())) then raise exception 'As toalhas não fazem parte do seu acesso.'; end if;
  -- versão diferente da que o app viu: outro aparelho já agiu, então só devolve o painel
  update toalha_maquinas t set estado = 'no_minimo', espera_desde = now(), versao = t.versao + 1
   where t.id = m and t.versao = toalha_minimo.versao and t.estado = 'em_uso';
  perform toalha_sincronizar();
  perform toalha_chamar_recepcao();
  return toalha_estado();
end $$;

create or replace function toalha_carregada(m int, versao int) returns jsonb language plpgsql security definer set search_path = public as $$
declare x toalha_maquinas; prox text;
begin
  perform toalha_exigir();
  select * into x from toalha_maquinas t where t.id = m;
  if x.id is null or x.versao <> toalha_carregada.versao or x.estado not in ('vazia', 'no_minimo') then return toalha_estado(); end if;
  prox := toalha_proximo();
  if not e_clt(eu()) then
    if not exists (select 1 from toalha_fila f where f.pessoa_id = eu() and f.participa_em = hoje()) or not toalha_elegivel(eu()) then
      raise exception 'Entre na fila de hoje, com o padrão aceito, para carregar.'; end if;
    if eu() is distinct from prox and exists (select 1 from toalha_maquinas where estado <> 'no_minimo') then
      raise exception 'Agora é a vez de %.', coalesce((select nome from pessoas where id = prox), 'outra pessoa'); end if;
    update toalha_fila set posicao = (select max(posicao) + 1 from toalha_fila) where pessoa_id = eu();
  end if;
  update toalha_maquinas t set estado = 'aquecendo', pronta_em = now() + make_interval(mins => t.aquecimento_min), espera_desde = null, versao = t.versao + 1 where t.id = m;
  -- carga nova: quem tinha passado a vez volta a ser o primeiro elegível
  update toalha_controle set carga = carga + 1 where id = 1;
  return toalha_estado();
end $$;

create or replace function toalha_agora_nao(carga int) returns jsonb language plpgsql security definer set search_path = public as $$
declare atual int;
begin
  perform toalha_exigir();
  select c.carga into atual from toalha_controle c where c.id = 1;
  if atual <> toalha_agora_nao.carga then return toalha_estado(); end if;
  if exists (select 1 from toalha_fila f where f.pessoa_id = eu() and f.cedeu_na = atual) then return toalha_estado(); end if;
  if toalha_proximo() is distinct from eu() then raise exception 'Ainda não é a sua vez.'; end if;
  update toalha_fila set cedeu_na = atual where pessoa_id = eu();
  perform toalha_chamar_recepcao();
  return toalha_estado();
end $$;

create or replace function toalha_definir_fila(pessoas text[]) returns void language plpgsql security definer set search_path = public as $$
begin
  if not sou_socio() then raise exception 'Só o sócio define a ordem da fila.'; end if;
  delete from toalha_fila f where not (f.pessoa_id = any(toalha_definir_fila.pessoas));
  insert into toalha_fila (pessoa_id, posicao) select p, n from unnest(toalha_definir_fila.pessoas) with ordinality u(p, n)
  on conflict (pessoa_id) do update set posicao = excluded.posicao;
end $$;

create or replace function toalha_configurar(capacidade int, minimo int, aquecimento int) returns void language plpgsql security definer set search_path = public as $$
begin
  if not sou_socio() then raise exception 'Só o sócio configura as máquinas.'; end if;
  update toalha_maquinas t set capacidade = toalha_configurar.capacidade, minimo = toalha_configurar.minimo, aquecimento_min = aquecimento;
end $$;

-- Chamada por gerar_notificacoes: fala da máquina, nunca de uma pessoa
create or replace function toalha_avisos() returns void language plpgsql security definer set search_path = public as $$
begin
  if (select estado from recursos where chave = 'toalhas') <> 'todos' then return; end if;
  perform 1 from toalha_controle where id = 1 for update;
  perform toalha_sincronizar();
  perform notificar(g, 'toalha:' || m.id || ':' || m.versao || ':' || hoje() || ':' || g, 'Toalhas: ' || m.nome || ' esperando carga', 'Há 20 minutos sem carga.')
    from toalha_maquinas m cross join gerentes_do_dia(hoje()) g where m.espera_desde <= now() - interval '20 min';
  perform toalha_chamar_recepcao();
end $$;

create or replace function gerar_notificacoes() returns int language plpgsql security definer set search_path = public as $$
declare
  d date := hoje(); agora timestamptz := now(); rg regras; x record; g text; s text; n int := 0; txt text;
begin
  select * into rg from regras where id = 1;
  if exists (select 1 from dias_fechados where data = d) then return 0; end if;
  perform toalha_avisos();
  for x in select e.*, r.titulo, r.conferir, p.nome from execucoes e join rotinas r on r.id = e.rotina_id join pessoas p on p.id = e.pessoa_id
           where e.data = d and e.acompanha and p.vinculo <> 'parceiro' loop
    if x.inicio <= agora and x.inicio > agora - interval '15 min' and x.concluida_em is null and x.rotina_id <> 'RON' then
      perform notificar(x.pessoa_id, 'ini:' || x.id, 'Hora do checklist: ' || x.titulo, 'Prazo até ' || to_char(x.prazo at time zone 'America/Recife', 'HH24:MI') || '.');
    end if;
    if x.rotina_id = 'RON' and x.inicio - make_interval(mins => rg.antes) <= agora and x.inicio > agora - interval '15 min' then
      perform notificar(x.pessoa_id, 'ini:' || x.id, 'Ronda dos inegociáveis às ' || to_char(x.inicio at time zone 'America/Recife', 'HH24:MI'), 'Avalie os itens com a casa funcionando.');
    end if;
    if x.concluida_em is null and x.prazo <= agora and x.prazo > agora - interval '3 hours' then
      perform notificar(x.pessoa_id, 'atr:' || x.id, 'Checklist atrasado: ' || x.titulo, 'O prazo era ' || to_char(x.prazo at time zone 'America/Recife', 'HH24:MI') || '. Conclua assim que puder.');
      for g in select * from gerentes_do_dia(d) loop
        if g <> x.pessoa_id then perform notificar(g, 'atrg:' || x.id || ':' || g, 'Atraso: ' || x.titulo || ' · ' || x.nome, 'Prazo era ' || to_char(x.prazo at time zone 'America/Recife', 'HH24:MI') || '. Abra o app para cobrar.'); end if;
      end loop;
    end if;
    if d > coalesce(rg.aprendizado_ate, date '1900-01-01') and x.concluida_em is null and x.prazo + make_interval(mins => rg.escalar) <= agora and x.prazo > agora - interval '3 hours' then
      for s in select id from pessoas where (papel = 'socio' or (socio and rg.escalar_socios)) and ativo loop
        perform notificar(s, 'esc:' || x.id || ':' || s, 'Escalado: ' || x.titulo || ' · ' || x.nome, rg.escalar || ' min de atraso.');
      end loop;
    end if;
    if x.conferir and coalesce(x.sorteada, true) and x.concluida_em is not null and x.conferido_em is null and x.concluida_em + make_interval(mins => rg.conferir) <= agora and x.concluida_em > agora - interval '4 hours' then
      for g in select * from gerentes_do_dia(d) loop
        perform notificar(g, 'conf:' || x.id || ':' || g, 'Conferir: ' || x.titulo || ' · ' || x.nome, 'Concluído às ' || to_char(x.concluida_em at time zone 'America/Recife', 'HH24:MI') || '.');
      end loop;
    end if;
  end loop;
  for x in select * from lembretes l where l.ativo and extract(dow from d) = any(l.dias)
           and (d + l.hora) at time zone 'America/Recife' <= agora and (d + l.hora) at time zone 'America/Recife' > agora - interval '30 min'
           and not exists (select 1 from lembretes_feitos f where f.lembrete_id = l.id and f.data = d) loop
    for g in select * from gerentes_do_dia(d) loop
      perform notificar(g, 'lem:' || x.id || ':' || d || ':' || g, 'Lembrete: ' || x.texto, 'Marque como feito no app.');
    end loop;
  end loop;
  for x in select * from lembretes l where l.ativo and extract(dow from d) = any(l.dias)
           and (d + l.hora) at time zone 'America/Recife' + interval '30 min' <= agora and (d + l.hora) at time zone 'America/Recife' > agora - interval '60 min'
           and not exists (select 1 from lembretes_feitos f where f.lembrete_id = l.id and f.data = d) loop
    for g in select * from gerentes_do_dia(d) loop
      perform notificar(g, 'lem2:' || x.id || ':' || d || ':' || g, 'Ainda pendente: ' || x.texto, 'Lembrete das ' || to_char(x.hora, 'HH24:MI') || '. Marque como feito no app.');
    end loop;
  end loop;
  if (d + rg.resumo) at time zone 'America/Recife' <= agora and exists (select 1 from execucoes where data = d and acompanha) then
    txt := resumo_do_dia(d);
    insert into resumos (data, texto) values (d, txt) on conflict (data) do nothing;
    for s in select id from pessoas where (papel = 'socio' or socio) and ativo loop
      perform notificar(s, 'res:' || d || ':' || s, 'Resumo de hoje na Hype', txt);
    end loop;
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'toalha_maquinas') then
    alter publication supabase_realtime add table toalha_maquinas;
  end if;
end $$;

/* ---------------- Permissões ---------------- */
revoke execute on function proteger_toalhas(), toalha_elegivel(text), toalha_proximo(), toalha_exigir(), toalha_sincronizar(), toalha_estado(),
  toalha_chamar_recepcao(), toalha_avisos(), toalha_painel(), toalha_abrir(), toalha_fechar(), toalha_participar(boolean), toalha_minimo(int, int),
  toalha_carregada(int, int), toalha_agora_nao(int), toalha_definir_fila(text[]), toalha_configurar(int, int, int) from public, anon, authenticated;
grant execute on function toalha_painel(), toalha_abrir(), toalha_fechar(), toalha_participar(boolean), toalha_minimo(int, int),
  toalha_carregada(int, int), toalha_agora_nao(int), toalha_definir_fila(text[]), toalha_configurar(int, int, int) to authenticated;
