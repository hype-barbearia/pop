-- Hype SuperApp · 033 · ajustes apontados pelo verificador de segurança do Supabase
-- Gatilho não precisa ser chamável pela API; funções auxiliares com search_path fixo.
revoke execute on function ao_converter() from public, anon, authenticated;
alter function ator_tipo() set search_path = public;
alter function exigir(boolean, text) set search_path = public;
alter function normalizar_telefone(text) set search_path = public;
alter function semana_de(date) set search_path = public;
alter function ts_recife(date, time) set search_path = public;
alter function dia_recife(timestamptz) set search_path = public;
alter function mes_de(date) set search_path = public;
alter function data_no_mes(date, integer) set search_path = public;
alter function inicio_quinzena(date) set search_path = public;
alter function fim_quinzena(date) set search_path = public;
