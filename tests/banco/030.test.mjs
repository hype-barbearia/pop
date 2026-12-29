/* 030 · textos dos POPs e rotinas da equipe CLT */
import {after, before, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, lerCorte} from './ambiente.mjs';

const SEGUNDA = '2040-12-10';
const ALTERADOS = ['POP-00', 'POP-01', 'POP-03', 'POP-04', 'POP-05', 'POP-09', 'POP-10'];
const ate029 = async () => {
  const b = await abrirBanco({ate: '028'});
  await b.exec(lerCorte('entrega-1.sql'));
  await b.aplicar('029', '029');
  return b;
};
let b, original;
const passos = async id => (await b.q('select passos from pops where id = $1', [id]))[0].passos.map(p => p.t);

before(async () => {
  b = await ate029();
  original = await b.q('select id, passos from pops order by id');
  await b.aplicar('030', '030');
});
after(() => b?.fechar());

/* ---------------- POPs ---------------- */
test('nenhum POP ativo fala em chegada, grades ou copa do parceiro', async () => {
  const t = JSON.stringify(await b.q(`select passos, quem from pops where ativo and cargos && '{todos,barbeiro}'`));
  assert.doesNotMatch(t, /08:50|10:50|grades|chegada dos barbeiros|servir água|one-on-ones? com (Breno|Durval)/i);
});

test('os textos antigos ficam guardados', async () => {
  const v = await b.q(`select pop_id, conteudo -> 'passos' passos from pop_versoes where versao = 1 order by 1`);
  assert.deepEqual(v.map(r => r.pop_id), ALTERADOS);
  for (const r of v) assert.deepEqual(r.passos, original.find(o => o.id === r.pop_id).passos, r.pop_id);
  assert.deepEqual((await b.q('select id from pops where versao = 2 order by 1')).map(r => r.id), ALTERADOS);
});

test('POP-01 e POP-09 passam à equipe CLT, com as grades', async () => {
  const p = Object.fromEntries((await b.q(`select id, cargos, quem from pops where id in ('POP-01', 'POP-09')`)).map(r => [r.id, r]));
  assert.deepEqual(p['POP-01'].cargos, ['atendente']);
  assert.equal(p['POP-01'].quem, 'Equipe CLT de abertura');
  assert.deepEqual(p['POP-09'].cargos, ['atendente', 'gerente']);
  assert.ok((await passos('POP-01')).includes('Abrir as grades (pessoa da equipe CLT definida na rotina).'));
  assert.ok((await passos('POP-09')).includes('Fechar as grades (pessoa da equipe CLT definida na rotina).'));
  assert.doesNotMatch(JSON.stringify([await passos('POP-01'), await passos('POP-09'), await passos('POP-03')]), /barbeiros?:|Breno|Durval|barbeiros de|chegada dos barbeiros/i);
});

test('atendimento e limpeza são POPs separados', async () => {
  const [at] = await b.q(`select titulo, quem from pops where id = 'POP-04'`), [li] = await b.q(`select titulo, area, cargos, quem, versao, ativo from pops where id = 'POP-11'`);
  assert.deepEqual(at, {titulo: 'Atendimento', quem: 'Suellen; Magda cobre'});
  assert.deepEqual(li, {titulo: 'Limpeza', area: 'atendimento', cargos: ['atendente'], quem: 'Magda', versao: 1, ativo: true});
  assert.doesNotMatch(JSON.stringify(await passos('POP-04')), /plantas|gradis|banheiros/i);
  assert.match(JSON.stringify(await passos('POP-11')), /plantas.*gradis.*VIX/is);
});

test('técnicas é convite, e as reuniões individuais são só da equipe CLT', async () => {
  const t = JSON.stringify(await passos('POP-10'));
  assert.doesNotMatch(t, /Breno|Daniel|Heberth|Durval/);
  for (const p of ['Magda', 'Suellen', 'Jessica']) assert.match(t, new RegExp(p));
  assert.match(t, /facultativa/);
  assert.match(JSON.stringify(await passos('POP-05')), /A participação é facultativa/);
});

