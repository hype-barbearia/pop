-- Hype POP · 031 · cargo Profissional de SPA
-- Vê só os próprios padrões (POPs do SPA), a foto da sala, os registros de clientes sobre ela e os próprios documentos fiscais.
-- Caixa, rotinas das atendentes e padrões dos barbeiros ficam fechados no banco, não só na tela. Cargo não é vínculo.

/* ---------------- 1. O cargo ---------------- */
alter table pessoas drop constraint if exists pessoas_papel_check;
alter table pessoas add constraint pessoas_papel_check check (papel in ('socio', 'gerente', 'barbeiro', 'atendente', 'dev', 'spa'));

-- Conta que entra no app (ativa e com e-mail) só com o vínculo confirmado
create or replace function validar_vinculo_spa() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.papel = 'spa' and new.ativo and new.email is not null and new.vinculo = 'a_confirmar' then
    raise exception 'Confirme o vínculo antes de liberar o acesso.';
  end if;
  return new;
end $$;
drop trigger if exists validar_vinculo_spa on pessoas;
create trigger validar_vinculo_spa before insert or update on pessoas for each row execute function validar_vinculo_spa(); -- depois do sincronizar_vinculo (ordem alfabética)

create or replace function sou_spa() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from pessoas where id = eu() and papel = 'spa') $$;
-- Quem enxerga a operação da casa: todo membro, menos o SPA
create or replace function ve_operacao() returns boolean language sql stable security definer set search_path = public as
$$ select sou_membro() and not sou_spa() $$;
create or replace function recusar_spa() returns void language plpgsql stable security definer set search_path = public as $$
begin
  if sou_spa() then raise exception 'Esta ação não faz parte do acesso da Profissional de SPA.'; end if;
end $$;

-- Nenhum checklist para o SPA, qualquer que seja o vínculo
create or replace function pode_receber_rotina(p text, rotina text) returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select case
     when x.papel = 'spa' then false
     when x.vinculo = 'clt' then true
     when x.vinculo = 'socio' then exists (select 1 from rotinas r where r.id = pode_receber_rotina.rotina and r.tipo = 'reuniao')
     else false end from pessoas x where x.id = pode_receber_rotina.p), false) $$;

/* ---------------- 2. Leitura ---------------- */
alter policy ler on rotinas using ((select ve_operacao()));
alter policy ler on rotina_janelas using ((select ve_operacao()));
alter policy ler on rotina_itens using ((select ve_operacao()));
alter policy ler on rodizio_escala using ((select ve_operacao()));
alter policy ler on lembretes using ((select ve_operacao()));
alter policy ler on reposicao using ((select ve_operacao()));
alter policy ler on pop_versoes using ((select ve_operacao()));
alter policy ler on pop_leituras using ((select ve_operacao()));
alter policy membro_le on cultura_padroes using ((select ve_operacao()));
alter policy ler on ausencias using ((select ve_operacao()) and vinculo_de(pessoa_id) is distinct from 'parceiro');
alter policy ler on rotina_agendamentos using ((select ve_operacao()) and pode_receber_rotina(pessoa_id, rotina_id));
-- "Toda a equipe" não inclui o SPA: o POP precisa citar o cargo
alter policy ler on pops using ((select ve_operacao()) or ((select sou_spa()) and 'spa' = any(cargos)));
alter policy ler on pessoas using ((select ve_operacao()) or ((select sou_spa()) and (id = (select eu()) or papel in ('socio', 'gerente'))));

drop policy if exists fotos_ler on storage.objects;
create policy fotos_ler on storage.objects for select to authenticated using (
  bucket_id = 'fotos' and (select sou_membro()) and (
    owner_id = (select auth.uid())::text
    or ((storage.foldername(name))[1] = 'ref' and (select ve_operacao()))
    or ((storage.foldername(name))[1] = 'estacao' and ((storage.foldername(name))[2] = (select eu()) or (select socio_autorizado())))
    -- o case garante que só se converte para uuid o que tem formato de uuid
    or case when (storage.foldername(name))[2] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         then pode_ver_execucao(((storage.foldername(name))[2])::uuid) else false end
    -- a consulta passa pela regra de leitura de ocorrencias: só conta a que a pessoa vê
    or ('ocorrencias' = any(storage.foldername(name)) and exists (select 1 from ocorrencias o where o.foto_path = objects.name))));
/* ---------------- 3. Ações ---------------- */
alter table fotos_estacao drop constraint if exists fotos_estacao_tipo_check;
alter table fotos_estacao add constraint fotos_estacao_tipo_check check (tipo in ('bancada', 'sala'));

create or replace function registrar_foto_estacao(tipo text, foto text) returns void language plpgsql security definer set search_path = public as $$
declare quem pessoas;
begin
  select * into quem from pessoas where id = eu();
  if quem.id is null then raise exception 'Acesso só para a equipe da Hype.'; end if;
  if registrar_foto_estacao.tipo = 'bancada' then
    if quem.papel <> 'barbeiro' or quem.vinculo not in ('parceiro', 'socio') then raise exception 'A foto da estação é só de quem atende na cadeira.'; end if;
  elsif registrar_foto_estacao.tipo = 'sala' then
    if quem.papel <> 'spa' or quem.vinculo = 'a_confirmar' then raise exception 'A foto da sala é só da Profissional de SPA.'; end if;
  else
    raise exception 'Tipo inválido.';
  end if;
  -- estacao/<pessoa>/<identificador sorteado>.jpg: o nome do arquivo também não pode levar horário
  if foto is null or cardinality(string_to_array(foto, '/')) <> 3 or split_part(foto, '/', 1) <> 'estacao' or split_part(foto, '/', 2) <> quem.id
     or split_part(foto, '/', 3) !~ '^[0-9a-f-]+\.jpg$' then raise exception 'Arquivo inválido.'; end if;
  insert into fotos_estacao (pessoa_id, tipo, foto_path) values (quem.id, registrar_foto_estacao.tipo, foto)
  on conflict on constraint fotos_estacao_dia do update set foto_path = excluded.foto_path;
