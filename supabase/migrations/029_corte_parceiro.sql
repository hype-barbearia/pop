-- Hype POP · 029 · corte dos controles de parceiros
-- Rodar depois de supabase/cortes/entrega-1.sql (vínculos e responsáveis deste ambiente).
-- 1. Cada execução sabe se é acompanhada (acompanha). Só CLT recebe rotina; sócio, só reunião.
-- 2. O que era de parceiro fica gravado, mas sai das telas, dos avisos e dos relatórios, e não aceita mais ação (HP001).
-- 3. Rotinas de chegada, grades e bancada dos barbeiros ficam descontinuadas; grades e limpeza final passam à equipe CLT.
-- Nenhuma execução, item, cobrança ou ocorrência é apagada.

/* ---------------- 0. Só roda com tudo confirmado ---------------- */
do $$
declare quem text; janelas text;
begin
  select string_agg(nome, ', ' order by ordem) into quem from pessoas where ativo and vinculo = 'a_confirmar';
  select string_agg(v.falta, ', ' order by v.falta) into janelas from (
    select j.rotina_id || ' ' || to_char(j.inicio, 'HH24:MI') falta from rotina_janelas j left join pessoas p on p.id = j.responsavel
     where j.rotina_id in ('GAB', 'GFE', 'LIM') and j.ativo and (p.id is null or not p.ativo or p.vinculo <> 'clt')
    union all
    select r || ' (sem horário ativo)' from unnest(array['GAB', 'GFE', 'LIM']) r
     where not exists (select 1 from rotina_janelas j where j.rotina_id = r and j.ativo)) v;
  if quem is not null or janelas is not null then
    raise exception 'O corte não rodou. %', concat_ws(' ', 'Vínculo a confirmar: ' || quem || '.', 'Falta responsável CLT em: ' || janelas || '.');
  end if;
end $$;

/* ---------------- 1. Quem é acompanhado ---------------- */
alter table execucoes add column if not exists acompanha boolean not null default false;
update execucoes set acompanha = pode_receber_rotina(pessoa_id, rotina_id);

create or replace function recusar_descontinuada() returns void language plpgsql set search_path = public as $$
begin
  raise exception 'Esta ação saiu do app e não foi registrada.' using errcode = 'HP001';
end $$;

-- Ponto único de geração: vale para gerar_dia, agendamento, ausência e qualquer rotina criada depois
create or replace function marcar_acompanhamento() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.pessoa_id = old.pessoa_id then return new; end if;
  -- o que não era acompanhado não passa para outra pessoa
  if tg_op = 'UPDATE' and not old.acompanha then perform recusar_descontinuada(); end if;
  if not pode_receber_rotina(new.pessoa_id, new.rotina_id) then
    if tg_op = 'INSERT' then return null; end if; -- gerar_dia segue para a próxima pessoa
    raise exception 'Quem cobre precisa ser da equipe CLT.';
  end if;
  new.acompanha := true;
  return new;
end $$;
drop trigger if exists marcar_acompanhamento on execucoes;
create trigger marcar_acompanhamento before insert or update of pessoa_id on execucoes for each row execute function marcar_acompanhamento();

-- Ação em execução não acompanhada, de quem virou parceiro, ou feita por parceiro (inclusive app antigo e fila sem internet)
create or replace function exigir_rotina(e uuid) returns void language plpgsql stable security definer set search_path = public as $$
begin
  if vinculo_de(eu()) = 'parceiro' or exists (select 1 from execucoes x where x.id = e and (not x.acompanha or vinculo_de(x.pessoa_id) = 'parceiro')) then perform recusar_descontinuada(); end if;
end $$;

create or replace function recusar_parceiro(p text) returns void language plpgsql stable security definer set search_path = public as $$
begin
  if vinculo_de(p) = 'parceiro' then raise exception 'Use o registro de cliente. Padrão do parceiro é tratado com os sócios.'; end if;
end $$;

create or replace function pode_cobrir(p text) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from pessoas x where x.id = pode_cobrir.p and x.vinculo = 'clt' and x.ativo) $$;

/* ---------------- 2. Rotinas descontinuadas e novas ---------------- */
alter table rotinas add column if not exists descontinuada boolean not null default false;
update rotinas set ativo = false, descontinuada = true where id in ('BIN', 'BIS', 'BIF', 'GRA', 'GRB', 'BFE', 'INF');
update rotina_itens set ativo = false where id in ('REC.i2', 'RON.i9', 'TEC.i2', 'O1T.i1', 'O1T.i3', 'O1T.i4', 'O1Q.i1');
update rotinas set ativo = true where id in ('GAB', 'GFE', 'LIM');

