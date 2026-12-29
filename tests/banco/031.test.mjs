/* 031 · cargo Profissional de SPA, com acesso próprio */
import {after, before, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, criarExecucao, lerCorte, uid} from './ambiente.mjs';

const BLOQUEADAS = ['rotinas', 'rotina_janelas', 'rotina_itens', 'rotina_agendamentos', 'rodizio_escala', 'execucoes', 'execucao_itens',
  'cobrancas', 'lembretes', 'reposicao', 'ausencias', 'cultura_padroes', 'pop_versoes', 'pop_leituras'];
const FOTO = '0a1b2c3d-0000-4000-8000-000000000001';
const antes = {};
let b, execABR, registro;
const conta = async (id, tabela, filtro = 'true') => (await b.como(id, () => b.q(`select count(*)::int n from ${tabela} where ${filtro}`)))[0].n;
const comum = async () => Object.fromEntries(await Promise.all(['rotinas', 'pops', 'pessoas', 'reposicao', 'lembretes']
  .map(async t => [t, (await b.q(`select count(*)::int n from ${t}`))[0].n])));
const nova = async (id, vinculo = 'parceiro', papel = 'spa') => {
  await b.q(`insert into pessoas (id, nome, papel, email, vinculo) values ($1, $1, $2, 't.' || $1 || '@exemplo.invalid', $3)`, [id, papel, vinculo]);
  await b.q(`insert into auth.users (id, email, last_sign_in_at) values ($1, 't.' || $2 || '@exemplo.invalid', now())`, [uid(id), id]);
};

before(async () => {
  b = await abrirBanco({ate: '028'});
  await b.exec(lerCorte('entrega-1.sql'));
  await b.aplicar('029', '030');
  execABR = await criarExecucao(b, {rotina: 'ABR', pessoa: 'magda', inicioMin: -60, prazoMin: 40});
  await b.q(`insert into reposicao (item, pedido_por) values ('Álcool 70%', 'magda')`);
  await b.q(`insert into ausencias (pessoa_id, inicio, fim) values ('magda', '2027-01-04', '2027-01-04')`);
  await b.q(`insert into pop_versoes (pop_id, versao, conteudo) values ('POP-06', 1, '{}') on conflict do nothing`);
  await b.como('magda', () => b.q(`select assinar_pop('POP-01')`));
  for (const id of ['breno', 'magda', 'jessica']) antes[id] = {rotinas: await conta(id, 'rotinas'), pops: await conta(id, 'pops'), pessoas: await conta(id, 'pessoas'),
    reposicao: await conta(id, 'reposicao'), lembretes: await conta(id, 'lembretes')};
  await b.aplicar('031', '031');
  await nova('spa1');
  await nova('spa2');
});
after(() => b?.fechar());

test('SPA não lê a operação das outras funções', async () => {
  for (const id of ['spa1', 'spa2']) for (const t of BLOQUEADAS) assert.equal(await conta(id, t), 0, `${id}: ${t}`);
  await assert.rejects(b.como('spa1', () => b.q(`select marcar_item($1, 'ABR.i1', true)`, [execABR])), e => e.code === 'HP001');
});

test('SPA lê só os padrões do SPA', async () => {
  assert.deepEqual((await b.como('spa1', () => b.q('select id from pops'))).map(r => r.id), ['POP-12']);
  const [p] = await b.q(`select titulo, area, cargos, quem, passos from pops where id = 'POP-12'`);
  assert.deepEqual([p.titulo, p.area, p.cargos, p.quem], ['Padrões do SPA', 'atendimento', ['spa'], 'Profissional de SPA']);
  assert.equal(p.passos.length, 5);
  assert.deepEqual(p.passos.map(x => !!x.crit), [false, true, true, false, false]);
});

test('conta de SPA com e-mail exige vínculo confirmado', async () => {
  await assert.rejects(b.q(`insert into pessoas (id, nome, papel, email, vinculo) values ('spa3', 'Teste', 'spa', 'x@exemplo.invalid', 'a_confirmar')`), /vínculo/);
  await assert.rejects(b.q(`update pessoas set vinculo = 'a_confirmar' where id = 'spa2'`), /vínculo/);
  await assert.rejects(b.q(`update pessoas set papel = 'spa', email = 'y@exemplo.invalid', vinculo = 'a_confirmar' where id = 'sistemas'`), /vínculo/);
});

test('SPA nunca recebe checklist, mesmo registrada como CLT', async () => {
  await nova('spa4', 'clt');
  try {
    assert.equal((await b.q(`select pode_receber_rotina('spa4', 'ABR') p`))[0].p, false);
    assert.equal(await criarExecucao(b, {rotina: 'ABR', pessoa: 'spa4', inicioMin: 0, prazoMin: 30}), undefined);
    for (const t of ['rotinas', 'execucoes', 'reposicao']) assert.equal(await conta('spa4', t), 0, t);
  } finally { await b.q(`delete from pessoas where id = 'spa4'`); }
});

