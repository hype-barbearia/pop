-- Hype POP · 039 · toalhas: sai o controle de máquinas e fila, fica um padrão simples
-- Quem usa a última ou a penúltima toalha repõe, ou pede a um barbeiro mais livre. O app não marca nem mede nada.
-- Para o parceiro é obrigação nova: em produção, ela só vale depois de proposta e aceita pela tela do POP.
-- As tabelas da 034 ficam guardadas, sem acesso pelo app. Pode rodar mais de uma vez.

do $$
declare p pops;
  regra text := 'Quem usar a última ou a penúltima toalha repõe a máquina ou pede a um barbeiro mais livre que reponha.';
begin
  select * into p from pops where id = 'POP-13';
  if p.id is null then raise exception 'POP-13 não encontrado. Rode a 034 antes.'; end if;
  if p.passos -> 0 ->> 't' = regra then return; end if;
  insert into pop_versoes (pop_id, versao, conteudo) values (p.id, p.versao, to_jsonb(p)) on conflict do nothing;
  update pops set versao = versao + 1, atualizado = to_char(hoje(), 'DD/MM/YYYY'), quem = 'Barbeiros', frequencia = 'Sempre que as toalhas estiverem acabando',
    objetivo = 'Sempre ter toalha quente pronta.',
    passos = jsonb_build_array(
      jsonb_build_object('t', regra, 'crit', true),
      jsonb_build_object('t', 'Repor com as mãos limpas e só com toalha limpa, úmida, torcida e enrolada.'),
      jsonb_build_object('t', 'Toalha usada vai para o cesto da lavanderia e nunca volta para a máquina.', 'crit', true))
  where id = p.id;
end $$;

update recursos set estado = 'desligado', descricao = 'Retirado: as toalhas viraram só um padrão (POP-13).' where chave = 'toalhas';
revoke execute on function toalha_painel(), toalha_abrir(), toalha_fechar(), toalha_participar(boolean), toalha_minimo(int, int),
  toalha_carregada(int, int), toalha_agora_nao(int), toalha_definir_fila(text[]), toalha_configurar(int, int, int) from authenticated;
