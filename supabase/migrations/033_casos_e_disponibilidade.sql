-- Hype POP · 033 · casos de padrão descumprido e disponibilidade com aceite
-- Caso: conversa → notificação com prazo para corrigir → decisão dos sócios, sempre com direito de resposta.
-- Sem multa, suspensão ou desconto. A gerência e o DEV não leem casos. Tudo em datas, sem hora.
-- Nada aqui é apagado automaticamente: a retenção ainda depende de definição da gestão e do jurídico.

create table if not exists casos_padrao (
  id serial primary key,
  pessoa_id text not null references pessoas(id),
  pop_id text not null references pops(id),
  descricao text not null,
  etapa text not null default 'conversa' check (etapa in ('conversa', 'notificacao', 'decisao', 'encerrado')),
  aberto_em date not null default hoje(),
  notificado_em date,
  corrigir_ate date,
  encerrado_em date,
  repeticao_de int references casos_padrao(id) on delete set null);
create table if not exists caso_eventos (
  id serial primary key,
  caso_id int not null references casos_padrao(id) on delete cascade,
  por text references pessoas(id),
  tipo text not null check (tipo in ('conversa', 'notificacao', 'resposta', 'decisao', 'encerramento')),
  texto text not null,
  em date not null default hoje());

create or replace function evento_imutavel() returns trigger language plpgsql set search_path = public as $$
begin
  -- só sai junto com o caso inteiro (exclusão em cascata, feita pelo dono do banco)
  if tg_op = 'DELETE' and not exists (select 1 from casos_padrao c where c.id = old.caso_id) then return old; end if;
  raise exception 'O histórico do caso não se altera nem se apaga.';
end $$;
drop trigger if exists evento_imutavel on caso_eventos;
create trigger evento_imutavel before update or delete on caso_eventos for each row execute function evento_imutavel();

create or replace function exigir_socios() returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not socio_autorizado() then raise exception 'Só os sócios tratam casos de padrão.'; end if;
end $$;

-- Grava o evento e avisa o profissional, sem detalhe na notificação
create or replace function registrar_evento(c int, tipo text, texto text) returns void language plpgsql security definer set search_path = public as $$
declare ev int; alvo text;
begin
  if coalesce(trim(texto), '') = '' then raise exception 'Escreva o texto.'; end if;
  insert into caso_eventos (caso_id, por, tipo, texto) values (c, eu(), registrar_evento.tipo, trim(registrar_evento.texto)) returning id into ev;
  select pessoa_id into alvo from casos_padrao where id = c;
  if alvo is distinct from eu() then perform notificar(alvo, 'caso:' || ev, 'Há uma atualização no seu registro de padrão', 'Abra o app para ler e responder.'); end if;
end $$;

create or replace function abrir_caso(pessoa text, pop text, descricao text) returns int language plpgsql security definer set search_path = public as $$
declare novo int; antes int;
begin
  perform exigir_socios();
  if coalesce(vinculo_de(pessoa), '') <> 'parceiro' then raise exception 'Caso de padrão é só sobre profissional-parceiro.'; end if;
  if not padrao_vigente(pop, pessoa) then raise exception 'Este padrão não vale para a pessoa.'; end if;
  select c.id into antes from casos_padrao c where c.pessoa_id = abrir_caso.pessoa and c.pop_id = abrir_caso.pop
     and c.notificado_em is not null and c.encerrado_em >= hoje() - prazo_dias('repeticao') order by c.encerrado_em desc limit 1;
  insert into casos_padrao (pessoa_id, pop_id, descricao, repeticao_de) values (pessoa, pop, trim(descricao), antes) returning id into novo;
  perform registrar_evento(novo, 'conversa', descricao);
  return novo;
end $$;

