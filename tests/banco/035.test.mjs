/* 035 · fila de disponibilidade sem histórico e DAS publicado pela gestão */
import {after, before, beforeEach, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, lerCorte, uid} from './ambiente.mjs';

let b;
const como = (id, sql, p) => b.como(id, () => b.q(sql, p));
const conta = async (id, t, f = 'true', p) => (await como(id, `select count(*)::int n from ${t} where ${f}`, p))[0].n;
const declarar = id => como(id, 'select declarar_disponivel()');
const fila = async (id = 'suellen') => (await como(id, 'select pessoa_id from ver_fila() order by posicao')).map(r => r.pessoa_id);

before(async () => {
  b = await abrirBanco({ate: '028'});
  await b.exec(lerCorte('entrega-1.sql'));
  await b.aplicar('029', '035');
});
after(() => b?.fechar());
beforeEach(() => b.exec(`delete from fila_atendimento; delete from notificacoes`));

/* ---------------- Fila ---------------- */
test('ordem de declaração, toque duplo e pausa', async () => {
  for (const id of ['daniel', 'breno', 'daniel', 'robson']) await declarar(id);
  assert.deepEqual(await fila(), ['daniel', 'breno', 'robson']);
  await como('daniel', 'select pausar_disponibilidade()');
  await declarar('daniel');
  assert.deepEqual(await fila('jessica'), ['breno', 'robson', 'daniel']);
});

test('não sobra registro de ponto', async () => {
  assert.deepEqual(await b.q(`select column_name from information_schema.columns where table_name in ('fila_atendimento', 'fila_sinal') and data_type like 'timestamp%'`), []);
  await declarar('breno'); await como('breno', 'select pausar_disponibilidade()');
  assert.equal((await b.q(`select count(*)::int n from fila_atendimento`))[0].n, 0);
  assert.equal((await b.q(`select count(*)::int n from notificacoes`))[0].n, 0);
});

test('a fila de ontem não aparece e é apagada; o sinal muda a cada mudança', async () => {
  await declarar('breno'); await declarar('daniel');
  await b.exec(`update fila_atendimento set dia = hoje() - 1 where pessoa_id = 'breno'`);
  assert.deepEqual(await fila(), ['daniel']);
  await declarar('breno');
  assert.deepEqual(await fila(), ['daniel', 'breno']);
  await b.exec(`update fila_atendimento set dia = hoje() - 1 where pessoa_id = 'daniel'`);
  assert.equal((await b.q('select limpar_fila() n'))[0].n, 1);
  const v = async () => (await b.q('select versao from fila_sinal'))[0].versao, antes = await v();
  await como('breno', 'select pausar_disponibilidade()');
  assert.equal(await v(), antes + 1);
  assert.equal((await b.q(`select schedule from cron.job where jobname = 'hype_pop_fila'`))[0].schedule, '5 3 * * *');
});

test('quem se declara e quem vê', async () => {
  for (const id of ['magda', 'jessica', 'victor', 'sistemas']) await assert.rejects(declarar(id), /quem atende/, id);
  await declarar('breno');
  assert.equal((await como('breno', 'select minha_disponibilidade() d'))[0].d, true);
  assert.equal((await como('daniel', 'select minha_disponibilidade() d'))[0].d, false);
  await assert.rejects(como('breno', 'select * from ver_fila()'), /recepção/);
  for (const id of ['victor', 'robson', 'magda']) assert.deepEqual(await fila(id), ['breno'], id);
  for (const id of ['breno', 'jessica', 'victor']) assert.equal(await conta(id, 'fila_atendimento'), 0, id);
});

test('duas declarações ao mesmo tempo recebem ordens diferentes', async t => {
  const c2 = await b.segundaConexao();
  if (!c2) return t.skip('precisa de duas conexões: rode com DATABASE_URL');
  await Promise.all([declarar('breno'), c2.como('daniel', () => c2.q('select declarar_disponivel()'))]);
  assert.equal((await b.q('select count(distinct ordem)::int n from fila_atendimento'))[0].n, 2);
});

