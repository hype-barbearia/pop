-- Hype POP · 028 · foto da estação sem horário, acesso às fotos e resposta do profissional
-- 1. A foto da bancada sai do checklist: fica só com a data, sem prazo, conferência nem "refazer".
-- 2. Arquivos do balde "fotos": cada um vê o que já pode ver no app (antes, a equipe toda lia tudo).
-- 3. Quem recebeu um elogio ou uma reclamação de cliente pode responder.

/* ---------------- 1. Foto da estação ----------------
   Sem coluna de horário, de propósito: a foto não pode virar registro de saída. Fora do tempo real pelo mesmo motivo. */
create table if not exists fotos_estacao (
  id uuid primary key default gen_random_uuid(),
  pessoa_id text not null references pessoas(id),
  tipo text not null check (tipo in ('bancada')),
  data date not null default hoje(),
  foto_path text not null,
  constraint fotos_estacao_dia unique (pessoa_id, tipo, data));
alter table fotos_estacao enable row level security;
drop policy if exists ler on fotos_estacao;
create policy ler on fotos_estacao for select to authenticated using (pessoa_id = (select eu()) or (select socio_autorizado()));

create or replace function registrar_foto_estacao(tipo text, foto text) returns void language plpgsql security definer set search_path = public as $$
declare quem pessoas;
begin
  select * into quem from pessoas where id = eu();
  if quem.id is null then raise exception 'Acesso só para a equipe da Hype.'; end if;
  if quem.papel <> 'barbeiro' or quem.vinculo not in ('parceiro', 'socio') then raise exception 'A foto da estação é só de quem atende na cadeira.'; end if;
  if registrar_foto_estacao.tipo is distinct from 'bancada' then raise exception 'Tipo inválido.'; end if;
  -- estacao/<pessoa>/<identificador sorteado>.jpg: o nome do arquivo também não pode levar horário
  if foto is null or cardinality(string_to_array(foto, '/')) <> 3 or split_part(foto, '/', 1) <> 'estacao' or split_part(foto, '/', 2) <> quem.id
     or split_part(foto, '/', 3) !~ '^[0-9a-f-]+\.jpg$' then raise exception 'Arquivo inválido.'; end if;
  insert into fotos_estacao (pessoa_id, tipo, foto_path) values (quem.id, registrar_foto_estacao.tipo, foto)
  on conflict on constraint fotos_estacao_dia do update set foto_path = excluded.foto_path;
end $$;

/* ---------------- 2. Arquivos do balde "fotos" ----------------
   Caminhos do app: <data>/<execução>/…, <data>/ocorrencias/…, ref/… e estacao/<pessoa>/… */
drop policy if exists fotos_ler on storage.objects;
create policy fotos_ler on storage.objects for select to authenticated using (
  bucket_id = 'fotos' and (select sou_membro()) and (
    owner_id = (select auth.uid())::text
    or (storage.foldername(name))[1] = 'ref'
    or ((storage.foldername(name))[1] = 'estacao' and ((storage.foldername(name))[2] = (select eu()) or (select socio_autorizado())))
    -- o case garante que só se converte para uuid o que tem formato de uuid
    or case when (storage.foldername(name))[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         then pode_ver_execucao(((storage.foldername(name))[2])::uuid) else false end
    -- a consulta passa pela regra de leitura de ocorrencias: só conta a que a pessoa vê
    or ('ocorrencias' = any(storage.foldername(name)) and exists (select 1 from ocorrencias o where o.foto_path = objects.name))));
-- Na pasta da estação, cada um só envia para a sua
drop policy if exists fotos_enviar on storage.objects;
create policy fotos_enviar on storage.objects for insert to authenticated with check (
  bucket_id = 'fotos' and (select sou_membro())
  and ((storage.foldername(name))[1] is distinct from 'estacao' or (storage.foldername(name))[2] = (select eu())));

/* ---------------- 3. Resposta a elogio ou reclamação de cliente ---------------- */
create or replace function responder_registro(oc int, texto text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from ocorrencias o where o.id = oc and o.pessoa_id = eu() and o.origem like 'Cliente ·%') then
    raise exception 'Você só responde a registros de clientes sobre você.';
  end if;
  if coalesce(trim(texto), '') = '' then raise exception 'Escreva a resposta.'; end if;
  insert into ocorrencia_acoes (ocorrencia_id, por, texto) values (oc, eu(), trim(texto));
end $$;

/* ---------------- Retenção: 90 dias, como os arquivos ---------------- */
create or replace function limpar_registros_tecnicos() returns jsonb
language plpgsql security definer set search_path = public, cron as $$
declare a int; b int; c int; f int;
begin
  delete from cron.job_run_details where end_time < now() - interval '14 days'; get diagnostics a = row_count;
  delete from notificacoes where (enviado_em is not null and enviado_em < now() - interval '60 days') or (enviado_em is null and criado_em < now() - interval '7 days');
  get diagnostics b = row_count;
  delete from erros_app where em < now() - interval '180 days'; get diagnostics c = row_count;
  delete from fotos_estacao where data < hoje() - 90; get diagnostics f = row_count;
  return jsonb_build_object('agendador', a, 'avisos', b, 'erros', c, 'fotos_estacao', f);
end $$;

/* ---------------- Permissões ---------------- */
revoke execute on function registrar_foto_estacao(text, text), responder_registro(int, text) from public, anon;
grant execute on function registrar_foto_estacao(text, text), responder_registro(int, text) to authenticated;