create or replace function proteger_descontinuada() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.descontinuada and (new.ativo or not new.descontinuada) then
    raise exception 'A rotina "%" foi descontinuada e não pode ser reativada.', old.titulo;
  end if;
  return new;
end $$;
drop trigger if exists proteger_descontinuada on rotinas;
create trigger proteger_descontinuada before update on rotinas for each row execute function proteger_descontinuada();

/* ---------------- 3. Turno, folga e rótulo de quem não é CLT ---------------- */
create table if not exists privado.arquivo_turnos (
  pessoa_id text primary key, turno text, folga smallint, rotulo text, arquivado_em timestamptz not null default now());
insert into privado.arquivo_turnos (pessoa_id, turno, folga, rotulo)
select id, turno, folga, rotulo from pessoas where vinculo <> 'clt' on conflict (pessoa_id) do nothing;
update pessoas set turno = null, folga = null where vinculo <> 'clt';
update pessoas set rotulo = 'Barbeiro parceiro' where vinculo = 'parceiro' and papel = 'barbeiro';

/* ---------------- 4. Ocorrências antigas ---------------- */
alter table ocorrencias add column if not exists historico_parceiro boolean not null default false;
update ocorrencias o set historico_parceiro = true
where o.origem not like 'Cliente ·%' and (vinculo_de(o.pessoa_id) = 'parceiro'
  or exists (select 1 from execucoes x where x.id = o.execucao_id and not x.acompanha));
-- Ocorrência em aberto não pode continuar com prazo para um parceiro: volta a ficar sem responsável
create table if not exists privado.arquivo_responsaveis (
  ocorrencia_id int primary key, responsavel_id text, prazo date, arquivado_em timestamptz not null default now());
insert into privado.arquivo_responsaveis (ocorrencia_id, responsavel_id, prazo)
select id, responsavel_id, prazo from ocorrencias where status <> 'resolvida' and vinculo_de(responsavel_id) = 'parceiro' on conflict (ocorrencia_id) do nothing;
update ocorrencias set responsavel_id = null, prazo = null where status <> 'resolvida' and vinculo_de(responsavel_id) = 'parceiro';

/* ---------------- 5. Avisos antigos sobre o que saiu ----------------
   Continuariam no celular do parceiro ("Checklist atrasado") e no da gerência. */
delete from notificacoes n where n.chave ~ '^(das|dasatr):'
  or exists (select 1 from execucoes x where not x.acompanha and split_part(n.chave, ':', 1) in ('ini', 'atr', 'atrg', 'esc', 'conf', 'ref') and split_part(n.chave, ':', 2) = x.id::text)
  or exists (select 1 from cobrancas c join execucoes x on x.id = c.execucao_id where not x.acompanha and n.chave = 'cob:' || c.id);

