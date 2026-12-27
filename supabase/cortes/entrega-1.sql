-- Hype POP · corte da entrega 1 · valores deste ambiente
-- Produção: substituir pelos valores confirmados pelo Victor antes de rodar.
-- Rodar depois da 028 e antes da 029. A 029 se recusa a rodar se faltar vínculo de alguém ativo ou
-- responsável CLT em GAB, GFE ou LIM. Pode rodar de novo. Horários por rotina e início, nunca por id de janela
-- (os ids são diferentes em cada ambiente).
--
-- Valores abaixo: FICTÍCIOS, da Homologação.

/* ---------------- Vínculo de cada pessoa ativa ---------------- */
update pessoas set vinculo = 'clt' where id in ('jessica', 'magda', 'suellen');
update pessoas set vinculo = 'parceiro' where id in ('breno', 'daniel', 'durval', 'heberth');
update pessoas set vinculo = 'socio' where id in ('victor', 'robson');
update pessoas set vinculo = 'tecnico' where id = 'sistemas';

/* ---------------- Responsável e substituto ----------------
   Sem substituto definido (null), a rotina fica sem "Assumir". Evitar a mesma pessoa na abertura e na limpeza final. */
update rotina_janelas set responsavel = 'magda', substituto = null where rotina_id = 'GAB' and inicio = '08:30';
update rotina_janelas set responsavel = 'suellen', substituto = null where rotina_id = 'GFE' and inicio = '19:30'; -- segunda a sexta
update rotina_janelas set responsavel = 'suellen', substituto = null where rotina_id = 'GFE' and inicio = '17:30'; -- sábado
update rotina_janelas set responsavel = 'suellen', substituto = null where rotina_id = 'LIM' and inicio = '20:00'; -- segunda a sexta
update rotina_janelas set responsavel = 'suellen', substituto = null where rotina_id = 'LIM' and inicio = '18:00'; -- sábado
