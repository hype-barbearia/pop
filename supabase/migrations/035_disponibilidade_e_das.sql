-- Hype POP · 035 · "Estou disponível" e comprovante do DAS publicado pela gestão
-- A fila guarda só a ordem de agora: pessoa, dia e número. Sem horário e sem histórico; pausar apaga a linha.
-- O app guarda o comprovante do DAS; não paga nem retém nada.

/* ---------------- 1. Fila de disponibilidade ---------------- */
create sequence if not exists fila_ordem;
create table if not exists fila_atendimento (pessoa_id text primary key references pessoas(id), dia date not null, ordem bigint not null);
-- Só avisa o app de que a fila mudou: nenhum dado de pessoa vai para o tempo real
create table if not exists fila_sinal (id int primary key check (id = 1), versao int not null default 0);
insert into fila_sinal (id) values (1) on conflict do nothing;
alter table fila_atendimento enable row level security; -- sem regra de leitura: só as funções
alter table fila_sinal enable row level security;
drop policy if exists ler on fila_sinal;
create policy ler on fila_sinal for select to authenticated using ((select sou_membro()));

create or replace function atende_na_cadeira() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from pessoas where id = eu() and ativo and papel = 'barbeiro' and vinculo in ('parceiro', 'socio')) $$;
create or replace function sinalizar_fila() returns void language sql security definer set search_path = public as
$$ update fila_sinal set versao = versao + 1 where id = 1 $$;

create or replace function declarar_disponivel() returns void language plpgsql security definer set search_path = public as $$
begin
  if not atende_na_cadeira() then raise exception 'A fila é de quem atende na cadeira.'; end if;
  delete from fila_atendimento where pessoa_id = eu() and dia <> hoje();
  -- toque duplo: quem já está na fila de hoje mantém o lugar
  insert into fila_atendimento (pessoa_id, dia, ordem) values (eu(), hoje(), nextval('fila_ordem')) on conflict (pessoa_id) do nothing;
  if found then perform sinalizar_fila(); end if;
end $$;

create or replace function pausar_disponibilidade() returns void language plpgsql security definer set search_path = public as $$
begin
  delete from fila_atendimento where pessoa_id = eu();
  if found then perform sinalizar_fila(); end if;
end $$;

create or replace function minha_disponibilidade() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from fila_atendimento where pessoa_id = eu() and dia = hoje()) $$;

create or replace function ver_fila() returns table(posicao int, pessoa_id text, nome text) language plpgsql stable security definer set search_path = public as $$
begin
  if not (e_clt(eu()) and not sou_spa() or socio_autorizado()) then raise exception 'A fila é vista pela recepção e pelos sócios.'; end if;
  return query select (row_number() over (order by f.ordem))::int, p.id, p.nome from fila_atendimento f join pessoas p on p.id = f.pessoa_id
    where f.dia = hoje() and p.ativo order by f.ordem;
end $$;

create or replace function limpar_fila() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from fila_atendimento where dia <> hoje(); get diagnostics n = row_count;
  if n > 0 then perform sinalizar_fila(); end if;
  return n;
end $$;

select cron.unschedule(jobid) from cron.job where jobname = 'hype_pop_fila';
select cron.schedule('hype_pop_fila', '5 3 * * *', $$ select public.limpar_fila() $$);
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'fila_sinal') then
    alter publication supabase_realtime add table fila_sinal;
  end if;
end $$;

/* ---------------- 2. Comprovante do DAS ---------------- */
alter table documentos_fiscais add column if not exists origem text not null default 'profissional';
alter table documentos_fiscais drop constraint if exists documentos_fiscais_origem_check;
alter table documentos_fiscais add constraint documentos_fiscais_origem_check check (origem in ('profissional', 'gestao'));
alter table documentos_fiscais drop constraint if exists documentos_fiscais_status_check;
alter table documentos_fiscais add constraint documentos_fiscais_status_check check (status in ('enviada', 'aceita', 'recusada', 'disponivel', 'retirada'));

create or replace function gestao_fiscal() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce(sou_gestor() or socio_autorizado(), false) $$;
-- O destinatário abre o arquivo da pasta do DAS só enquanto há um registro não retirado apontando para ele
create or replace function das_visivel(caminho text) returns boolean language sql stable security definer set search_path = public as $$
  select case when split_part(caminho, '/', 2) = 'das' then exists (select 1 from documentos_fiscais f where f.arquivo_path = caminho and f.status <> 'retirada')
    else not exists (select 1 from documentos_fiscais f where f.arquivo_path = caminho and f.origem = 'gestao' and f.status = 'retirada') end $$;

drop policy if exists ler on documentos_fiscais;
create policy ler on documentos_fiscais for select to authenticated using (
  (select gestao_fiscal()) or (pessoa_id = (select eu()) and not (origem = 'gestao' and status = 'retirada')));
