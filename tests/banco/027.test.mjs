/* 027 · substituto por horário e "Assumir" */
import {after, before, beforeEach, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, criarExecucao} from './ambiente.mjs';

let b;
before(async () => {
  b = await abrirBanco({ate: '027'});
  await b.q(`update pessoas set vinculo = 'clt' where id in ('jessica', 'magda', 'suellen')`);
  await b.q(`update rotina_janelas set responsavel = 'jessica', substituto = 'suellen' where rotina_id = 'REC'`);
});
after(() => b?.fechar());
beforeEach(() => b.exec(`delete from execucoes; delete from ausencias; update pessoas set folga = null where id in ('jessica', 'suellen')`));

const SEGUNDA = '2026-12-28';
const recDe = data => b.q(`select pessoa_id, titular_id from execucoes where rotina_id = 'REC' and data = $1`, [data]);
const quem = e => b.q('select pessoa_id, titular_id from execucoes where id = $1', [e]);
const recAberta = (extra = {}) => criarExecucao(b, {rotina: 'REC', pessoa: 'jessica', inicioMin: -5, prazoMin: 10, ...extra});
const assumir = (id, e) => b.como(id, () => b.q('select assumir_rotina($1)', [e]));
const ausentar = (de, ate, substituto = null) => b.como('victor', () => b.q(`select registrar_ausencia('jessica', $1, $2, 'Consulta', $3)`, [de, ate, substituto]));

test('assumir troca o responsável efetivo sem duplicar', async () => {
  const e = await recAberta();
  await assumir('suellen', e);
  await assumir('suellen', e); // toque duplo
  assert.deepEqual(await quem(e), [{pessoa_id: 'suellen', titular_id: 'jessica'}]);
});

test('só o substituto da janela assume', async () => {
  const e = await recAberta();
  await assert.rejects(assumir('magda', e), /não está autorizad/);
  assert.deepEqual(await quem(e), [{pessoa_id: 'jessica', titular_id: null}]);
});

test('substituto que não é CLT não assume', async () => {
  const e = await recAberta();
  await b.q(`update pessoas set vinculo = 'a_confirmar' where id = 'suellen'`);
  try { await assert.rejects(assumir('suellen', e), /não está autorizad/); }
  finally { await b.q(`update pessoas set vinculo = 'clt' where id = 'suellen'`); }
});

test('checklist concluído não pode ser assumido', async () => {
  const e = await recAberta();
  await b.q('update execucoes set concluida_em = now() where id = $1', [e]);
  await assert.rejects(assumir('suellen', e), /já concluído/);
});

test('os itens já marcados pela titular permanecem', async () => {
  const e = await recAberta();
  await b.como('jessica', () => b.q(`select marcar_item($1, 'REC.i1', true)`, [e]));
  await assumir('suellen', e);
  assert.deepEqual(await b.q('select item_id, por from execucao_itens where execucao_id = $1', [e]), [{item_id: 'REC.i1', por: 'jessica'}]);
  await b.como('suellen', () => b.q(`select marcar_item($1, 'REC.i3', true)`, [e]));
});

test('titular e substituta leem a execução, antes e depois de assumida', async () => {
  const e = await recAberta();
  const le = async id => (await b.como(id, () => b.q('select count(*)::int n from execucoes where id = $1', [e])))[0].n;
  assert.deepEqual([await le('jessica'), await le('suellen'), await le('magda'), await le('breno')], [1, 1, 0, 0]);
  await assumir('suellen', e);
  // sem o acesso de gerente, para provar que a titular lê por ser a titular
  await b.q(`update pessoas set papel = 'atendente' where id = 'jessica'`);
  try { assert.deepEqual([await le('jessica'), await le('suellen'), await le('magda')], [1, 1, 0]); }
  finally { await b.q(`update pessoas set papel = 'gerente' where id = 'jessica'`); }
});

test('gerar o dia de novo não recria a execução da titular depois de assumida', async () => {
  await b.q('select gerar_dia($1)', [SEGUNDA]);
  const [{id}] = await b.q(`select id from execucoes where rotina_id = 'REC' and data = $1`, [SEGUNDA]);
  await assumir('suellen', id);
  await b.q('select gerar_dia($1)', [SEGUNDA]);
  assert.deepEqual(await recDe(SEGUNDA), [{pessoa_id: 'suellen', titular_id: 'jessica'}]);
});

test('ausência sem substituto explícito usa o substituto da janela', async () => {
  await b.q(`insert into ausencias (pessoa_id, inicio, fim) values ('jessica', '2026-12-28', '2026-12-28')`);
  await b.q(`select gerar_dia('2026-12-28')`); await b.q(`select gerar_dia('2026-12-28')`);
  assert.deepEqual(await recDe(SEGUNDA), [{pessoa_id: 'suellen', titular_id: 'jessica'}]);
});

test('folga da titular leva ao substituto da janela', async () => {
  await b.q(`update pessoas set folga = 1 where id = 'jessica'`);
  await b.q('select gerar_dia($1)', [SEGUNDA]); await b.q('select gerar_dia($1)', [SEGUNDA]);
  assert.deepEqual(await recDe(SEGUNDA), [{pessoa_id: 'suellen', titular_id: 'jessica'}]);
});