create or replace function caso_travado(c int) returns casos_padrao language plpgsql security definer set search_path = public as $$
declare x casos_padrao;
begin
  select * into x from casos_padrao where id = c for update;
  if x.id is null then raise exception 'Caso não encontrado.'; end if;
  if x.etapa = 'encerrado' then raise exception 'Este caso já foi encerrado.'; end if;
  return x;
end $$;

create or replace function notificar_caso(c int, texto text) returns void language plpgsql security definer set search_path = public as $$
declare x casos_padrao;
begin
  perform exigir_socios();
  x := caso_travado(c);
  if x.etapa <> 'conversa' then raise exception 'A notificação já foi feita.'; end if;
  update casos_padrao set etapa = 'notificacao', notificado_em = hoje(), corrigir_ate = hoje() + prazo_dias('correcao') where id = c;
  perform registrar_evento(c, 'notificacao', texto);
end $$;

create or replace function decidir_caso(c int, texto text) returns void language plpgsql security definer set search_path = public as $$
declare x casos_padrao;
begin
  perform exigir_socios();
  x := caso_travado(c);
  if x.etapa = 'decisao' then raise exception 'A decisão já foi registrada.'; end if;
  -- repetição dentro do prazo vai direto à decisão
  if x.repeticao_de is null then
    if x.etapa <> 'notificacao' then raise exception 'A decisão vem depois da notificação.'; end if;
    if hoje() <= x.corrigir_ate then raise exception 'A decisão pode ser registrada a partir de %.', to_char(x.corrigir_ate + 1, 'DD/MM'); end if;
  end if;
  update casos_padrao set etapa = 'decisao' where id = c;
  perform registrar_evento(c, 'decisao', texto);
end $$;