/* ---------------- 6. Quem lê o quê ---------------- */
create or replace function pode_ver_execucao(e uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (
     select 1 from execucoes x join rotinas r on r.id = x.rotina_id left join rotina_janelas j on j.id = x.janela_id
     where x.id = e and x.acompanha and (ve_tudo() or (vinculo_de(eu()) is distinct from 'parceiro'
       and (x.pessoa_id = eu() or x.titular_id = eu() or j.substituto = eu() or eu() = any(coalesce(r.junto, '{}')))))) $$;

drop policy if exists ler on ocorrencias;
create policy ler on ocorrencias for select to authenticated using (
  not historico_parceiro and ((select ve_tudo()) or pessoa_id = (select eu()) or criado_por = (select eu()) or responsavel_id = (select eu())));
drop policy if exists ler on ocorrencia_acoes;
create policy ler on ocorrencia_acoes for select to authenticated using (exists (
  select 1 from ocorrencias o where o.id = ocorrencia_acoes.ocorrencia_id and not o.historico_parceiro
    and ((select ve_tudo()) or o.pessoa_id = (select eu()) or o.criado_por = (select eu()) or o.responsavel_id = (select eu()))));
drop policy if exists le_cultura on cultura_registros;
create policy le_cultura on cultura_registros for select to authenticated using (e_clt(pessoa_id) and ((select ve_tudo()) or pessoa_id = (select eu())));
drop policy if exists ler on ausencias;
create policy ler on ausencias for select to authenticated using ((select sou_membro()) and vinculo_de(pessoa_id) is distinct from 'parceiro');
drop policy if exists ler on rotina_agendamentos;
create policy ler on rotina_agendamentos for select to authenticated using ((select sou_membro()) and pode_receber_rotina(pessoa_id, rotina_id));

/* ---------------- 7. Ações de checklist ---------------- */
create or replace function marcar_item(e uuid, item text, feito boolean, nota text default null, foto text default null) returns void
language plpgsql security definer set search_path = public as $$
declare x execucoes; r rotinas; it rotina_itens;
begin
  perform exigir_rotina(e);
  if not pode_executar(e) then raise exception 'Este checklist não é seu.'; end if;
  select * into x from execucoes where id = e;
  if x.concluida_em is not null then raise exception 'Checklist já concluído.'; end if;
  if now() < x.inicio - interval '30 min' then
    raise exception 'Este checklist libera às %.', to_char((x.inicio - interval '30 min') at time zone 'America/Recife', 'HH24:MI');
  end if;
  select * into it from rotina_itens where id = item and rotina_id = x.rotina_id;
  if it.id is null then raise exception 'Item inválido.'; end if;
  if feito and it.foto and foto is null then raise exception 'Este item precisa de foto.'; end if;
  if not feito and coalesce(trim(nota), '') = '' then raise exception 'Explique o motivo.'; end if;
  insert into execucao_itens (execucao_id, item_id, ok, marcado_em, foto_path, obs, por)
  values (e, item, feito, now(), foto, nota, eu())
  on conflict (execucao_id, item_id) do update set ok = excluded.ok, marcado_em = excluded.marcado_em, foto_path = excluded.foto_path, obs = excluded.obs, por = excluded.por;
  if not feito then
    select * into r from rotinas where id = x.rotina_id;
    insert into ocorrencias (data, pessoa_id, origem, execucao_id, pop_id, titulo, descricao, criado_por)
    values (x.data, case when r.tipo = 'ronda' then null else x.pessoa_id end,
      case when r.tipo = 'ronda' then 'Ronda da gerente' else 'Checklist' end, e, r.pop_id,
      it.texto || case when r.tipo = 'ronda' then ': não conforme' else ': não feito' end, nota, eu());
  end if;
end $$;

create or replace function desmarcar_item(e uuid, item text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_rotina(e);
  if not pode_executar(e) then raise exception 'Este checklist não é seu.'; end if;
  if (select concluida_em from execucoes where id = e) is not null then raise exception 'Checklist já concluído.'; end if;
  delete from execucao_itens where execucao_id = e and item_id = item;
end $$;

create or replace function concluir(e uuid) returns void language plpgsql security definer set search_path = public as $$
declare faltam int; nc boolean; amostra numeric;
begin
  perform exigir_rotina(e);
  if not pode_executar(e) then raise exception 'Este checklist não é seu.'; end if;
  select count(*) into faltam from rotina_itens i join execucoes x on x.rotina_id = i.rotina_id
   where x.id = e and i.ativo and not exists (select 1 from execucao_itens ei where ei.execucao_id = e and ei.item_id = i.id);
  if faltam > 0 then raise exception 'Faltam % itens.', faltam; end if;
  nc := exists (select 1 from execucao_itens where execucao_id = e and not ok);
  amostra := coalesce((select conferir_amostra from regras where id = 1), 1);
  update execucoes set concluida_em = now(), refazer_em = null, refazer_obs = null,
    sorteada = case when refazer_em is not null or nc then true else coalesce(sorteada, random() < amostra) end
  where id = e and concluida_em is null;
end $$;

create or replace function conferir(e uuid, resultado text, nota text default null) returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_rotina(e);
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios conferem.'; end if;
  if resultado not in ('ok','ressalva','refazer') then raise exception 'Resultado inválido.'; end if;
  if resultado <> 'ok' and coalesce(trim(nota), '') = '' then raise exception 'Escreva a observação.'; end if;
  if resultado = 'refazer' then
    update execucoes set concluida_em = null, refazer_em = now(), refazer_obs = nota, conferido_em = null, conferido_resultado = null where id = e;
    delete from execucao_itens where execucao_id = e and foto_path is not null;
  else
    update execucoes set conferido_em = now(), conferido_resultado = resultado, conferido_obs = nota, conferido_por = eu() where id = e and concluida_em is not null;
  end if;
end $$;

create or replace function cobrar(e uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_rotina(e);
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios cobram.'; end if;
  insert into cobrancas (execucao_id, por) values (e, eu());
end $$;

create or replace function anotar_reuniao(e uuid, texto text) returns void language plpgsql security definer set search_path = public as $$
declare x execucoes; r rotinas;
begin
  perform exigir_rotina(e);
  select * into x from execucoes where id = e;
  if x.id is null then raise exception 'Reunião não encontrada.'; end if;
  select * into r from rotinas where id = x.rotina_id;
  if r.tipo <> 'reuniao' then raise exception 'Só reuniões têm combinados.'; end if;
  if not (x.pessoa_id = eu() or eu() = any(coalesce(r.junto, '{}')) or sou_gestor()) then raise exception 'Só quem conduz a reunião ou a gestão anota os combinados.'; end if;
  update execucoes set notas = nullif(trim(texto), '') where id = e;
end $$;

create or replace function assumir_rotina(e uuid) returns void language plpgsql security definer set search_path = public as $$
declare x execucoes;
begin
  perform exigir_rotina(e);
  -- a trava faz o segundo aparelho esperar o primeiro e enxergar o resultado dele
  select * into x from execucoes where id = e for update;
  if x.id is null then raise exception 'Checklist não encontrado.'; end if;
  if x.pessoa_id = eu() then return; end if;
  if x.concluida_em is not null then raise exception 'Checklist já concluído.'; end if;
  if not pode_assumir(e) then raise exception 'Seu acesso não está autorizado a cobrir este checklist.'; end if;
  if exists (select 1 from execucoes y where y.data = x.data and y.janela_id = x.janela_id and y.pessoa_id = eu()) then
    raise exception 'Você já tem este checklist neste horário.';
  end if;
  update execucoes set titular_id = coalesce(titular_id, pessoa_id), pessoa_id = eu() where id = e;
end $$;

/* ---------------- 8. Agenda, ausência e substituição ---------------- */
create or replace function agendar(rotina text, data date, inicio time, prazo time, pessoa text, obs text default null) returns int
language plpgsql security definer set search_path = public as $$
declare a rotina_agendamentos;
begin
  if not sou_socio() then raise exception 'Só os sócios agendam.'; end if;
  if prazo <= inicio then raise exception 'O prazo precisa ser depois do início.'; end if;
  if not pode_receber_rotina(pessoa, rotina) then raise exception 'Escolha alguém da equipe CLT ou, em reunião, um sócio.'; end if;
  insert into rotina_agendamentos (rotina_id, data, inicio, prazo, pessoa_id, obs, criado_por)
  values (rotina, data, inicio, prazo, pessoa, nullif(trim(obs), ''), eu()) returning * into a;
  if a.data <= hoje() then perform gerar_agendamento(a); perform ajustar_rondas(a.data); end if;
  return a.id;
end $$;

create or replace function desagendar(ag int) returns void language plpgsql security definer set search_path = public as $$
begin
  if not sou_socio() then raise exception 'Só os sócios mexem na agenda.'; end if;
  if exists (select 1 from execucoes x where x.agendamento_id = ag and not x.acompanha) then perform recusar_descontinuada(); end if;
  if exists (select 1 from execucoes x where x.agendamento_id = ag and (x.concluida_em is not null or exists (select 1 from execucao_itens i where i.execucao_id = x.id))) then
    raise exception 'Este checklist já começou e não pode ser desmarcado.';
  end if;
  delete from rotina_agendamentos where id = ag;
end $$;

-- Substituto que não é da equipe CLT não vale: o horário cai no substituto da rotina, ou fica sem execução
create or replace function quem_faz(p text, d date, ignora_folga boolean) returns text language plpgsql stable security definer set search_path = public as $$
declare a ausencias; f smallint;
begin
  if p is null then return null; end if;
  select * into a from ausencias where pessoa_id = p and d between inicio and fim order by id desc limit 1;
  if a.id is not null then return case when pode_cobrir(a.substituto) then a.substituto end; end if;
  select folga into f from pessoas where id = p and ativo;
  if not found then return null; end if;
  if not ignora_folga and f = extract(dow from d) then return null; end if;
  return p;
end $$;

create or replace function registrar_ausencia(pessoa text, de date, ate date, motivo text, substituto text default null) returns void
language plpgsql security definer set search_path = public as $$
declare x execucoes; explicito text := nullif(substituto, ''); novo text;
begin
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios registram ausência.'; end if;
  if not e_clt(pessoa) then raise exception 'Ausência é só da equipe CLT.'; end if;
  if explicito = pessoa then raise exception 'O substituto precisa ser outra pessoa.'; end if;
  if explicito is not null and not pode_cobrir(explicito) then raise exception 'Quem cobre precisa ser da equipe CLT.'; end if;
  insert into ausencias (pessoa_id, inicio, fim, motivo, substituto, por) values (pessoa, de, ate, motivo, explicito, eu());
  -- Checklists já criados e ainda não começados: substituto escolhido, depois o do horário, ou saem do dia
  for x in select * from execucoes e where e.pessoa_id = pessoa and e.acompanha and e.data between de and ate and e.concluida_em is null
           and not exists (select 1 from execucao_itens i where i.execucao_id = e.id) for update loop
    novo := explicito;
    if novo is null then
      select quem_faz(j.substituto, x.data, r.ignora_folga) into novo from rotina_janelas j join rotinas r on r.id = j.rotina_id where j.id = x.janela_id;
      if not pode_cobrir(novo) then novo := null; end if;
    end if;
    if novo is not null and not exists (select 1 from execucoes y where y.data = x.data and y.janela_id = x.janela_id and y.pessoa_id = novo) then
      update execucoes set titular_id = nullif(coalesce(titular_id, pessoa_id), novo), pessoa_id = novo where id = x.id;
    else
      delete from execucoes where id = x.id;
    end if;
  end loop;
end $$;

create or replace function fechar_dia(d date, motivo text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios fecham um dia.'; end if;
  insert into dias_fechados (data, motivo, por) values (d, motivo, eu()) on conflict (data) do update set motivo = excluded.motivo;
  delete from execucoes x where x.data = d and x.acompanha and x.concluida_em is null and not exists (select 1 from execucao_itens i where i.execucao_id = x.id);
end $$;

create or replace function substitui_gerente(p text, d date) returns boolean language sql stable security definer set search_path = public as
$$ select pode_cobrir(p) and exists (select 1 from ausencias a join pessoas g on g.id = a.pessoa_id and g.papel = 'gerente'
     where a.substituto = p and d between a.inicio and a.fim) $$;

create or replace function gerentes_do_dia(d date) returns setof text language sql stable security definer set search_path = public as $$
  select id from pessoas g where g.papel = 'gerente' and g.ativo and not exists (select 1 from ausencias a where a.pessoa_id = g.id and d between a.inicio and a.fim)
  union select a.substituto from ausencias a join pessoas g on g.id = a.pessoa_id and g.papel = 'gerente' where d between a.inicio and a.fim and pode_cobrir(a.substituto)
$$;

/* ---------------- 9. Avisos e resumo ---------------- */
create or replace function resumo_do_dia(d date) returns text language plpgsql stable security definer set search_path = public as $$
declare tot int; venc int; ok int; tarde int; nf int; oc int; ron int; ron_ok int; t text;
begin
  select count(*), count(*) filter (where prazo <= now()), count(*) filter (where concluida_em <= prazo),
         count(*) filter (where concluida_em > prazo), count(*) filter (where concluida_em is null and prazo <= now())
    into tot, venc, ok, tarde, nf from execucoes where data = d and acompanha;
  select count(*) into oc from ocorrencias where data = d and not historico_parceiro;
  select count(*), count(*) filter (where concluida_em is not null) into ron, ron_ok from execucoes where data = d and rotina_id = 'RON' and acompanha;
  t := format('Conformidade: %s%% no prazo (%s de %s). Com atraso: %s. Não feitos: %s. Ocorrências: %s. Rondas: %s de %s.',
    case when venc > 0 then round(100.0 * ok / venc) else 100 end, ok, venc, tarde, nf, oc, ron_ok, ron);
  return t;
end $$;

create or replace function gerar_notificacoes() returns int language plpgsql security definer set search_path = public as $$
declare
  d date := hoje(); agora timestamptz := now(); rg regras; x record; g text; s text; n int := 0; txt text;
begin
  select * into rg from regras where id = 1;
  if exists (select 1 from dias_fechados where data = d) then return 0; end if;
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

/* ---------------- 10. Relatórios ---------------- */
create or replace function historico(dias int default 28) returns table(data date, rotina_id text, pessoa_id text, chave text, previstos int, no_prazo int, atraso int, nao_feito int)
language sql stable security definer set search_path = public as $$
  select x.data, x.rotina_id, x.pessoa_id,
    x.rotina_id || '.' || x.pessoa_id || '.' || coalesce(to_char(j.inicio, 'HH24MI'), 'AVULSO'),
    1, (x.concluida_em is not null and x.concluida_em <= x.prazo)::int,
    (x.concluida_em is not null and x.concluida_em > x.prazo)::int, (x.concluida_em is null)::int
  from execucoes x left join rotina_janelas j on j.id = x.janela_id
  where sou_membro() and x.acompanha and x.data < hoje() and x.data >= hoje() - historico.dias
    and x.data > coalesce((select aprendizado_ate from regras where id = 1), date '1900-01-01')
    and (ve_tudo() or (x.pessoa_id = eu() and vinculo_de(eu()) is distinct from 'parceiro'))
$$;

create or replace function relatorio(de date, ate date) returns table(pessoa_id text, rotina_id text, previstos int, no_prazo int, atraso int, nao_feito int, itens_nao int)
language sql stable security definer set search_path = public as $$
  select x.pessoa_id, x.rotina_id, count(*)::int,
    count(*) filter (where x.concluida_em <= x.prazo)::int, count(*) filter (where x.concluida_em > x.prazo)::int,
    count(*) filter (where x.concluida_em is null)::int,
    coalesce(sum((select count(*) from execucao_itens i where i.execucao_id = x.id and not i.ok)), 0)::int
  from execucoes x where ve_tudo() and x.acompanha and x.data between de and least(ate, hoje() - 1)
  group by 1, 2
$$;

create or replace function falhas_itens(dias int default 7) returns table(item_id text, texto text, rotina_id text, rotina text, pop_id text, falhas int, ultima date)
language sql stable security definer set search_path = public as $$
  select i.id, i.texto, r.id, r.titulo, r.pop_id, count(*)::int, max(x.data)
  from execucao_itens ei
    join execucoes x on x.id = ei.execucao_id
    join rotina_itens i on i.id = ei.item_id
    join rotinas r on r.id = x.rotina_id
  where ve_tudo() and x.acompanha and not ei.ok and x.data > hoje() - falhas_itens.dias
  group by i.id, i.texto, r.id, r.titulo, r.pop_id
  order by count(*) desc, max(x.data) desc
  limit 20
$$;

create or replace function falhas_periodo(de date, ate date) returns table(item_id text, texto text, rotina_id text, rotina text, pop_id text, falhas int, ultima date)
language sql stable security definer set search_path = public as $$
  select i.id, i.texto, r.id, r.titulo, r.pop_id, count(*)::int, max(x.data)
  from execucao_itens ei
    join execucoes x on x.id = ei.execucao_id
    join rotina_itens i on i.id = ei.item_id
    join rotinas r on r.id = x.rotina_id
  where ve_tudo() and x.acompanha and not ei.ok and x.data between de and ate
  group by i.id, i.texto, r.id, r.titulo, r.pop_id
  order by count(*) desc, max(x.data) desc
  limit 10
$$;

/* ---------------- 11. Último acesso e atividade do parceiro não aparecem ---------------- */
create or replace function status_equipe() returns table(pessoa_id text, avisos int, ultimo_acesso timestamptz, privacidade timestamptz)
language sql stable security definer set search_path = public, auth as $$
  select p.id,
    (select count(*)::int from push_inscricoes s where s.pessoa_id = p.id),
    case when p.vinculo <> 'parceiro' then (select max(u.last_sign_in_at) from auth.users u where p.email is not null and lower(u.email) = lower(p.email)) end,
    (select max(a.em) from privacidade_aceite a where a.pessoa_id = p.id)
  from pessoas p where ve_tudo() and p.ativo and p.papel <> 'dev'
$$;

-- O erro continua registrado para o suporte, sem dizer de qual parceiro foi
create or replace function registrar_erro(msg text, ctx text default null) returns void language sql security definer set search_path = public as $$
  insert into erros_app (email, pessoa_id, msg, ctx)
  select case when not p.parceira then auth.jwt() ->> 'email' end, case when not p.parceira then eu() end, left(msg, 2000), left(ctx, 2000)
  from (select coalesce(vinculo_de(eu()) = 'parceiro', false) parceira) p
$$;
update erros_app set email = null, pessoa_id = null where vinculo_de(pessoa_id) = 'parceiro';

create or replace function dev_diagnostico() returns jsonb language plpgsql stable security definer set search_path = public, cron, net, auth as $$
begin
  if not sou_dev() then raise exception 'Só o acesso DEV.'; end if;
  return jsonb_build_object(
    'agora', now(),
    'hoje', hoje(),
    'tarefas', (select jsonb_agg(t order by t->>'job') from (
        select jsonb_build_object('job', j.jobname, 'quando', j.schedule, 'ativo', j.active,
          'ultima', (select max(d.start_time) from cron.job_run_details d where d.jobid = j.jobid),
          'ultimo_status', (select d.status from cron.job_run_details d where d.jobid = j.jobid order by d.start_time desc limit 1),
          'falhas_24h', (select count(*) from cron.job_run_details d where d.jobid = j.jobid and d.status = 'failed' and d.start_time > now() - interval '24 hours')) t
        from cron.job j where j.jobname like 'hype_pop%') x),
    'checklists_hoje', (select count(*) from execucoes where data = hoje() and acompanha),
    'concluidos_hoje', (select count(*) from execucoes where data = hoje() and acompanha and concluida_em is not null),
    'avisos', jsonb_build_object(
      'enviados_24h', (select count(*) from notificacoes where enviado_em > now() - interval '24 hours'),
      'pendentes', (select count(*) from notificacoes where enviado_em is null and criado_em > now() - interval '2 hours'),
      'presos', (select count(*) from notificacoes where enviado_em is null and criado_em < now() - interval '15 min' and criado_em > now() - interval '2 hours'),
      'ultimos', (select jsonb_agg(n) from (select pessoa_id, titulo, criado_em, enviado_em from notificacoes
        where vinculo_de(pessoa_id) is distinct from 'parceiro' order by criado_em desc limit 12) n)),
    'envio_http_24h', (select jsonb_agg(h) from (select status_code, count(*) c from net._http_response where created > now() - interval '24 hours' group by 1) h),
    'erros', (select jsonb_agg(e) from (select em, pessoa_id, msg, ctx from erros_app order by em desc limit 20) e),
    'aparelhos', (select jsonb_agg(a) from (select pessoa_id, count(*) n, case when vinculo_de(pessoa_id) is distinct from 'parceiro' then max(criado_em) end ultimo
        from push_inscricoes group by 1) a),
    'acessos', (select jsonb_agg(s) from (select p.id pessoa_id, p.nome, p.papel,
        case when p.vinculo <> 'parceiro' then (select max(u.last_sign_in_at) from auth.users u where lower(u.email) = lower(p.email)) end ultimo_acesso
        from pessoas p where p.ativo order by p.ordem) s));
end $$;

/* ---------------- 12. Cultura e ocorrências ---------------- */
create or replace function registrar_cultura(pessoa text, padrao int, tipo text, nota text default null) returns int
language plpgsql security definer set search_path = public as $$
declare novo int;
begin
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios registram.'; end if;
  if tipo not in ('desvio', 'destaque') then raise exception 'Tipo inválido.'; end if;
  if not exists (select 1 from pessoas p where p.id = pessoa and p.ativo) then raise exception 'Escolha a pessoa.'; end if;
  if not e_clt(pessoa) then raise exception 'Este registro é só sobre a equipe CLT.'; end if;
  if tipo = 'desvio' and coalesce(trim(nota), '') = '' then raise exception 'Escreva o que aconteceu.'; end if;
  insert into cultura_registros (pessoa_id, padrao_id, tipo, nota, por) values (pessoa, padrao, tipo, nullif(trim(nota), ''), eu()) returning id into novo;
  return novo;
end $$;

create or replace function abrir_ocorrencia(titulo text, pessoa text, origem text, descricao text, pop text default null, responsavel text default null, prazo date default null, foto text default null) returns int
language plpgsql security definer set search_path = public as $$
declare novo int; gestor boolean := sou_gestor();
begin
  if not sou_membro() then raise exception 'Acesso só para a equipe da Hype.'; end if;
  perform recusar_parceiro(pessoa);
  perform recusar_parceiro(responsavel);
  insert into ocorrencias (data, pessoa_id, origem, pop_id, titulo, descricao, criado_por, responsavel_id, prazo, foto_path)
  values (hoje(), nullif(pessoa, ''), case when gestor then origem else 'Equipe' end, pop, titulo, descricao, eu(),
          case when gestor then nullif(responsavel, '') end, case when gestor then prazo end, foto) returning id into novo;
  return novo;
end $$;

create or replace function ajustar_ocorrencia(oc int, responsavel text, prazo date) returns void language plpgsql security definer set search_path = public as $$
begin
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios ajustam ocorrências.'; end if;
  if exists (select 1 from ocorrencias o where o.id = oc and o.historico_parceiro) then perform recusar_descontinuada(); end if;
  perform recusar_parceiro(responsavel);
  update ocorrencias set responsavel_id = nullif(responsavel, ''), prazo = ajustar_ocorrencia.prazo where id = oc;
end $$;

create or replace function registrar_acao(oc int, texto text, resolver boolean default false) returns void language plpgsql security definer set search_path = public as $$
begin
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios tratam ocorrências.'; end if;
  if exists (select 1 from ocorrencias o where o.id = oc and o.historico_parceiro) then perform recusar_descontinuada(); end if;
  if coalesce(trim(texto), '') <> '' then insert into ocorrencia_acoes (ocorrencia_id, por, texto) values (oc, eu(), texto); end if;
  update ocorrencias set status = case when resolver then 'resolvida' else 'tratamento' end where id = oc;
end $$;

-- O que o parceiro registra guarda o dia, não a hora (12:00 fixo): a hora mostraria quando ele estava na casa
create or replace function esconder_hora() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if vinculo_de(to_jsonb(new) ->> tg_argv[0]) = 'parceiro' then
    new.em := ((new.em at time zone 'America/Recife')::date + time '12:00') at time zone 'America/Recife';
  end if;
  return new;
end $$;
drop trigger if exists esconder_hora on ocorrencias;
create trigger esconder_hora before insert on ocorrencias for each row execute function esconder_hora('criado_por');
drop trigger if exists esconder_hora on ocorrencia_acoes;
create trigger esconder_hora before insert on ocorrencia_acoes for each row execute function esconder_hora('por');
drop trigger if exists esconder_hora on reposicao;
create trigger esconder_hora before insert on reposicao for each row execute function esconder_hora('pedido_por');

/* ---------------- 13. DAS e termo de ciência ---------------- */
update regras set nf_exigir_das = false where id = 1;

create or replace function enviar_documento(competencia date, tipo text, numero text, valor numeric, arquivo text) returns int
language plpgsql security definer set search_path = public as $$
declare novo int; quem pessoas; v numeric; g text;
begin
  select * into quem from pessoas where id = eu() and ativo;
  if quem.id is null then raise exception 'Acesso só para a equipe da Hype.'; end if;
  if tipo is distinct from 'nfse' then perform recusar_descontinuada(); end if; -- o comprovante do DAS não é mais pedido
  if not quem.parceiro then raise exception 'Só profissionais-parceiros enviam notas fiscais.'; end if;
  if arquivo is null or split_part(arquivo, '/', 1) <> quem.id then raise exception 'Arquivo inválido.'; end if;
  if extract(day from competencia) not in (1, 16) then raise exception 'Período inválido.'; end if;
  select nv.valor into v from nf_valores nv where nv.pessoa_id = quem.id and nv.periodo = competencia;
  if v is null then raise exception 'A gestão ainda não informou o valor desta nota.'; end if;
  insert into documentos_fiscais (pessoa_id, competencia, tipo, numero, valor, arquivo_path)
  values (quem.id, competencia, tipo, nullif(trim(numero), ''), v, arquivo) returning id into novo;
  for g in select * from gerentes_do_dia(hoje()) union select id from pessoas where papel = 'socio' and ativo loop
    perform notificar(g, 'doc:' || novo || ':' || g, quem.nome || ' enviou a nota fiscal de ' || nf_rotulo(competencia), 'Abra Notas fiscais no app para conferir.');
  end loop;
  return novo;
end $$;

create or replace function lembretes_fiscais() returns int language plpgsql security definer set search_path = public as $$
declare
  d date := hoje(); per date := nf_periodo_atual(hoje()); prazo date := nf_prazo(nf_periodo_atual(hoje()));
  p pessoas; v numeric; tem_nf boolean; g text; n int := 0;
begin
  for p in select * from pessoas where parceiro and ativo loop
    select nv.valor into v from nf_valores nv where nv.pessoa_id = p.id and nv.periodo = per;
    select exists (select 1 from documentos_fiscais f where f.pessoa_id = p.id and f.competencia = per and f.tipo = 'nfse' and f.status <> 'recusada') into tem_nf;
    if not tem_nf then
      if v is null and d >= prazo - 1 then
        for g in select * from gerentes_do_dia(d) union select id from pessoas where papel = 'socio' and ativo loop
          perform notificar(g, 'nfsemval:' || p.id || ':' || per || ':' || d || ':' || g, 'Informe o valor da nota de ' || p.nome, 'Período de ' || nf_rotulo(per) || '. Sem o valor o barbeiro não consegue emitir.');
        end loop;
      elsif v is not null and d between prazo and prazo + 2 then
        perform notificar(p.id, 'nf:' || p.id || ':' || d, 'Nota fiscal de ' || nf_rotulo(per), 'Valor: R$ ' || brl(v) || '. Emita para a Hype e envie em Perfil.'); n := n + 1;
      end if;
      if v is not null and d >= prazo + 2 then
        for g in select * from gerentes_do_dia(d) union select id from pessoas where papel = 'socio' and ativo loop
          perform notificar(g, 'nfatr:' || p.id || ':' || per || ':' || g, 'Nota fiscal atrasada: ' || p.nome, 'A nota de ' || nf_rotulo(per) || ' venceu em ' || to_char(prazo, 'DD/MM') || '.');
        end loop;
      end if;
    end if;
  end loop;
  return n;
end $$;

create or replace function assinar_pop(pop text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not sou_membro() then raise exception 'Acesso só para a equipe da Hype.'; end if;
  if vinculo_de(eu()) = 'parceiro' then perform recusar_descontinuada(); end if;
  insert into pop_leituras (pop_id, pessoa_id, versao) select id, eu(), versao from pops where id = pop on conflict do nothing;
end $$;

/* ---------------- Permissões ---------------- */
revoke execute on function recusar_descontinuada(), marcar_acompanhamento(), exigir_rotina(uuid), recusar_parceiro(text), pode_cobrir(text),
  proteger_descontinuada(), esconder_hora() from public, anon, authenticated;
-- Entram nas regras de leitura acima, que rodam com o login da pessoa
revoke execute on function vinculo_de(text), pode_receber_rotina(text, text) from public, anon;
grant execute on function vinculo_de(text), pode_receber_rotina(text, text) to authenticated;
