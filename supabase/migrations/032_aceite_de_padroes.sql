-- Hype POP · 032 · proposta, aceite e texto vigente por parceiro
-- O texto de pops continua valendo para a equipe CLT. Para o parceiro vale a última proposta que ele aceitou
-- e já está em vigor ou, sem ela, a base congelada aqui. "Li e entendi" (pop_leituras) não entra nesta conta.

-- Os quatro prazos, em dias corridos (contagem a validar pelo jurídico). Ficam só aqui.
create or replace function prazo_dias(chave text) returns int language sql immutable as
$$ select case chave when 'padrao' then 15 when 'disponibilidade' then 7 when 'correcao' then 10 when 'repeticao' then 90 end $$;

create table if not exists pop_base_parceiro (pop_id text primary key references pops(id) on delete cascade, conteudo jsonb not null);
insert into pop_base_parceiro (pop_id, conteudo)
select id, to_jsonb(p) from pops p where ativo and cargos && '{todos,barbeiro,spa}' on conflict do nothing;

create table if not exists pop_propostas (
  id serial primary key,
  pop_id text not null references pops(id),
  versao int not null,
  anterior jsonb,
  novo jsonb not null,
  publicada_em date not null default hoje(),
  vigencia date not null,
  publicada_por text references pessoas(id),
  cancelada boolean not null default false,
  unique (pop_id, versao));
create table if not exists pop_respostas (
  id serial primary key,
  proposta_id int not null references pop_propostas(id),
  pessoa_id text not null references pessoas(id),
  resposta text not null check (resposta in ('aceito', 'nao_aceito')),
  em timestamptz not null default now());
create index if not exists pop_respostas_proposta on pop_respostas (proposta_id, pessoa_id);
-- O parceiro não tem hora registrada: fica só o dia (mesma regra da 029)
drop trigger if exists esconder_hora on pop_respostas;
create trigger esconder_hora before insert on pop_respostas for each row execute function esconder_hora('pessoa_id');

-- O POP é de parceiro? "todos" não inclui o SPA
create or replace function pop_do_parceiro(cargos text[], papel text) returns boolean language sql immutable as
$$ select papel = any(cargos) or ('todos' = any(cargos) and papel <> 'spa') $$;

