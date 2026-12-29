-- Hype POP · 037 · grades fora da rotina e limpeza por responsável
-- As rotinas das grades são desligadas (o histórico fica). As limpezas são da Magda; lounge e copa interna, da Suellen.
-- O lavatório é da Profissional de SPA, que é parceira e não recebe checklist: o item sai daqui e fica para definir.

update rotinas set ativo = false where id in ('GAB', 'GFE');

insert into rotinas (id, titulo, pop_id, tipo, conferir, dias, ativo, ordem)
values ('LCP', 'Lounge e copa interna', 'POP-11', 'check', true, '{1,2,3,4,5,6}', true, 7) on conflict (id) do nothing;
insert into rotina_janelas (rotina_id, inicio, prazo)
select 'LCP', v.i, v.p from (values (time '11:00', time '11:30'), (time '14:00', time '14:30'), (time '17:00', time '17:30')) v(i, p)
where not exists (select 1 from rotina_janelas j where j.rotina_id = 'LCP' and j.inicio = v.i);
update rotina_janelas set responsavel = 'suellen' where rotina_id = 'LCP';
insert into rotina_itens (id, rotina_id, ordem, texto) values
  ('LCP.i1', 'LCP', 1, 'Lounge organizado e bandejas limpas'),
  ('LCP.i2', 'LCP', 2, 'Copa interna limpa e organizada') on conflict (id) do nothing;

-- O que mudou de dono sai dos checklists da Magda
update rotina_itens set ativo = false where id in ('AMB.i3', 'AMB.i4', 'LIM.i1', 'LIM.i2');
update rotina_janelas set responsavel = 'magda' where rotina_id in ('AMB', 'POR', 'PLA', 'GRD', 'GOU', 'LIM') and ativo;
