/* 032 · proposta, aceite e texto vigente por parceiro */
import {after, before, beforeEach, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, lerCorte} from './ambiente.mjs';

let b;
const um = async (sql, p) => (await b.q(sql, p))[0];
const como = (id, sql, p) => b.como(id, () => b.q(sql, p));
const propor = async (pop = 'POP-05', texto = 'Novo', dias = 15) => (await como('victor', `select propor_padrao($1, $2, hoje() + $3::int) id`, [pop, {passos: [{t: texto}]}, dias]))[0].id;
const responder = (id, p, r = 'aceito') => como(id, 'select responder_proposta($1, $2)', [p, r]);
const tem = async (id, dias, texto = 'Novo', pop = 'POP-05') => JSON.stringify((await um('select texto_vigente($1, $2, hoje() + $3::int) t', [pop, id, dias])).t).includes(`"${texto}"`);

before(async () => {
  b = await abrirBanco({ate: '028'});
  await b.exec(lerCorte('entrega-1.sql'));
  await b.aplicar('029', '032');
});
after(() => b?.fechar());
beforeEach(() => b.exec(`delete from pop_respostas; delete from pop_propostas; delete from notificacoes`));

test('a base guarda o texto que o parceiro via na ativação', async () => {
  const ids = (await b.q('select pop_id from pop_base_parceiro order by 1')).map(r => r.pop_id);
  assert.ok(ids.includes('POP-05') && ids.includes('POP-00') && ids.includes('POP-12') && !ids.includes('POP-11'));
});

test('antecedência mínima de 15 dias, e só o sócio que edita publica', async () => {
  await assert.rejects(propor('POP-05', 'Novo', 14), /15 dias/);
  for (const id of ['jessica', 'robson', 'breno'])
    await assert.rejects(como(id, `select propor_padrao('POP-05', '{}', hoje() + 15)`), /sócio/i, id);
  await propor();
  await assert.rejects(propor(), /aberta/);
});

test('aceite, recusa e silêncio', async () => {
  const p = await propor();
  await responder('breno', p);
  await responder('daniel', p, 'nao_aceito');
  assert.deepEqual([await tem('breno', 14), await tem('breno', 15), await tem('daniel', 15), await tem('durval', 15)], [false, true, false, false]);
  assert.equal(await tem('magda', 0), false);
});

test('quem recusou pode aceitar depois; aceite não se desfaz; toque duplo grava uma resposta', async () => {
  const p = await propor();
  await responder('breno', p, 'nao_aceito');
  await responder('breno', p);
  await responder('breno', p);
  assert.equal((await um(`select count(*)::int n from pop_respostas where resposta = 'aceito'`)).n, 1);
  await assert.rejects(responder('breno', p, 'nao_aceito'), /desfeito/);
});

test('resposta depois da vigência vale do aceite em diante, nunca antes', async () => {
  const p = await propor();
  await b.q('update pop_propostas set vigencia = hoje() - 5 where id = $1', [p]);
  assert.equal(await tem('breno', 0), false);
  await responder('breno', p);
  assert.deepEqual([await tem('breno', -1), await tem('breno', 0)], [false, true]);
});

test('só parceiro responde', async () => {
  const p = await propor();
  for (const id of ['jessica', 'robson', 'magda', 'victor']) await assert.rejects(responder(id, p), /parceiro/i, id);
});

test('para o sócio que atende, vale na vigência, sem resposta', async () => {
  await propor();
  assert.deepEqual([await tem('robson', 14), await tem('robson', 15)], [false, true]);
});

test('editar o POP para a equipe CLT não muda o texto do parceiro', async () => {
  await como('victor', `select salvar_pop('POP-06', $1, false)`, [{passos: [{t: 'Só CLT'}]}]);
  await como('victor', `select salvar_pop('POP-06', $1, true)`, [{passos: [{t: 'Só CLT 2'}]}]);
  assert.equal(await tem('breno', 40, 'Só CLT 2', 'POP-06'), false);
  assert.equal(await tem('magda', 0, 'Só CLT 2', 'POP-06'), true);
});

test('o texto anterior vem do banco, não do app', async () => {
  const p = await propor();
  const {a, n} = await um('select anterior a, novo n from pop_propostas where id = $1', [p]);
  assert.equal(a.titulo, n.titulo);
  assert.ok(a.passos.length > 1 && n.passos.length === 1);
});

test('POP novo não tem texto anterior e só aparece para quem aceitou, na vigência', async () => {
  await b.exec(`insert into pops (id, titulo, area, cargos) values ('POP-90', 'Novo', 'barbeiros', '{barbeiro}')`);
  try {
    const p = await propor('POP-90', 'Regra');
    assert.equal((await um('select anterior from pop_propostas where id = $1', [p])).anterior, null);
    await responder('breno', p);
    const vejo = async id => (await como(id, `select pop_id from meus_padroes() where pop_id = 'POP-90'`)).length;
    assert.equal(await vejo('breno'), 0);
    await b.q('update pop_propostas set vigencia = hoje() where id = $1', [p]);
    assert.deepEqual([await vejo('breno'), await vejo('daniel')], [1, 0]);
  } finally { await b.exec(`delete from pop_respostas; delete from pop_propostas; delete from pops where id = 'POP-90'`); }
});

test('proposta cancelada nunca vigora, e não se cancela depois da vigência', async () => {
  const p = await propor();
  await responder('breno', p);
  await como('victor', 'select cancelar_proposta($1)', [p]);
  assert.equal(await tem('breno', 30), false);
  await assert.rejects(responder('daniel', p), /cancelada/);
  const q = await propor();
  await b.q('update pop_propostas set vigencia = hoje() where id = $1', [q]);
  await assert.rejects(como('victor', 'select cancelar_proposta($1)', [q]), /vigência/);
});

test('cada parceiro lê as próprias respostas; os sócios, todas; a gerente, nenhuma', async () => {
  const p = await propor();
  await responder('breno', p); await responder('daniel', p, 'nao_aceito');
  const n = async id => (await como(id, 'select count(*)::int n from pop_respostas'))[0].n;
  assert.deepEqual([await n('breno'), await n('daniel'), await n('victor'), await n('robson'), await n('jessica'), await n('magda')], [1, 1, 2, 2, 0, 0]);
  assert.equal((await como('jessica', 'select count(*)::int n from pop_propostas'))[0].n, 0);
});

test('a resposta guarda o dia, não a hora; publicar avisa os parceiros', async () => {
  const p = await propor();
  assert.deepEqual((await b.q(`select pessoa_id from notificacoes order by 1`)).map(r => r.pessoa_id), ['breno', 'daniel', 'durval', 'heberth']);
  await responder('breno', p);
  assert.equal((await um(`select to_char(em at time zone 'America/Recife', 'HH24:MI') h from pop_respostas`)).h, '12:00');
});

test('funções internas fechadas para o app', async () => {
  await assert.rejects(como('breno', `select texto_vigente('POP-05', 'daniel', hoje())`), /permission denied/);
});
