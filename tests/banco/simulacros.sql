-- Hype POP · testes · o que o Supabase já entrega pronto e as migrações esperam encontrar.
-- Só o necessário para as migrações e as funções rodarem; nada aqui vai para a produção.

/* ---------------- Papéis (globais do servidor: podem já existir, até criados agora por outro teste) ---------------- */
do $$ declare p text; begin
  foreach p in array array['anon', 'authenticated', 'service_role'] loop
    begin
      if not exists (select 1 from pg_roles where rolname = p) then execute format('create role %I nologin', p); end if;
    exception when duplicate_object or unique_violation then null;
    end;
  end loop;
end $$;

-- Como no Supabase: tudo que nasce em public já vem liberado; quem restringe são as migrações e a RLS
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

/* ---------------- auth ---------------- */
create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, last_sign_in_at timestamptz);
create function auth.jwt() returns jsonb language sql stable as
$$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as
$$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;

/* ---------------- storage ---------------- */
create schema storage;
grant usage on schema storage to anon, authenticated, service_role;
create table storage.buckets (
  id text primary key, name text not null unique, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[], created_at timestamptz default now());
create table storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text,
  owner_id text, metadata jsonb, created_at timestamptz default now(), unique (bucket_id, name));
alter table storage.objects enable row level security;
grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
create function storage.foldername(name text) returns text[] language sql immutable as
$$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;

/* ---------------- cron: guarda as tarefas, nunca executa ---------------- */
create schema cron;
create table cron.job (jobid bigserial primary key, jobname text unique, schedule text not null, command text not null, active boolean not null default true);
create table cron.job_run_details (
  runid bigserial primary key, jobid bigint, status text, return_message text, start_time timestamptz, end_time timestamptz);
create function cron.schedule(job_name text, schedule text, command text) returns bigint language sql as $$
  insert into cron.job (jobname, schedule, command) values (job_name, schedule, command)
  on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid $$;
create function cron.unschedule(job_id bigint) returns boolean language sql as
$$ with x as (delete from cron.job where jobid = job_id returning 1) select exists (select 1 from x) $$;

/* ---------------- net: guarda os pedidos, nunca sai para a internet ---------------- */
create schema net;
create table net.http_request_queue (id bigserial primary key, url text not null, headers jsonb, body jsonb, criado_em timestamptz default now());
create table net._http_response (id bigint, status_code int, created timestamptz not null default now());
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000)
returns bigint language sql as
$$ insert into net.http_request_queue (url, headers, body) values (url, headers, body) returning id $$;

/* ---------------- Tempo real ---------------- */
create publication supabase_realtime;

/* ---------------- Proteção automática do Supabase ----------------
   A 016 já revoga rls_auto_enable(), que o repositório só cria na 025 (e só se faltar): no Supabase ela vem pronta. */
create function public.rls_auto_enable() returns event_trigger language plpgsql security definer set search_path to 'pg_catalog' as $$
declare cmd record;
begin
  for cmd in select * from pg_event_trigger_ddl_commands()
    where command_tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO') and object_type in ('table', 'partitioned table') and schema_name = 'public'
  loop
    execute format('alter table if exists %s enable row level security', cmd.objid::regclass);
  end loop;
end $$;
create event trigger ensure_rls on ddl_command_end execute function public.rls_auto_enable();
