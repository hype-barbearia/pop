/* A base dos testes: as migrações 001 a 025 sobem do zero e os acessos se comportam como no Supabase. */
import {after, before, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, criarExecucao} from './ambiente.mjs';

let b;
before(async () => { b = await abrirBanco({ate: '025'}); });
after(() => b?.fechar());

test('migrações reproduzem as funções da produção', async () => {
  const [r] = await b.q(`select
    (select md5(prosrc) from pg_proc where proname = 'gerar_dia') g,
    (select md5(prosrc) from pg_proc where proname = 'gerar_notificacoes') n,
    (select md5(prosrc) from pg_proc where proname = 'marcar_item') m`);
  assert.deepEqual(r, {g: '4007ef766381d88492dd51e716a9893f', n: 'ed93810a3cbbad29f8a1a0a808a11cee', m: 'cf3123a6b3ca8a1d96848869345460fd'});
});

test('como() aplica a RLS da pessoa', async () => {
  await b.q(`select gerar_dia('2026-12-28')`);
  const [r] = await b.como('breno', () => b.q(`select eu(), (select count(*)::int from execucoes where pessoa_id <> 'breno') alheias`));
  assert.deepEqual(r, {eu: 'breno', alheias: 0});
});

test('como() devolve o papel de dono, inclusive depois de um erro', async () => {
  await assert.rejects(b.como('breno', () => b.q(`select gerar_dia('2026-12-28')`)), /permission denied/);
  assert.deepEqual(await b.q(`select current_user = session_user dono, eu()`), [{dono: true, eu: null}]);
});

test('nenhum e-mail real fica no banco de teste', async () => {
  assert.deepEqual(await b.q(`select id from pessoas where email not like 't.%@exemplo.invalid'`), []);
});

test('toda tabela de public tem RLS ligada', async () => {
  assert.deepEqual(await b.q(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`), []);
});

test('criarExecucao usa horários relativos a agora', async () => {
  const e = await criarExecucao(b, {rotina: 'REC', pessoa: 'magda', inicioMin: -5, prazoMin: 10});
  assert.deepEqual(await b.q(`select data = hoje() dia, inicio < now() comecou, prazo > now() aberta from execucoes where id = $1`, [e]), [{dia: true, comecou: true, aberta: true}]);
});

test('um arquivo com erro no fim não deixa nada pela metade', async () => {
  await assert.rejects(b.exec('create table pela_metade (id int); select 1/0;'), /division by zero/);
  assert.equal((await b.q(`select to_regclass('public.pela_metade') t`))[0].t, null);
});