drop policy if exists documentos_ler on storage.objects;
create policy documentos_ler on storage.objects for select to authenticated using (
  bucket_id = 'documentos' and ((select gestao_fiscal()) or ((storage.foldername(name))[1] = (select eu()) and das_visivel(name))));
drop policy if exists documentos_enviar on storage.objects;
create policy documentos_enviar on storage.objects for insert to authenticated with check (
  bucket_id = 'documentos' and ((storage.foldername(name))[1] = (select eu())
    or ((select sou_gestor()) and (storage.foldername(name))[2] = 'das' and vinculo_de((storage.foldername(name))[1]) = 'parceiro')));

create or replace function publicar_das(pessoa text, competencia date, arquivo text) returns int language plpgsql security definer set search_path = public as $$
declare novo int; mes date := date_trunc('month', competencia)::date;
begin
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios publicam o comprovante.'; end if;
  perform 1 from pessoas p where p.id = publicar_das.pessoa and p.ativo and p.vinculo = 'parceiro' for update;
  if not found then raise exception 'O comprovante é só de profissional-parceiro ativo.'; end if;
  if arquivo is null or split_part(arquivo, '/', 1) <> pessoa or split_part(arquivo, '/', 2) <> 'das'
     or not exists (select 1 from storage.objects o where o.bucket_id = 'documentos' and o.name = arquivo)
     or exists (select 1 from documentos_fiscais f where f.arquivo_path = arquivo) then raise exception 'Arquivo inválido.'; end if;
  -- o anterior do mesmo mês fica guardado para a gestão e sai da visão do profissional
  update documentos_fiscais f set status = 'retirada', obs = 'Substituído', revisado_por = eu(), revisado_em = now()
   where f.pessoa_id = publicar_das.pessoa and f.competencia = mes and f.tipo = 'das' and f.origem = 'gestao' and f.status = 'disponivel';
  insert into documentos_fiscais (pessoa_id, competencia, tipo, arquivo_path, status, origem)
  values (pessoa, mes, 'das', arquivo, 'disponivel', 'gestao') returning id into novo;
  perform notificar(pessoa, 'daspub:' || novo, 'Comprovante do DAS de ' || to_char(mes, 'MM/YYYY') || ' disponível', 'Abra o Perfil para ver.');
  return novo;
end $$;

create or replace function retirar_das(doc int, motivo text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios retiram o comprovante.'; end if;
  if coalesce(trim(motivo), '') = '' then raise exception 'Escreva o motivo.'; end if;
  update documentos_fiscais set status = 'retirada', obs = trim(motivo), revisado_por = eu(), revisado_em = now() where id = doc and origem = 'gestao';
  if not found then raise exception 'Comprovante não encontrado.'; end if;
end $$;

create or replace function revisar_documento(doc integer, resultado text, nota text default null) returns void
language plpgsql security definer set search_path = public as $$
declare d documentos_fiscais;
begin
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios conferem notas fiscais.'; end if;
  if resultado not in ('aceita','recusada') then raise exception 'Resultado inválido.'; end if;
  if resultado = 'recusada' and coalesce(trim(nota), '') = '' then raise exception 'Explique o motivo da recusa.'; end if;
  if exists (select 1 from documentos_fiscais f where f.id = doc and f.origem = 'gestao') then raise exception 'O comprovante publicado pela gestão não é conferido como nota.'; end if;
  update documentos_fiscais set status = resultado, obs = nota, revisado_por = eu(), revisado_em = now() where id = doc returning * into d;
  perform notificar(d.pessoa_id, 'docrev:' || doc || ':' || resultado,
    case when resultado = 'aceita' then 'Documento aceito: ' else 'Documento recusado: ' end ||
    case when d.tipo = 'nfse' then 'nota de ' || nf_rotulo(d.competencia) else 'DAS de ' || to_char(d.competencia, 'MM/YYYY') end,
    coalesce(nota, 'Tudo certo.'));
end $$;

/* ---------------- Permissões ---------------- */
revoke all on sequence fila_ordem from anon, authenticated;
revoke execute on function atende_na_cadeira(), sinalizar_fila(), limpar_fila(), declarar_disponivel(), pausar_disponibilidade(), minha_disponibilidade(), ver_fila(),
  gestao_fiscal(), das_visivel(text), publicar_das(text, date, text), retirar_das(int, text) from public, anon, authenticated;
grant execute on function declarar_disponivel(), pausar_disponibilidade(), minha_disponibilidade(), ver_fila(), publicar_das(text, date, text), retirar_das(int, text) to authenticated;
-- Entram nas regras de acesso, que rodam com o login da pessoa
grant execute on function gestao_fiscal(), das_visivel(text) to authenticated;
