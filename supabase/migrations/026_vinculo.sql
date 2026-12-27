-- Hype POP · 026 · vínculo explícito por pessoa
-- Cargo (papel), vínculo e autorização de gestão são coisas distintas. O vínculo é informado pelos sócios:
-- não se deduz de "barbeiro" nem de "gerente", e quem ainda não foi confirmado fica como "a confirmar".
-- Só acrescenta: o app que está no ar continua gravando a caixa "Profissional-parceiro".

alter table pessoas add column if not exists vinculo text not null default 'a_confirmar';
alter table pessoas drop constraint if exists pessoas_vinculo_check;
alter table pessoas add constraint pessoas_vinculo_check check (vinculo in ('clt', 'parceiro', 'socio', 'tecnico', 'a_confirmar'));
-- Disponibilidade acordada: texto livre, no lugar de turno e folga para quem não é CLT
alter table pessoas add column if not exists disponibilidade text;

-- Preenchimento inicial, sem mexer em vínculo já confirmado
update pessoas set vinculo = case
    when papel = 'dev' then 'tecnico'
    when papel = 'socio' or socio then 'socio'
    when parceiro then 'parceiro'
    else 'a_confirmar' end
where vinculo = 'a_confirmar';
update pessoas set parceiro = (vinculo = 'parceiro') where parceiro <> (vinculo = 'parceiro');

/* ---------------- "parceiro" passa a acompanhar o vínculo ----------------
   O app novo grava vinculo; o antigo grava parceiro. Desmarcar "parceiro" no app antigo não torna ninguém CLT. */
create or replace function sincronizar_vinculo() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.vinculo = 'a_confirmar' and new.parceiro then new.vinculo := 'parceiro'; end if;
    new.parceiro := (new.vinculo = 'parceiro');
  elsif new.vinculo is distinct from old.vinculo then
    new.parceiro := (new.vinculo = 'parceiro');
  elsif new.parceiro is distinct from old.parceiro then
    new.vinculo := case when new.parceiro then 'parceiro' else 'a_confirmar' end;
  end if;
  return new;
end $$;
drop trigger if exists sincronizar_vinculo on pessoas;
create trigger sincronizar_vinculo before insert or update on pessoas for each row execute function sincronizar_vinculo();

/* ---------------- Quem pode o quê ---------------- */
create or replace function vinculo_de(p text) returns text language sql stable security definer set search_path = public as
$$ select x.vinculo from pessoas x where x.id = vinculo_de.p $$;

create or replace function e_clt(p text) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from pessoas x where x.id = e_clt.p and x.vinculo = 'clt') $$;

-- CLT recebe qualquer rotina; sócio, só reunião; os demais, nenhuma
create or replace function pode_receber_rotina(p text, rotina text) returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select case x.vinculo
     when 'clt' then true
     when 'socio' then exists (select 1 from rotinas r where r.id = pode_receber_rotina.rotina and r.tipo = 'reuniao')
     else false end from pessoas x where x.id = pode_receber_rotina.p), false) $$;

-- Sócios, inclusive o que atende: quem vê a evidência individual de um parceiro (a gerência não vê)
create or replace function socio_autorizado() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from pessoas where id = eu() and (papel = 'socio' or socio)) $$;

-- e_clt e socio_autorizado entram nas regras de acesso das tabelas (028 e 029), que rodam com o login da pessoa
revoke execute on function sincronizar_vinculo(), vinculo_de(text), pode_receber_rotina(text, text) from public, anon, authenticated;
revoke execute on function e_clt(text), socio_autorizado() from public, anon;
grant execute on function e_clt(text), socio_autorizado() to authenticated;