end $$;

create or replace function abrir_ocorrencia(titulo text, pessoa text, origem text, descricao text, pop text default null, responsavel text default null, prazo date default null, foto text default null) returns int
language plpgsql security definer set search_path = public as $$
declare novo int; gestor boolean := sou_gestor();
begin
  if not sou_membro() then raise exception 'Acesso só para a equipe da Hype.'; end if;
  perform recusar_spa();
  perform recusar_parceiro(pessoa);
  perform recusar_parceiro(responsavel);
  insert into ocorrencias (data, pessoa_id, origem, pop_id, titulo, descricao, criado_por, responsavel_id, prazo, foto_path)
  values (hoje(), nullif(pessoa, ''), case when gestor then origem else 'Equipe' end, pop, titulo, descricao, eu(),
          case when gestor then nullif(responsavel, '') end, case when gestor then prazo end, foto) returning id into novo;
  return novo;
end $$;

create or replace function pedir_reposicao(item text, obs text default null, execucao uuid default null) returns int
language plpgsql security definer set search_path = public as $$
declare novo int;
begin
  if not sou_membro() then raise exception 'Acesso só para a equipe da Hype.'; end if;
  perform recusar_spa();
  if coalesce(trim(item), '') = '' then raise exception 'Escreva o que está faltando.'; end if;
  insert into reposicao (item, obs, execucao_id, pedido_por) values (trim(item), nullif(trim(obs), ''), execucao, eu()) returning id into novo;
  perform notificar(g, 'rep:' || novo || ':' || g, 'Falta material: ' || trim(item), 'Pedido de ' || coalesce((select nome from pessoas where id = eu()), 'equipe') || '. Veja a lista de reposição.')
    from gerentes_do_dia(hoje()) g where g <> coalesce(eu(), '');
  return novo;
end $$;

create or replace function registrar_cliente(tipo text, texto text, pessoa text default null) returns int
language plpgsql security definer set search_path = public as $$
declare novo int;
begin
  if not sou_membro() then raise exception 'Acesso só para a equipe da Hype.'; end if;
  perform recusar_spa();
  if tipo not in ('elogio', 'reclamacao') then raise exception 'Tipo inválido.'; end if;
  if coalesce(trim(texto), '') = '' then raise exception 'Escreva o que o cliente disse.'; end if;
  insert into ocorrencias (data, pessoa_id, origem, titulo, descricao, criado_por, status)
  values (hoje(), nullif(pessoa, ''), case when tipo = 'elogio' then 'Cliente · elogio' else 'Cliente · reclamação' end,
    case when tipo = 'elogio' then 'Elogio de cliente' else 'Reclamação de cliente' end, trim(texto), eu(),
    case when tipo = 'elogio' then 'resolvida' else 'aberta' end)
  returning id into novo;
  return novo;
end $$;

-- O app chama ao abrir: para o SPA não há o que gerar, e não é erro
create or replace function garantir_dia() returns int language plpgsql security definer set search_path = public as $$
begin
  if not sou_membro() then raise exception 'Acesso só para a equipe da Hype.'; end if;
  if sou_spa() then return 0; end if;
  return gerar_dia(hoje());
end $$;

/* ---------------- 4. Nota fiscal ---------------- */
-- Texto próprio do SPA: fica vazio até a gestão aprovar
alter table regras add column if not exists nf_descricao_spa text not null default '';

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
          perform notificar(g, 'nfsemval:' || p.id || ':' || per || ':' || d || ':' || g, 'Informe o valor da nota de ' || p.nome, 'Período de ' || nf_rotulo(per) || '. Sem o valor o profissional não consegue emitir.');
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

/* ---------------- 5. Padrões do SPA ---------------- */
do $$ begin
  if exists (select 1 from pops where id = 'POP-12') then raise exception 'POP-12 já está em uso. Use o próximo número livre nesta migração.'; end if;
end $$;
insert into pops (id, titulo, area, cargos, quem, dono, frequencia, objetivo, passos, versao, atualizado, aprovado_por, ordem) values
  ('POP-12', 'Padrões do SPA', 'atendimento', '{spa}', 'Profissional de SPA', 'Sócios', 'A cada cliente',
   'Sala pronta, limpa e segura para cada cliente do SPA.',
   '[{"t": "Preparar a sala antes do primeiro atendimento."},
     {"t": "Trocar o lençol e a toalha a cada cliente.", "crit": true},
     {"t": "Perguntar sobre os cuidados de saúde antes de começar. Não anotar as respostas no app.", "crit": true},
     {"t": "Limpar e arrumar a sala entre clientes. A limpeza geral é da equipe CLT."},
     {"t": "Fotografar a sala depois do último atendimento, sem clientes."}]',
   1, to_char(hoje(), 'DD/MM/YYYY'), null, 12);

/* ---------------- Permissões ---------------- */
revoke execute on function validar_vinculo_spa(), recusar_spa() from public, anon, authenticated;
-- Entram nas regras de leitura, que rodam com o login da pessoa
revoke execute on function sou_spa(), ve_operacao() from public, anon;
grant execute on function sou_spa(), ve_operacao() to authenticated;
