-- Hype POP · 030 · textos dos POPs e rotinas da equipe CLT
-- 1. Os POPs deixam de falar em chegada, grades e copa dos barbeiros. POP-04 se divide em Atendimento e Limpeza (POP-11).
-- 2. Responsáveis e substitutos da equipe CLT; o fechamento se divide em caixa (FEC) e limpeza final (LIM).
-- 3. Lembrete e Informações da casa.
-- Cada POP alterado guarda o texto anterior em pop_versoes. Se a gestão tiver editado um passo, a migração para e diz qual POP.

/* ---------------- 1. POPs ---------------- */
do $$ begin
  if exists (select 1 from pops where id = 'POP-11') then raise exception 'POP-11 já está em uso. Use o próximo número livre nesta migração.'; end if;
end $$;

insert into pop_versoes (pop_id, versao, conteudo)
select id, versao, to_jsonb(p) from pops p where id in ('POP-00', 'POP-01', 'POP-03', 'POP-04', 'POP-05', 'POP-09', 'POP-10') on conflict do nothing;
update pops set versao = versao + 1, atualizado = to_char(hoje(), 'DD/MM/YYYY')
where id in ('POP-00', 'POP-01', 'POP-03', 'POP-04', 'POP-05', 'POP-09', 'POP-10');

-- Troca o texto exato de um passo; novo nulo retira o passo. Só existe durante esta migração.
create function trocar_passo(pop text, antigo text, novo text) returns void language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from pops p, jsonb_array_elements(p.passos) x where p.id = pop and x ->> 't' = antigo) then
    raise exception 'O % foi editado e não tem mais o passo "%". Ajuste esta migração antes de rodar.', pop, antigo;
  end if;
  update pops p set passos = (
    select coalesce(jsonb_agg(case when x.v ->> 't' = antigo then jsonb_set(x.v, '{t}', to_jsonb(novo)) else x.v end order by x.n), '[]')
    from jsonb_array_elements(p.passos) with ordinality x(v, n) where novo is not null or x.v ->> 't' <> antigo)
  where p.id = pop;
end $$;

select trocar_passo('POP-00', 'Pontualidade e casa pronta: barbeiros de abertura às 08:50, barbeiros de fechamento às 10:50, sábado todos às 08:50. Bancada limpa antes de sair.', 'Casa pronta e bancada limpa.');

select trocar_passo('POP-01', '08:50: barbeiros de abertura chegam e todos os barbeiros presentes retiram as grades.', 'Abrir as grades (pessoa da equipe CLT definida na rotina).');
select trocar_passo('POP-01', 'Os barbeiros de abertura ajudam a atendente na organização e conferência da abertura, exceto se já houver cliente para atender.', null);
select trocar_passo('POP-01', '10:50: chegada dos barbeiros de fechamento. Aos sábados, todos chegam às 08:50.', null);
update pops set cargos = '{atendente}', quem = 'Equipe CLT de abertura' where id = 'POP-01';

select trocar_passo('POP-03', 'Manter a lista de horário de chegada dos barbeiros: ela define a fila de atendimentos.', null);

select trocar_passo('POP-04', 'Conferir com regularidade a sala de Spa (organização e limpeza) e os banheiros.', null);
select trocar_passo('POP-04', 'Aguar as plantas às segundas e quintas, em revezamento.', null);
select trocar_passo('POP-04', 'Limpar gradis e produtos às segundas, quartas e sextas, alternando.', null);
select trocar_passo('POP-04', 'Cumprir o horário de almoço: abertura 12h às 13h, fechamento 14h às 15h.', 'Almoço das 14h às 15h, com cobertura da Magda.');
update pops set titulo = 'Atendimento', quem = 'Suellen; Magda cobre' where id = 'POP-04';

select trocar_passo('POP-05', 'Sem atendimento e com atendentes sobrecarregadas: se prontificar a servir água, água com gás e café coado.', null);
select trocar_passo('POP-05', 'Limpar a bancada infantil diariamente, em revezamento.', 'Bancada infantil limpa por quem usou, no revezamento combinado entre os barbeiros.');
select trocar_passo('POP-05', 'Participar da reunião de técnicas com o Robson, a cada duas semanas, na segunda às 19h30.', 'Convite: encontro de técnicas com o Robson, em horário combinado. A participação é facultativa.');
update pops set dono = 'Sócios' where id = 'POP-05';

select trocar_passo('POP-09', 'Barbeiros: limpar e organizar a própria bancada antes de sair.', null);
select trocar_passo('POP-09', 'Fechar as grades conforme a escala: seg, qua e sex Durval e Heberth; ter, qui e sáb Breno e Daniel.', 'Fechar as grades (pessoa da equipe CLT definida na rotina).');
update pops set cargos = '{atendente,gerente}', quem = 'Recepção no caixa e nas comandas; equipe CLT na limpeza final' where id = 'POP-09';