create or replace function texto_vigente(pop text, pessoa text, d date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare q pessoas; r jsonb;
begin
  select * into q from pessoas where id = texto_vigente.pessoa;
  if q.id is null then return null; end if;
  if q.vinculo = 'clt' then return (select to_jsonb(p) from pops p where p.id = texto_vigente.pop); end if;
  select x.novo into r from pop_propostas x
  left join lateral (select min((a.em at time zone 'America/Recife')::date) dia from pop_respostas a
     where a.proposta_id = x.id and a.pessoa_id = q.id and a.resposta = 'aceito') ac on true
  where x.pop_id = texto_vigente.pop and not x.cancelada
    -- o sócio que atende não tem contrato de parceria: vale na vigência, sem resposta
    and case when q.vinculo = 'socio' then x.vigencia <= d else ac.dia is not null and greatest(x.vigencia, ac.dia) <= d end
  order by x.versao desc limit 1;
  return coalesce(r, (select b.conteudo from pop_base_parceiro b where b.pop_id = texto_vigente.pop));
end $$;

create or replace function padrao_vigente(pop text, pessoa text) returns boolean language sql stable security definer set search_path = public as
$$ select texto_vigente(pop, pessoa, hoje()) is not null $$;

-- O que o app mostra como regra para o parceiro (para os demais, vem vazio e vale o texto de pops)
create or replace function meus_padroes() returns table(pop_id text, conteudo jsonb) language sql stable security definer set search_path = public as $$
  select p.id, t.c from pops p join pessoas q on q.id = eu()
  cross join lateral (select texto_vigente(p.id, q.id, hoje()) c) t
  where q.vinculo = 'parceiro' and p.ativo and t.c is not null and pop_do_parceiro(array(select jsonb_array_elements_text(t.c -> 'cargos')), q.papel)
$$;

create or replace function propor_padrao(pop text, novo jsonb, vigencia date) returns int language plpgsql security definer set search_path = public as $$
declare p pops; antes jsonb; texto jsonb; v int; id_novo int; q record;
begin
  if not sou_socio() then raise exception 'Só o sócio que edita os POPs publica propostas.'; end if;
  select * into p from pops x where x.id = propor_padrao.pop for update; -- a trava impede duas propostas abertas
  if p.id is null then raise exception 'POP não encontrado.'; end if;
  if propor_padrao.vigencia is null or propor_padrao.vigencia < hoje() + prazo_dias('padrao') then
    raise exception 'A vigência precisa ser daqui a pelo menos % dias.', prazo_dias('padrao'); end if;
  if exists (select 1 from pop_propostas x where x.pop_id = p.id and not x.cancelada and x.vigencia > hoje()) then
    raise exception 'Este POP já tem uma proposta aberta.'; end if;
  -- o texto anterior vem sempre do banco: a última proposta em vigor ou a base. POP novo não tem
  select x.novo into antes from pop_propostas x where x.pop_id = p.id and not x.cancelada and x.vigencia <= hoje() order by x.versao desc limit 1;
  antes := coalesce(antes, (select b.conteudo from pop_base_parceiro b where b.pop_id = p.id));
  select coalesce(jsonb_object_agg(k, val), '{}') into texto from jsonb_each(propor_padrao.novo) e(k, val)
   where k in ('titulo', 'objetivo', 'quem', 'frequencia', 'passos', 'qualidade', 'erros', 'materiais');
  select coalesce(max(x.versao), 0) + 1 into v from pop_propostas x where x.pop_id = p.id;
  insert into pop_propostas (pop_id, versao, anterior, novo, vigencia, publicada_por)
  values (p.id, v, antes, coalesce(antes, to_jsonb(p)) || texto, propor_padrao.vigencia, eu()) returning id into id_novo;
  for q in select x.id from pessoas x where x.ativo and x.vinculo = 'parceiro' and pop_do_parceiro(p.cargos, x.papel) loop
    perform notificar(q.id, 'prop:' || id_novo || ':' || q.id, 'Proposta de mudança: ' || p.titulo,
      'Passa a valer em ' || to_char(propor_padrao.vigencia, 'DD/MM') || ', se você aceitar.');
  end loop;
  return id_novo;
end $$;

create or replace function cancelar_proposta(p int) returns void language plpgsql security definer set search_path = public as $$
declare x pop_propostas;
begin
  if not sou_socio() then raise exception 'Só o sócio que edita os POPs cancela propostas.'; end if;
  select * into x from pop_propostas y where y.id = p for update;
  if x.id is null then raise exception 'Proposta não encontrada.'; end if;
  if x.vigencia <= hoje() then raise exception 'A proposta já chegou à vigência e não pode ser cancelada.'; end if;
  update pop_propostas set cancelada = true where id = p;
end $$;

create or replace function responder_proposta(p int, resposta text) returns void language plpgsql security definer set search_path = public as $$
declare x pop_propostas; q pessoas; ultima text;
begin
  select * into q from pessoas where id = eu() and ativo;
  -- a trava faz o segundo toque esperar o primeiro
  select * into x from pop_propostas y where y.id = p for update;
  if x.id is null then raise exception 'Proposta não encontrada.'; end if;
  if q.id is null or q.vinculo <> 'parceiro' or not exists (select 1 from pops o where o.id = x.pop_id and pop_do_parceiro(o.cargos, q.papel)) then
    raise exception 'Só o profissional-parceiro responde a esta proposta.'; end if;
  if x.cancelada then raise exception 'Esta proposta foi cancelada.'; end if;
  if responder_proposta.resposta not in ('aceito', 'nao_aceito') then raise exception 'Resposta inválida.'; end if;
  select a.resposta into ultima from pop_respostas a where a.proposta_id = p and a.pessoa_id = q.id order by a.id desc limit 1;
  if ultima = responder_proposta.resposta then return; end if;
  if ultima = 'aceito' then raise exception 'O aceite não pode ser desfeito.'; end if;
  insert into pop_respostas (proposta_id, pessoa_id, resposta) values (p, q.id, responder_proposta.resposta);
end $$;

/* ---------------- Leitura ---------------- */
alter table pop_base_parceiro enable row level security;
alter table pop_propostas enable row level security;
alter table pop_respostas enable row level security;
drop policy if exists ler on pop_base_parceiro;
create policy ler on pop_base_parceiro for select to authenticated using ((select socio_autorizado()));
drop policy if exists ler on pop_propostas;
create policy ler on pop_propostas for select to authenticated using (
  (select socio_autorizado()) or (vinculo_de((select eu())) = 'parceiro'
    and exists (select 1 from pops p where p.id = pop_id))); -- a regra de pops já limita o SPA aos dele
drop policy if exists ler on pop_respostas;
create policy ler on pop_respostas for select to authenticated using (pessoa_id = (select eu()) or (select socio_autorizado()));

/* ---------------- Permissões ---------------- */
revoke execute on function prazo_dias(text), pop_do_parceiro(text[], text), texto_vigente(text, text, date), padrao_vigente(text, text),
  meus_padroes(), propor_padrao(text, jsonb, date), cancelar_proposta(int), responder_proposta(int, text) from public, anon, authenticated;
grant execute on function meus_padroes(), propor_padrao(text, jsonb, date), cancelar_proposta(int), responder_proposta(int, text) to authenticated;
