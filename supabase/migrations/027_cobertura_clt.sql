-- Hype POP · 027 · cobertura da equipe CLT
-- 1. Cada horário de rotina pode ter um substituto, além do responsável.
-- 2. "Assumir": o substituto vira o responsável efetivo daquela execução, sem duplicar o checklist.
--    A execução guarda quem era o titular (titular_id, vazio quando não houve cobertura).
-- 3. Titular de folga ou ausente: a execução já nasce para o substituto.
-- 4. Rotinas novas da equipe CLT (grades e limpeza final), desligadas até o corte (029).

alter table rotina_janelas add column if not exists substituto text references pessoas(id);
alter table execucoes add column if not exists titular_id text references pessoas(id);

/* ---------------- Rotinas novas, inativas e sem responsável ---------------- */
insert into rotinas (id, titulo, pop_id, tipo, conferir, dias, ativo, ordem) values
  ('GAB', 'Grades abertas', 'POP-01', 'check', true, '{1,2,3,4,5,6}', false, 1),
  ('GFE', 'Grades fechadas', 'POP-09', 'check', true, '{1,2,3,4,5,6}', false, 12),
  ('LIM', 'Limpeza final', 'POP-09', 'check', true, '{1,2,3,4,5,6}', false, 11)
on conflict (id) do nothing;
insert into rotina_janelas (rotina_id, inicio, prazo, dias)
select v.* from (values
  ('GAB', time '08:30', time '09:00', null::smallint[]),
  ('GFE', time '19:30', time '19:50', '{1,2,3,4,5}'::smallint[]),
  ('GFE', time '17:30', time '17:50', '{6}'::smallint[]),
  ('LIM', time '20:00', time '20:30', '{1,2,3,4,5}'::smallint[]),
  ('LIM', time '18:00', time '18:30', '{6}'::smallint[])
) v(rotina_id, inicio, prazo, dias)
where not exists (select 1 from rotina_janelas j where j.rotina_id = v.rotina_id and j.inicio = v.inicio);
-- Os itens da limpeza final saem do fechamento na 030
insert into rotina_itens (id, rotina_id, ordem, texto) values
  ('GAB.i1', 'GAB', 1, 'Grades abertas'),
  ('GFE.i1', 'GFE', 1, 'Grades fechadas')
on conflict (id) do nothing;

/* ---------------- Quem vê a execução: também o titular e o substituto do horário ---------------- */
create or replace function pode_ver_execucao(e uuid) returns boolean language sql stable security definer set search_path = public as
$$ select ve_tudo() or exists (
     select 1 from execucoes x join rotinas r on r.id = x.rotina_id left join rotina_janelas j on j.id = x.janela_id
     where x.id = e and (x.pessoa_id = eu() or x.titular_id = eu() or j.substituto = eu() or eu() = any(coalesce(r.junto, '{}')))) $$;

/* ---------------- Assumir ---------------- */
create or replace function pode_assumir(e uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from execucoes x join rotina_janelas j on j.id = x.janela_id
     where x.id = e and x.concluida_em is null and x.pessoa_id <> eu() and j.substituto = eu() and e_clt(eu())) $$;

create or replace function assumir_rotina(e uuid) returns void language plpgsql security definer set search_path = public as $$
declare x execucoes;
begin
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

/* ---------------- Gerar o dia ---------------- */
create or replace function gerar_dia(d date) returns int language plpgsql security definer set search_path = public as $$
declare
  dow int := extract(dow from d);
  r rotinas; j rotina_janelas; base text[]; titular text; p text; n int := 0; desloc int; unico boolean; ag rotina_agendamentos;
  surpresa boolean := coalesce((select rondas_surpresa from regras where id = 1), false);