/* ---------------- Rotinas ---------------- */
test('responsáveis e substitutos da equipe CLT', async () => {
  const r = await b.q(`select rotina_id r, to_char(inicio, 'HH24:MI') h, responsavel t, substituto s from rotina_janelas
    where ativo and rotina_id in ('ABR', 'PLA', 'GRD', 'POR', 'GOU', 'REC', 'AMB', 'FEC') order by 1, 2`);
  assert.deepEqual(r.map(x => [x.r, x.h, x.t, x.s].join(' ')), ['ABR 08:30 magda ', 'AMB 11:00 magda ', 'AMB 14:00 magda ', 'AMB 17:00 magda suellen',
    'FEC 18:00 jessica suellen', 'FEC 20:00 jessica suellen', 'GOU 11:30 magda ', 'GRD 10:00 magda ', 'PLA 10:00 magda ', 'POR 15:00 magda ', 'REC 09:00 jessica suellen']);
  assert.deepEqual(await b.q(`select id from rotinas where rodizio and ativo`), []);
  assert.deepEqual(await b.q(`select * from rodizio_escala where rotina_id in ('PLA', 'GRD', 'POR')`), []);
  assert.deepEqual((await b.q(`select id from rotinas where pop_id = 'POP-11' order by 1`)).map(x => x.id), ['AMB', 'GRD', 'PLA', 'POR']);
});

test('o fechamento se divide em caixa e limpeza final', async () => {
  const itens = async r => (await b.q('select id, texto from rotina_itens where rotina_id = $1 and ativo order by ordem', [r]));
  assert.deepEqual((await itens('FEC')).map(i => i.id), ['FEC.i1', 'FEC.i2', 'FEC.i3', 'FEC.i4']);
  assert.deepEqual((await itens('LIM')).map(i => i.texto), ['Copa limpa e organizada', 'Lavatório limpo e organizado', 'Salão limpo e organizado', 'Cafeteira limpa e pronta para a manhã', 'Banheiros conferidos']);
  assert.deepEqual(await b.q(`select id, titulo, conferir from rotinas where id in ('FEC', 'REC') order by 1`),
    [{id: 'FEC', titulo: 'Caixa e comandas', conferir: false}, {id: 'REC', titulo: 'Recepção aberta', conferir: false}]);
  assert.equal((await b.q(`select texto from rotina_itens where id = 'ALI.i2'`))[0].texto, 'Presença da equipe CLT registrada');
});

test('na segunda, cada horário da equipe CLT gera uma execução', async () => {
  await b.q('select gerar_dia($1)', [SEGUNDA]);
  const r = await b.q(`select j.rotina_id, to_char(j.inicio, 'HH24:MI') h, count(e.id)::int n from rotina_janelas j join rotinas r on r.id = j.rotina_id
    left join execucoes e on e.janela_id = j.id and e.data = $1 and e_clt(e.pessoa_id)
    where r.ativo and j.ativo and 1 = any(r.dias) and (j.dias is null or 1 = any(j.dias)) group by 1, 2 having count(e.id) <> 1`, [SEGUNDA]);
  assert.deepEqual(r, []);
  const abre = await b.q(`select distinct pessoa_id from execucoes where data = $1 and rotina_id in ('ABR', 'GAB')`, [SEGUNDA]);
  const limpa = await b.q(`select distinct pessoa_id from execucoes where data = $1 and rotina_id = 'LIM'`, [SEGUNDA]);
  assert.notDeepEqual(abre, limpa);
});

/* ---------------- Informações da casa ---------------- */
test('lembrete e informações da casa seguem o combinado novo', async () => {
  assert.equal((await b.q(`select texto from lembretes where hora = '14:00'`))[0].texto, 'Almoço da Suellen: Magda cobre até 15h');
  const [{valor}] = await b.q(`select valor from config_textos where chave = 'escala'`);
  assert.equal(valor.horario, 'Segunda a sexta, 09h às 20h. Sábado, 09h às 18h.');
  assert.ok(valor.posicoes);
  assert.doesNotMatch(JSON.stringify(valor), /Breno|Daniel|Heberth|Durval|08:50/);
});

/* ---------------- Texto já editado pela gestão ---------------- */
test('passo editado pela gestão faz a 030 falhar dizendo o POP, sem mudar nada', async () => {
  const c = await ate029();
  try {
    await c.q(`update pops set passos = jsonb_set(passos, '{3,t}', '"Aguar tudo"') || '[{"t": "Passo da gestão"}]' where id = 'POP-10'`);
    await assert.rejects(c.aplicar('030', '030'), /POP-10/);
    assert.deepEqual(await c.q('select pop_id from pop_versoes'), []);
    assert.deepEqual(await c.q(`select id from pops where id = 'POP-11' or versao > 1`), []);
    assert.equal((await c.q(`select titulo from rotinas where id = 'FEC'`))[0].titulo, 'Fechamento da barbearia');
  } finally { await c.fechar(); }
});

test('POP-11 já usado pela gestão faz a 030 falhar', async () => {
  const c = await ate029();
  try {
    await c.q(`insert into pops (id, titulo, area, cargos) values ('POP-11', 'Outro', 'gestao', '{todos}')`);
    await assert.rejects(c.aplicar('030', '030'), /POP-11/);
  } finally { await c.fechar(); }
});