test('sem folga nem ausência não há cobertura', async () => {
  await b.q('select gerar_dia($1)', [SEGUNDA]);
  assert.deepEqual(await recDe(SEGUNDA), [{pessoa_id: 'jessica', titular_id: null}]);
});

test('titular e substituta fora no mesmo dia: a rotina não nasce', async () => {
  await b.q(`update pessoas set folga = 1 where id in ('jessica', 'suellen')`);
  await b.q('select gerar_dia($1)', [SEGUNDA]);
  assert.deepEqual(await recDe(SEGUNDA), []);
});

test('ausência registrada depois da geração leva ao substituto da janela', async () => {
  await b.q('select gerar_dia($1)', [SEGUNDA]);
  await ausentar(SEGUNDA, SEGUNDA);
  assert.deepEqual(await recDe(SEGUNDA), [{pessoa_id: 'suellen', titular_id: 'jessica'}]);
  await b.q('select gerar_dia($1)', [SEGUNDA]);
  assert.equal((await recDe(SEGUNDA)).length, 1);
});

test('o substituto explícito da ausência prevalece sobre o da janela', async () => {
  await b.q('select gerar_dia($1)', [SEGUNDA]);
  await ausentar(SEGUNDA, '2026-12-29', 'magda');
  await b.q(`select gerar_dia('2026-12-29')`);
  for (const d of [SEGUNDA, '2026-12-29']) assert.deepEqual(await recDe(d), [{pessoa_id: 'magda', titular_id: 'jessica'}]);
});

test('ausência sem ninguém para cobrir retira do dia o que não começou', async () => {
  await b.q('select gerar_dia($1)', [SEGUNDA]);
  await ausentar(SEGUNDA, SEGUNDA);
  assert.deepEqual(await b.q(`select id from execucoes where rotina_id = 'RON' and data = $1`, [SEGUNDA]), []);
});

test('ausência não tira da titular o que ela já começou', async () => {
  const e = await recAberta();
  await b.como('jessica', () => b.q(`select marcar_item($1, 'REC.i1', true)`, [e]));
  await b.como('victor', () => b.q(`select registrar_ausencia('jessica', hoje(), hoje(), 'Saiu mais cedo')`));
  assert.deepEqual(await quem(e), [{pessoa_id: 'jessica', titular_id: null}]);
});

test('gerar_dia não gera GAB, GFE nem LIM, que nascem inativas', async () => {
  await b.q('select gerar_dia($1)', [SEGUNDA]); await b.q(`select gerar_dia('2027-01-02')`);
  assert.deepEqual(await b.q(`select id from execucoes where rotina_id in ('GAB', 'GFE', 'LIM')`), []);
  assert.deepEqual(await b.q(`select r.id, r.titulo, r.pop_id, r.ativo, r.conferir, to_char(j.inicio, 'HH24:MI') inicio, to_char(j.prazo, 'HH24:MI') prazo, j.dias, j.responsavel
    from rotinas r join rotina_janelas j on j.rotina_id = r.id where r.id in ('GAB', 'GFE', 'LIM') order by r.id, j.inicio desc`), [
    ['GAB', 'Grades abertas', 'POP-01', '08:30', '09:00', null],
    ['GFE', 'Grades fechadas', 'POP-09', '19:30', '19:50', [1, 2, 3, 4, 5]], ['GFE', 'Grades fechadas', 'POP-09', '17:30', '17:50', [6]],
    ['LIM', 'Limpeza final', 'POP-09', '20:00', '20:30', [1, 2, 3, 4, 5]], ['LIM', 'Limpeza final', 'POP-09', '18:00', '18:30', [6]],
  ].map(([id, titulo, pop_id, inicio, prazo, dias]) => ({id, titulo, pop_id, ativo: false, conferir: true, inicio, prazo, dias, responsavel: null})));
});

test('duas chamadas simultâneas deixam uma linha e um titular', async t => {
  const outra = await b.segundaConexao();
  if (!outra) return t.skip('precisa de duas conexões: rode com DATABASE_URL');
  const e = await recAberta();
  await Promise.all([assumir('suellen', e), outra.como('suellen', () => outra.q('select assumir_rotina($1)', [e]))]);
  assert.deepEqual(await quem(e), [{pessoa_id: 'suellen', titular_id: 'jessica'}]);
  assert.equal((await b.q('select count(*)::int n from execucoes'))[0].n, 1);
});

test('quem espera a trava vê a cobertura já feita, e não a refaz', async t => {
  const outra = await b.segundaConexao();
  if (!outra) return t.skip('precisa de duas conexões: rode com DATABASE_URL');
  const e = await recAberta();
  await b.exec('begin');
  await assumir('suellen', e);
  let terminou = false;
  const segunda = outra.como('suellen', () => outra.q('select assumir_rotina($1)', [e])).then(() => { terminou = true; });
  await new Promise(r => setTimeout(r, 300));
  assert.equal(terminou, false);
  await b.exec('commit');
  await segunda;
  assert.deepEqual(await quem(e), [{pessoa_id: 'suellen', titular_id: 'jessica'}]);
});