begin
  if dow = 0 then return 0; end if;
  if not exists (select 1 from regras where id = 1 and inicio_operacao is not null and d >= inicio_operacao) then return 0; end if;
  if exists (select 1 from dias_fechados where data = d) then return 0; end if;
  for r in select * from rotinas where ativo and dow = any(dias) loop
    if r.quinzenal and ((d - date '2026-10-19') % 14) <> 0 then continue; end if;
    for j in select rj.* from rotina_janelas rj where rj.rotina_id = r.id and rj.ativo and (rj.dias is null or dow = any(rj.dias))
        and not (d = (select inicio_operacao from regras where id = 1) and rj.inicio < coalesce((select inicio_hora from regras where id = 1), '00:00')) loop
      unico := r.cada is null and r.cada_papel is null;
      if r.cada is not null then
        select array_agg(id) into base from pessoas where id = any(r.cada) and ativo;
      elsif r.cada_papel is not null then
        select array_agg(id order by ordem) into base from pessoas where papel = r.cada_papel and ativo;
      else
        base := array[coalesce((select pessoa_id from rodizio_escala where rotina_id = r.id and rodizio_escala.dow = extract(dow from d)), j.responsavel)];
      end if;
      desloc := case when r.tipo = 'ronda' and surpresa then (floor(random() * 61) - 30)::int else 0 end;
      foreach titular in array coalesce(base, '{}') loop
        continue when titular is null;
        -- Já tem a execução deste titular, feita por ele ou por quem o cobre: não cria outra
        continue when exists (select 1 from execucoes x where x.data = d and x.janela_id = j.id and (x.pessoa_id = titular or x.titular_id = titular));
        -- Folga ou ausência: primeiro o substituto escolhido na ausência, depois o do horário
        p := quem_faz(titular, d, r.ignora_folga);
        if p is null and unico then p := quem_faz(j.substituto, d, r.ignora_folga); end if;
        continue when p is null;
        insert into execucoes (data, rotina_id, janela_id, pessoa_id, titular_id, inicio, prazo)
        values (d, r.id, j.id, p, nullif(titular, p),
          ((d + j.inicio) at time zone 'America/Recife') + make_interval(mins => desloc),
          ((d + j.prazo) at time zone 'America/Recife') + make_interval(mins => desloc))
        on conflict (data, janela_id, pessoa_id) do nothing;
        if found then n := n + 1; end if;
      end loop;
    end loop;
  end loop;
  for ag in select * from rotina_agendamentos where data = d loop n := n + gerar_agendamento(ag); end loop;
  perform ajustar_rondas(d);
  return n;
end $$;

-- Agendamento avulso: não tem horário fixo, então só vale o substituto escolhido na ausência
create or replace function gerar_agendamento(a rotina_agendamentos) returns int language plpgsql security definer set search_path = public as $$
declare p text;
begin
  if exists (select 1 from dias_fechados where data = a.data) then return 0; end if;
  p := quem_faz(a.pessoa_id, a.data, true);
  if p is null then return 0; end if;
  insert into execucoes (data, rotina_id, janela_id, pessoa_id, titular_id, inicio, prazo, agendamento_id)
  values (a.data, a.rotina_id, null, p, nullif(a.pessoa_id, p), (a.data + a.inicio) at time zone 'America/Recife', (a.data + a.prazo) at time zone 'America/Recife', a.id)
  on conflict (agendamento_id) do nothing;
  return case when found then 1 else 0 end;
end $$;

/* ---------------- Ausência ---------------- */
create or replace function registrar_ausencia(pessoa text, de date, ate date, motivo text, substituto text default null) returns void
language plpgsql security definer set search_path = public as $$
declare x execucoes; explicito text := nullif(substituto, ''); novo text;
begin
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios registram ausência.'; end if;
  if explicito = pessoa then raise exception 'O substituto precisa ser outra pessoa.'; end if;
  insert into ausencias (pessoa_id, inicio, fim, motivo, substituto, por) values (pessoa, de, ate, motivo, explicito, eu());
  -- Checklists já criados e ainda não começados: substituto escolhido, depois o do horário, ou saem do dia
  for x in select * from execucoes e where e.pessoa_id = pessoa and e.data between de and ate and e.concluida_em is null
           and not exists (select 1 from execucao_itens i where i.execucao_id = e.id) for update loop
    novo := explicito;
    if novo is null then
      select quem_faz(j.substituto, x.data, r.ignora_folga) into novo from rotina_janelas j join rotinas r on r.id = j.rotina_id where j.id = x.janela_id;
    end if;
    if novo is not null and not exists (select 1 from execucoes y where y.data = x.data and y.janela_id = x.janela_id and y.pessoa_id = novo) then
      update execucoes set titular_id = nullif(coalesce(titular_id, pessoa_id), novo), pessoa_id = novo where id = x.id;
    else
      delete from execucoes where id = x.id;
    end if;
  end loop;
end $$;

/* ---------------- Permissões ---------------- */
revoke execute on function assumir_rotina(uuid) from public, anon;
grant execute on function assumir_rotina(uuid) to authenticated;
revoke execute on function pode_assumir(uuid) from public, anon, authenticated;