select trocar_passo('POP-10', 'Segunda, 19:30 às 20:30: técnicas com Robson, a cada duas semanas, logo após o alinhamento.', 'Encontro de técnicas com o Robson, em horário combinado: convite aos barbeiros, com participação facultativa.');
select trocar_passo('POP-10', 'Terça: one-on-ones de 30 min com Breno 09:00, Magda 09:30, Daniel 10:00, Heberth 10:30 e Suellen 11:00.', 'Terça: one-on-ones de 30 min com Magda 09:30 e Suellen 11:00.');
select trocar_passo('POP-10', 'Quarta: one-on-ones com Durval 09:00 e Jessica 09:30.', 'Quarta: one-on-one com Jessica 09:30.');
-- As datas fixas de técnicas contradizem o convite em horário combinado (e já passaram)
update pops set cargos = '{gerente,atendente}', quem = 'Equipe CLT e sócios',
  qualidade = (select coalesce(jsonb_agg(q), '[]') from jsonb_array_elements(qualidade) q where q #>> '{}' not like 'Próximas reuniões de técnicas:%')
where id = 'POP-10';

drop function trocar_passo(text, text, text);

insert into pops (id, titulo, area, cargos, quem, dono, frequencia, objetivo, passos, versao, atualizado, aprovado_por, ordem) values
  ('POP-11', 'Limpeza', 'atendimento', '{atendente}', 'Magda', 'Jessica', 'Todos os dias, nos horários de cada rotina',
   'Casa limpa o dia inteiro, sem deixar de atender: se chegar um cliente, ele vem primeiro.',
   '[{"t": "Conferir e limpar os banheiros e a sala de Spa às 11h, 14h e 17h."},
     {"t": "Aguar as plantas às segundas e quintas."},
     {"t": "Limpar gradis e produtos às segundas, quartas e sextas."},
     {"t": "Limpar a porta de vidro e a área do Head Spa todos os dias."},
     {"t": "Ligar e conferir o VIX da área gourmet às 11:30."},
     {"t": "Almoço das 12h às 13h."}]',
   1, to_char(hoje(), 'DD/MM/YYYY'), null, 11);

/* ---------------- 2. Rotinas ---------------- */
update rotinas set pop_id = 'POP-11' where id in ('PLA', 'GRD', 'POR', 'AMB');
-- gerar_dia usa a escala mesmo com o rodízio desligado: por isso as linhas saem
update rotinas set rodizio = false where id in ('PLA', 'GRD', 'POR');
delete from rodizio_escala where rotina_id in ('PLA', 'GRD', 'POR');

update rotina_janelas set responsavel = 'magda', substituto = null where rotina_id in ('ABR', 'PLA', 'GRD', 'POR', 'GOU') and ativo;
update rotina_janelas set responsavel = 'magda', substituto = case when inicio >= '17:00' then 'suellen' end where rotina_id = 'AMB' and ativo;
update rotina_janelas set responsavel = 'jessica', substituto = 'suellen' where rotina_id in ('REC', 'FEC') and ativo;

-- Fechamento: caixa e comandas de um lado, limpeza final do outro
insert into rotina_itens (id, rotina_id, ordem, texto, foto, critico)
select 'LIM.i' || (substr(id, 6)::int - 4), 'LIM', substr(id, 6)::int - 4, texto, foto, critico from rotina_itens
where id in ('FEC.i5', 'FEC.i6', 'FEC.i7', 'FEC.i8', 'FEC.i9') on conflict (id) do nothing;
update rotina_itens set ativo = false where id in ('FEC.i5', 'FEC.i6', 'FEC.i7', 'FEC.i8', 'FEC.i9');
update rotinas set titulo = 'Caixa e comandas' where id = 'FEC';
update rotinas set conferir = false where id in ('REC', 'FEC'); -- a responsável é quem confere
update rotina_itens set texto = 'Presença da equipe CLT registrada' where id = 'ALI.i2';

/* ---------------- 3. Lembrete e Informações da casa ---------------- */
update lembretes set texto = 'Almoço da Suellen: Magda cobre até 15h' where hora = '14:00' and texto like 'Almoço da Suellen%';
update config_textos set valor = valor || '{
  "horario": "Segunda a sexta, 09h às 20h. Sábado, 09h às 18h.",
  "reunioes": [["Segunda", "14:00 às 15:00", "Gestão", "Semanal"], ["Segunda", "19:00 às 19:30", "Alinhamento semanal", "Semanal"],
    ["A combinar", "Agendado no app", "Encontro de técnicas com o Robson", "Convite: a participação é facultativa"],
    ["Terça", "09:30 às 11:30", "One-on-ones de 30 min: Magda 09:30, Suellen 11:00", "Semanal"],
    ["Quarta", "09:30 às 10:00", "One-on-one de 30 min: Jessica 09:30", "Semanal"]]}'::jsonb where chave = 'escala';