/* ---------------- DAS ---------------- */
const enviar = (id, nome) => como(id, `insert into storage.objects (bucket_id, name, owner_id) values ('documentos', $1, $2)`, [nome, uid(id)]);
const publicar = async (nome, pessoa = 'breno', quem = 'jessica') => { await enviar(quem, nome); return (await como(quem, `select publicar_das($1, '2026-12-01', $2) id`, [pessoa, nome]))[0].id; };
const abre = async (id, nome) => conta(id, 'storage.objects', 'name = $1', [nome]);
const limpar = () => b.exec(`delete from documentos_fiscais; delete from storage.objects`);

test('só o destinatário e a gestão abrem o comprovante; um aviso, sem valor', async () => {
  await limpar();
  const arq = 'breno/das/2026-12-9f1c.pdf';
  await publicar(arq);
  const r = {};
  for (const id of ['breno', 'jessica', 'victor', 'robson', 'daniel', 'magda', 'sistemas']) r[id] = await abre(id, arq);
  assert.deepEqual(r, {breno: 1, jessica: 1, victor: 1, robson: 1, daniel: 0, magda: 0, sistemas: 0});
  assert.equal(await conta('sistemas', 'documentos_fiscais'), 0);
  assert.deepEqual(await b.q('select pessoa_id, titulo from notificacoes'), [{pessoa_id: 'breno', titulo: 'Comprovante do DAS de 12/2026 disponível'}]);
});

test('retirado, o destinatário não lê registro nem arquivo; a gestão lê os dois', async () => {
  await limpar();
  const arq = 'breno/das/2026-12-aaaa.pdf', id = await publicar(arq);
  await assert.rejects(como('jessica', `select retirar_das($1, '')`, [id]), /motivo/);
  await assert.rejects(como('breno', `select retirar_das($1, 'x')`, [id]), /gerente/);
  await como('jessica', `select retirar_das($1, 'Pessoa errada')`, [id]);
  assert.deepEqual([await abre('breno', arq), await conta('breno', 'documentos_fiscais')], [0, 0]);
  assert.deepEqual([await abre('jessica', arq), await conta('victor', 'documentos_fiscais')], [1, 1]);
});

test('publicar de novo mostra só o mais recente ao profissional', async () => {
  await limpar();
  await publicar('breno/das/2026-12-bbbb.pdf'); await publicar('breno/das/2026-12-cccc.pdf');
  assert.equal(await conta('breno', 'documentos_fiscais'), 1);
  assert.equal(await conta('jessica', 'documentos_fiscais'), 2);
  assert.equal(await abre('breno', 'breno/das/2026-12-bbbb.pdf'), 0);
});

test('quem publica, para quem e onde', async () => {
  await limpar();
  for (const id of ['breno', 'magda', 'sistemas']) await assert.rejects(como(id, `select publicar_das('breno', '2026-12-01', 'breno/das/x.pdf')`), /gerente/, id);
  await assert.rejects(como('jessica', `select publicar_das('magda', '2026-12-01', 'magda/das/x.pdf')`), /parceiro/);
  await assert.rejects(como('jessica', `select publicar_das('breno', '2026-12-01', 'daniel/das/x.pdf')`), /Arquivo/);
  await assert.rejects(como('jessica', `select publicar_das('breno', '2026-12-01', 'breno/das/inexistente.pdf')`), /Arquivo/);
  for (const nome of ['breno/nf.pdf', 'magda/das/x.pdf']) await assert.rejects(enviar('jessica', nome), /row-level security/, nome);
  await assert.rejects(como('breno', `select enviar_documento('2026-12-01', 'das', null, null, 'breno/das.pdf')`), e => e.code === 'HP001');
});

test('arquivo na pasta do DAS sem registro não abre para o profissional; o DAS antigo continua', async () => {
  await limpar();
  await enviar('jessica', 'breno/das/solto.pdf');
  assert.equal(await abre('breno', 'breno/das/solto.pdf'), 0);
  await enviar('breno', 'breno/antigo.pdf');
  await b.q(`insert into documentos_fiscais (pessoa_id, competencia, tipo, arquivo_path) values ('breno', '2026-10-01', 'das', 'breno/antigo.pdf')`);
  assert.deepEqual([await abre('breno', 'breno/antigo.pdf'), await conta('breno', 'documentos_fiscais')], [1, 1]);
});

test('o comprovante publicado não passa pela conferência de nota', async () => {
  await limpar();
  const id = await publicar('breno/das/2026-12-dddd.pdf');
  await assert.rejects(como('jessica', `select revisar_documento($1, 'aceita')`, [id]), /comprovante/);
});