create or replace function encerrar_caso(c int, texto text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_socios();
  perform caso_travado(c);
  update casos_padrao set etapa = 'encerrado', encerrado_em = hoje() where id = c;
  perform registrar_evento(c, 'encerramento', texto);
end $$;

create or replace function responder_caso(c int, texto text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from casos_padrao x where x.id = c and x.pessoa_id = eu()) then raise exception 'Você só responde a um caso seu.'; end if;
  perform registrar_evento(c, 'resposta', texto);
end $$;

/* ---------------- Disponibilidade acordada ---------------- */
create table if not exists disponibilidade_propostas (
  id serial primary key,
  pessoa_id text not null references pessoas(id),
  anterior text,
  novo text not null,
  vigencia date not null,
  proposta_por text not null references pessoas(id),
  resposta text check (resposta in ('aceito', 'nao_aceito')),
  respondida_por text references pessoas(id),
  respondida_em date);

create or replace function disponibilidade_vigente(pessoa text, d date) returns text language plpgsql stable security definer set search_path = public as $$
declare r text;
begin
  select x.novo into r from disponibilidade_propostas x
   where x.pessoa_id = disponibilidade_vigente.pessoa and x.resposta = 'aceito' and greatest(x.vigencia, x.respondida_em) <= d order by x.id desc limit 1;
  return coalesce(r, (select p.disponibilidade from pessoas p where p.id = disponibilidade_vigente.pessoa));
end $$;

create or replace function propor_disponibilidade(pessoa text, novo text, vigencia date) returns int language plpgsql security definer set search_path = public as $$
declare q pessoas; id_novo int;
begin
  select * into q from pessoas p where p.id = propor_disponibilidade.pessoa and p.ativo for update;
  if eu() is distinct from pessoa and not socio_autorizado() then raise exception 'Só o próprio profissional ou os sócios propõem.'; end if;
  if q.id is null or q.vinculo <> 'parceiro' then raise exception 'Só os sócios e o profissional-parceiro combinam disponibilidade.'; end if;
  if coalesce(trim(novo), '') = '' then raise exception 'Escreva a disponibilidade.'; end if;
  if vigencia is null or vigencia < hoje() + prazo_dias('disponibilidade') then raise exception 'A mudança precisa de pelo menos % dias de antecedência.', prazo_dias('disponibilidade'); end if;
  if exists (select 1 from disponibilidade_propostas x where x.pessoa_id = q.id and x.resposta is null) then raise exception 'Já existe uma proposta aberta.'; end if;
  insert into disponibilidade_propostas (pessoa_id, anterior, novo, vigencia, proposta_por)
  values (q.id, disponibilidade_vigente(q.id, hoje()), trim(novo), propor_disponibilidade.vigencia, eu()) returning id into id_novo;
  if eu() <> q.id then perform notificar(q.id, 'disp:' || id_novo, 'Proposta de mudança de disponibilidade', 'Abra o app para responder.'); end if;
  return id_novo;
end $$;

create or replace function responder_disponibilidade(p int, resposta text) returns void language plpgsql security definer set search_path = public as $$
declare x disponibilidade_propostas; pode boolean;
begin
  select * into x from disponibilidade_propostas y where y.id = p for update;
  if x.id is null then raise exception 'Proposta não encontrada.'; end if;
  -- proposta dos sócios é respondida pelo profissional; a do profissional, por um sócio
  pode := case when x.proposta_por = x.pessoa_id then socio_autorizado() and eu() <> x.pessoa_id else eu() = x.pessoa_id end;
  if not coalesce(pode, false) then raise exception 'Quem responde é a outra parte.'; end if;
  if responder_disponibilidade.resposta not in ('aceito', 'nao_aceito') then raise exception 'Resposta inválida.'; end if;
  if x.resposta = responder_disponibilidade.resposta then return; end if;
  if x.resposta is not null then raise exception 'Esta proposta já foi respondida.'; end if;
  update disponibilidade_propostas set resposta = responder_disponibilidade.resposta, respondida_por = eu(), respondida_em = hoje() where id = p;
end $$;

-- Depois de cadastrada, a disponibilidade do parceiro só muda por proposta aceita (o dono do banco continua podendo corrigir)
create or replace function proteger_disponibilidade() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' and old.vinculo = 'parceiro' and coalesce(old.disponibilidade, '') <> ''
     and new.disponibilidade is distinct from old.disponibilidade then
    raise exception 'Para mudar a disponibilidade, envie uma proposta.';
  end if;
  return new;
end $$;
drop trigger if exists proteger_disponibilidade on pessoas;
create trigger proteger_disponibilidade before update on pessoas for each row execute function proteger_disponibilidade();

/* ---------------- Leitura ---------------- */
alter table casos_padrao enable row level security;
alter table caso_eventos enable row level security;
alter table disponibilidade_propostas enable row level security;
drop policy if exists ler on casos_padrao;
create policy ler on casos_padrao for select to authenticated using (pessoa_id = (select eu()) or (select socio_autorizado()));
drop policy if exists ler on caso_eventos;
create policy ler on caso_eventos for select to authenticated using (exists (
  select 1 from casos_padrao c where c.id = caso_id and (c.pessoa_id = (select eu()) or (select socio_autorizado()))));
drop policy if exists ler on disponibilidade_propostas;
create policy ler on disponibilidade_propostas for select to authenticated using (pessoa_id = (select eu()) or (select socio_autorizado()));

/* ---------------- Permissões ---------------- */
revoke execute on function evento_imutavel(), exigir_socios(), registrar_evento(int, text, text), caso_travado(int), proteger_disponibilidade(),
  abrir_caso(text, text, text), notificar_caso(int, text), decidir_caso(int, text), encerrar_caso(int, text), responder_caso(int, text),
  disponibilidade_vigente(text, date), propor_disponibilidade(text, text, date), responder_disponibilidade(int, text) from public, anon, authenticated;
grant execute on function abrir_caso(text, text, text), notificar_caso(int, text), decidir_caso(int, text), encerrar_caso(int, text), responder_caso(int, text),
  propor_disponibilidade(text, text, date), responder_disponibilidade(int, text) to authenticated;
