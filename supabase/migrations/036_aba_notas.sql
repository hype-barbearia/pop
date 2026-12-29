-- Hype POP · 036 · a nota fiscal ganhou aba própria no app
-- Só muda o texto dos avisos: "envie em Perfil" passa a "envie em Notas".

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
        perform notificar(p.id, 'nf:' || p.id || ':' || d, 'Nota fiscal de ' || nf_rotulo(per), 'Valor: R$ ' || brl(v) || '. Emita para a Hype e envie em Notas.'); n := n + 1;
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

create or replace function lembrar_nf(pessoa text, periodo date) returns void
language plpgsql security definer set search_path = public as $$
declare v numeric;
begin
  if not sou_gestor() then raise exception 'Só a gerente ou os sócios mandam o lembrete.'; end if;
  select nv.valor into v from nf_valores nv where nv.pessoa_id = pessoa and nv.periodo = lembrar_nf.periodo;
  if v is null then raise exception 'Informe o valor antes de lembrar.'; end if;
  -- no máximo um lembrete por hora para a mesma pessoa e quinzena
  perform notificar(pessoa, 'nflem:' || pessoa || ':' || periodo || ':' || to_char(now(), 'YYYYMMDDHH24'),
    'Lembrete: nota fiscal de ' || nf_rotulo(periodo),
    'Valor: R$ ' || brl(v) || '. Emita a NFS-e para a Hype e envie em Notas até ' || to_char(nf_prazo(periodo), 'DD/MM') || '.');
  perform disparar_envio('enviar');
end $$;
