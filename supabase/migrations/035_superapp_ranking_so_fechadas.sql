-- 035 · Hype SuperApp: "Produção por profissional" conta só comandas fechadas do mês
-- Correção da 030: o filtro de comanda fechada e do mês estava no left join, mas as somas
-- pegavam todos os itens (comandas abertas e de outros meses entravam no faturamento).

create or replace function ranking_mes(mes date default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when not ve_tudo() then null else coalesce((select jsonb_agg(x order by x.atendimentos desc) from (
    select p.id, p.nome,
      count(distinct c.id) filter (where i.tipo = 'servico' and c.id is not null) atendimentos,
      coalesce(sum(i.valor_cobrado * i.quantidade) filter (where c.id is not null), 0) faturamento,
      coalesce(sum(i.quantidade) filter (where i.tipo = 'produto' and c.id is not null), 0) produtos,
      coalesce(sum(i.fichas * i.quantidade) filter (where c.id is not null), 0) fichas
    from pessoas p left join comanda_itens i on i.barbeiro_id = p.id
      left join comandas c on c.id = i.comanda_id and c.status = 'fechada' and c.caixa_data >= date_trunc('month', coalesce(mes, hoje()))::date
        and c.caixa_data < (date_trunc('month', coalesce(mes, hoje())) + interval '1 month')::date
    where p.ativo and (p.papel = 'barbeiro' or p.atende_spa or p.faz_massagem) group by p.id, p.nome) x), '[]') end $$;

revoke all on function ranking_mes(date) from public, anon;
grant execute on function ranking_mes(date) to authenticated;
