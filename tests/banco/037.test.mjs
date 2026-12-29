/* 037 · grades fora da rotina; limpeza com a Magda, lounge e copa com a Suellen */
import {after, before, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, lerCorte} from './ambiente.mjs';

const SEGUNDA = '2040-12-10';
let b;
before(async () => {
  b = await abrirBanco({ate: '028'});
  await b.exec(lerCorte('entrega-1.sql'));
  await b.aplicar('029', '037');
  await b.q('select gerar_dia($1)', [SEGUNDA]);
});
after(() => b?.fechar());

const quem = async r => (await b.q('select distinct pessoa_id p from execucoes where rotina_id = $1 and data = $2 order by 1', [r, SEGUNDA])).map(x => x.p);
const itens = async r => (await b.q('select id from rotina_itens where rotina_id = $1 and ativo order by ordem', [r])).map(x => x.id);

test('as rotinas das grades saem, sem apagar o histórico', async () => {
  assert.deepEqual(await b.q(`select id, ativo from rotinas where id in ('GAB', 'GFE') order by 1`), [{id: 'GAB', ativo: false}, {id: 'GFE', ativo: false}]);
  assert.deepEqual([await quem('GAB'), await quem('GFE')], [[], []]);
});

test('as limpezas são da Magda', async () => {
  for (const r of ['AMB', 'POR', 'PLA', 'GRD', 'GOU', 'LIM']) assert.deepEqual(await quem(r), ['magda'], r);
  assert.deepEqual(await itens('AMB'), ['AMB.i1', 'AMB.i2']);
  assert.deepEqual(await itens('LIM'), ['LIM.i3', 'LIM.i4', 'LIM.i5']);
});

test('lounge e copa interna são da Suellen; o lavatório não fica com a Magda', async () => {
  assert.deepEqual(await quem('LCP'), ['suellen']);
  assert.deepEqual((await b.q(`select texto from rotina_itens where rotina_id = 'LCP' and ativo order by ordem`)).map(x => x.texto), ['Lounge organizado e bandejas limpas', 'Copa interna limpa e organizada']);
  assert.equal((await b.q(`select count(*)::int n from rotina_janelas where rotina_id = 'LCP' and ativo and responsavel = 'suellen'`))[0].n, 3);
  assert.deepEqual(await b.q(`select id from rotina_itens where ativo and texto ilike '%lavatório limpo%'`), []);
});
