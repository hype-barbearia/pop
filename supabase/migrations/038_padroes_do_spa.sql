-- Hype POP · 038 · Head Spa e lavatório nos Padrões do SPA
-- ATENÇÃO: NÃO APLICAR EM PRODUÇÃO SEM O OK DA PROFISSIONAL DE SPA (e o contrato dela).
-- A regra entra direto na base da parceira, sem proposta e aceite: só é correto depois desse ok.
-- Na Homologação, pode rodar à vontade. Pode rodar mais de uma vez.

do $$
declare p pops; novos jsonb;
begin
  select * into p from pops where id = 'POP-12';
  if p.id is null then raise exception 'POP-12 não encontrado. Rode a 031 antes.'; end if;
  if not exists (select 1 from jsonb_array_elements(p.passos) x where x ->> 't' = 'Fazer o Head Spa.') then
    -- Head Spa depois dos cuidados de saúde; lavatório antes da foto, que continua por último
    select jsonb_agg(v order by ordem) into novos from (
      select x.v, x.n::numeric ordem from jsonb_array_elements(p.passos) with ordinality x(v, n)
      union all select '{"t": "Fazer o Head Spa."}'::jsonb, 3.5
      union all select '{"t": "Manter o lavatório limpo após o uso."}'::jsonb, jsonb_array_length(p.passos) - 0.5) s;
    insert into pop_versoes (pop_id, versao, conteudo) values (p.id, p.versao, to_jsonb(p)) on conflict do nothing;
    update pops set passos = novos, versao = versao + 1, atualizado = to_char(hoje(), 'DD/MM/YYYY') where id = p.id;
  end if;
  update pop_base_parceiro set conteudo = (select to_jsonb(o) from pops o where o.id = 'POP-12') where pop_id = 'POP-12';
end $$;
