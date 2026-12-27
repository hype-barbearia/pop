/* 026 · vínculo explícito por pessoa */
import {after, before, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco} from './ambiente.mjs';

let b;
before(async () => { b = await abrirBanco({ate: '026'}); });
after(() => b?.fechar());

test('o vínculo inicial não presume CLT', async () => {
  const v = Object.fromEntries((await b.q('select id, vinculo from pessoas')).map(r => [r.id, r.vinculo]));
  assert.equal(v.breno, 'parceiro'); assert.equal(v.robson, 'socio'); assert.equal(v.victor, 'socio');
  assert.equal(v.sistemas, 'tecnico');
  for (const id of ['jessica', 'magda', 'suellen']) assert.equal(v[id], 'a_confirmar');
});

test('parceiro acompanha o vínculo e o app antigo continua funcionando', async () => {
  await b.q(`update pessoas set vinculo = 'clt' where id = 'breno'`);
  assert.equal((await b.q(`select parceiro from pessoas where id = 'breno'`))[0].parceiro, false);
  await b.q(`update pessoas set parceiro = true where id = 'breno'`);
  assert.equal((await b.q(`select vinculo from pessoas where id = 'breno'`))[0].vinculo, 'parceiro');
});

test('desmarcar parceiro no app antigo não presume CLT', async () => {
  await b.q(`update pessoas set parceiro = false where id = 'breno'`);
  assert.equal((await b.q(`select vinculo from pessoas where id = 'breno'`))[0].vinculo, 'a_confirmar');
  await b.q(`update pessoas set parceiro = true where id = 'breno'`);
});

test('pessoa nova: o app antigo grava parceiro, o novo grava o vínculo', async () => {
  const novos = await b.q(`insert into pessoas (id, nome, papel, parceiro, vinculo) values
    ('n1', 'Novo 1', 'barbeiro', true, default), ('n2', 'Novo 2', 'atendente', false, default), ('n3', 'Novo 3', 'barbeiro', false, 'parceiro'), ('n4', 'Novo 4', 'atendente', true, 'clt')
    returning id, vinculo, parceiro`);
  assert.deepEqual(novos, [{id: 'n1', vinculo: 'parceiro', parceiro: true}, {id: 'n2', vinculo: 'a_confirmar', parceiro: false},
    {id: 'n3', vinculo: 'parceiro', parceiro: true}, {id: 'n4', vinculo: 'clt', parceiro: false}]);
  await b.q(`delete from pessoas where id like 'n_'`);
});

test('quem pode receber rotina', async () => {
  await b.q(`update pessoas set vinculo = 'clt' where id = 'magda'`);
  const [r] = await b.q(`select pode_receber_rotina('magda','ABR') m, pode_receber_rotina('breno','ABR') b,
    pode_receber_rotina('robson','BFE') rb, pode_receber_rotina('robson','TEC') rt, pode_receber_rotina('suellen','ABR') s`);
  assert.deepEqual(r, {m: true, b: false, rb: false, rt: true, s: false});
  assert.deepEqual(await b.q(`select pode_receber_rotina('ninguem','ABR') p, e_clt('ninguem') c, vinculo_de('magda') v, vinculo_de('ninguem') n`), [{p: false, c: false, v: 'clt', n: null}]);
});

test('só os sócios são autorizados, inclusive o que atende', async () => {
  const autorizado = async id => (await b.como(id, () => b.q('select socio_autorizado() s')))[0].s;
  const r = {};
  for (const id of ['victor', 'robson', 'jessica', 'breno', 'sistemas']) r[id] = await autorizado(id);
  assert.deepEqual(r, {victor: true, robson: true, jessica: false, breno: false, sistemas: false});
});

test('o vínculo só muda pela mão do sócio, e só para valores conhecidos', async () => {
  assert.deepEqual(await b.como('breno', () => b.q(`update pessoas set vinculo = 'clt' where id = 'breno' returning id`)), []);
  assert.equal((await b.como('victor', () => b.q(`update pessoas set disponibilidade = 'terça a sábado' where id = 'breno' returning id`))).length, 1);
  await assert.rejects(b.q(`update pessoas set vinculo = 'pj' where id = 'breno'`), /pessoas_vinculo_check/);
});