test('a foto da sala é da profissional de SPA; a da bancada, de quem atende na cadeira', async () => {
  await assert.rejects(b.como('spa1', () => b.q(`select registrar_foto_estacao('bancada', $1)`, [`estacao/spa1/${FOTO}.jpg`])), /cadeira/);
  for (const id of ['breno', 'magda']) await assert.rejects(b.como(id, () => b.q(`select registrar_foto_estacao('sala', $1)`, [`estacao/${id}/${FOTO}.jpg`])), /SPA/);
  await b.como('spa1', () => b.q(`select registrar_foto_estacao('sala', $1)`, [`estacao/spa1/${FOTO}.jpg`]));
  const le = {};
  for (const id of ['spa1', 'victor', 'robson', 'spa2', 'jessica', 'breno']) le[id] = await conta(id, 'fotos_estacao');
  assert.deepEqual(le, {spa1: 1, victor: 1, robson: 1, spa2: 0, jessica: 0, breno: 0});
});

test('SPA lê só os próprios valores, documentos e registros de clientes, e responde a eles', async () => {
  await b.q(`insert into nf_valores (pessoa_id, periodo, valor) values ('spa1', '2026-12-01', 100), ('spa2', '2026-12-01', 200), ('breno', '2026-12-01', 300)`);
  [{id: registro}] = await b.como('jessica', () => b.q(`select registrar_cliente('reclamacao', 'Sala fria', 'spa1') id`));
  await b.como('jessica', () => b.q(`select registrar_cliente('elogio', 'Ótima', 'spa2')`));
  await b.como('spa1', () => b.q(`select enviar_documento('2026-12-01', 'nfse', '1', 100, 'spa1/nf.pdf')`));
  assert.equal(await conta('spa1', 'nf_valores'), 1);
  assert.equal(await conta('spa1', 'documentos_fiscais'), 1);
  assert.equal(await conta('spa1', 'ocorrencias'), 1);
  assert.equal(await conta('spa2', 'documentos_fiscais'), 0);
  await b.como('spa1', () => b.q(`select responder_registro($1, 'Vou ajustar.')`, [registro]));
  assert.equal(await conta('spa1', 'ocorrencia_acoes'), 1);
  assert.equal(await conta('spa2', 'ocorrencia_acoes'), 0);
});

test('SPA não abre ocorrência, não pede reposição e não registra cliente', async () => {
  const msg = /Profissional de SPA/;
  await assert.rejects(b.como('spa1', () => b.q(`select abrir_ocorrencia('x', '', 'Equipe', null)`)), msg);
  await assert.rejects(b.como('spa1', () => b.q(`select pedir_reposicao('Óleo')`)), msg);
  await assert.rejects(b.como('spa1', () => b.q(`select registrar_cliente('elogio', 'x', 'spa1')`)), msg);
  assert.equal((await b.como('spa1', () => b.q('select garantir_dia() n')))[0].n, 0); // o app chama ao abrir: não é erro
});

test('SPA lê de pessoas só a si, a gerência e os sócios', async () => {
  assert.deepEqual((await b.como('spa1', () => b.q('select id from pessoas order by id'))).map(r => r.id), ['jessica', 'spa1', 'victor']);
});

test('arquivos do balde: SPA não vê a foto de referência dos checklists', async () => {
  await b.q(`insert into storage.objects (bucket_id, name, owner_id) values ('fotos', 'ref/ABR.i1.jpg', 'x')`);
  assert.equal(await conta('spa1', 'storage.objects', `name like 'ref/%'`), 0);
  assert.equal(await conta('magda', 'storage.objects', `name like 'ref/%'`), 1);
});

test('barbeiros e CLT continuam lendo o que liam antes', async () => {
  for (const [id, v] of Object.entries(antes)) {
    assert.equal(await conta(id, 'rotinas'), v.rotinas, id);
    assert.equal(await conta(id, 'lembretes'), v.lembretes, id);
    assert.equal(await conta(id, 'pops'), v.pops + 1, id);       // o POP-12 é novo
    assert.equal(await conta(id, 'pessoas'), v.pessoas + 2, id); // spa1 e spa2
  }
  assert.equal(await conta('magda', 'pop_leituras', `pessoa_id = 'magda'`), 1);
});

test('o lembrete da nota fala em profissional, e o texto de SPA começa vazio', async () => {
  assert.equal((await b.q(`select nf_descricao_spa d from regras where id = 1`))[0].d, '');
  assert.equal((await b.q(`select count(*)::int n from pg_proc where proname = 'lembretes_fiscais' and prosrc like '%o barbeiro%'`))[0].n, 0);
});
