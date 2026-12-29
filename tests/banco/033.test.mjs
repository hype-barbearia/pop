/* 033 · casos de padrão descumprido e disponibilidade com aceite */
import {after, before, beforeEach, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, lerCorte} from './ambiente.mjs';

let b;
const um = async (sql, p) => (await b.q(sql, p))[0];
const como = (id, sql, p) => b.como(id, () => b.q(sql, p));
const conta = async (id, t) => (await como(id, `select count(*)::int n from ${t}`))[0].n;
const abrir = async (pessoa = 'breno', pop = 'POP-05', quem = 'victor') => (await como(quem, `select abrir_caso($1, $2, 'Bancada fora do padrão') id`, [pessoa, pop]))[0].id;

before(async () => {
  b = await abrirBanco({ate: '028'});
  await b.exec(lerCorte('entrega-1.sql'));
  await b.aplicar('029', '033');
});
after(() => b?.fechar());
beforeEach(() => b.exec(`delete from casos_padrao; delete from disponibilidade_propostas; delete from notificacoes`));

test('conversa, notificação e decisão na ordem', async () => {
  const c = await abrir();
  await assert.rejects(como('victor', `select decidir_caso($1, 'x')`, [c]), /notificação/);
  await como('victor', `select notificar_caso($1, 'Texto')`, [c]);
  await assert.rejects(como('victor', `select notificar_caso($1, 'Texto')`, [c]), /já/);
  assert.equal((await um('select corrigir_ate - notificado_em d from casos_padrao where id = $1', [c])).d, 10);
  await assert.rejects(como('victor', `select decidir_caso($1, 'x')`, [c]), /a partir de/);
  await b.q('update casos_padrao set corrigir_ate = hoje() - 1 where id = $1', [c]);
  await como('robson', `select decidir_caso($1, 'Decisão')`, [c]);
  await como('victor', `select encerrar_caso($1, 'Fim')`, [c]);
  await assert.rejects(como('victor', `select encerrar_caso($1, 'Fim')`, [c]), /encerrado/);
  assert.equal((await um('select etapa from casos_padrao where id = $1', [c])).etapa, 'encerrado');
});

test('o parceiro lê e responde em todas as etapas, inclusive encerrado', async () => {
  const c = await abrir(), responde = t => como('breno', 'select responder_caso($1, $2)', [c, t]);
  await responde('1');
  await como('victor', `select notificar_caso($1, 'Texto')`, [c]); await responde('2');
  await como('victor', `select encerrar_caso($1, 'Fim')`, [c]); await responde('3');
  assert.equal(await conta('breno', 'casos_padrao'), 1);
  assert.equal((await como('breno', `select count(*)::int n from caso_eventos where tipo = 'resposta'`))[0].n, 3);
  await assert.rejects(como('daniel', `select responder_caso($1, 'x')`, [c]), /seu/);
});

test('outro parceiro, gerente (mesmo com substituta) e DEV não veem nem mexem', async () => {
  const c = await abrir();
  await b.q(`insert into ausencias (pessoa_id, inicio, fim, substituto) values ('jessica', hoje(), hoje(), 'magda')`);
  try {
    for (const id of ['daniel', 'jessica', 'magda', 'sistemas'])
      for (const t of ['casos_padrao', 'caso_eventos']) assert.equal(await conta(id, t), 0, `${id} ${t}`);
    for (const id of ['jessica', 'magda', 'daniel', 'breno', 'sistemas'])
      for (const sql of [`select abrir_caso('breno', 'POP-05', 'x')`, `select notificar_caso(${c}, 'x')`, `select decidir_caso(${c}, 'x')`, `select encerrar_caso(${c}, 'x')`])
        await assert.rejects(como(id, sql), /sócios/, `${id}: ${sql}`);
  } finally { await b.q(`delete from ausencias where pessoa_id = 'jessica'`); }
});

test('só há caso de padrão vigente, e só sobre parceiro', async () => {
  for (const p of ['magda', 'robson', 'victor']) await assert.rejects(abrir(p), /parceiro/i, p);
  await assert.rejects(abrir('breno', 'POP-04'), /não vale/);
});

test('repetição em até 90 dias pode ir da conversa à decisão', async () => {
  const c = await abrir();
  await como('victor', `select notificar_caso($1, 'x')`, [c]);
  await como('victor', `select encerrar_caso($1, 'x')`, [c]);
  await b.q('update casos_padrao set encerrado_em = hoje() - 90 where id = $1', [c]);
  const r = await abrir();
  assert.equal((await um('select repeticao_de from casos_padrao where id = $1', [r])).repeticao_de, c);
  await como('victor', `select decidir_caso($1, 'x')`, [r]);
  await b.exec('delete from casos_padrao where repeticao_de is not null');
  await b.q('update casos_padrao set encerrado_em = hoje() - 91 where id = $1', [c]);
  assert.equal((await um('select repeticao_de from casos_padrao where id = $1', [await abrir()])).repeticao_de, null);
});

test('o histórico do caso não se altera nem se apaga', async () => {
  await abrir();
  await assert.rejects(b.q(`update caso_eventos set texto = 'x'`), /não se altera/);
  await assert.rejects(b.q('delete from caso_eventos'), /não se altera/);
  await b.exec('delete from casos_padrao'); // apagar o caso inteiro (só o dono do banco) leva os eventos
});

test('o aviso ao parceiro não traz detalhes', async () => {
  const c = await abrir();
  await como('victor', `select notificar_caso($1, 'segredo')`, [c]);
  const n = await b.q('select pessoa_id, titulo, corpo from notificacoes');
  assert.ok(n.length >= 1 && n.every(x => x.pessoa_id === 'breno' && x.titulo === 'Há uma atualização no seu registro de padrão' && !x.corpo.includes('segredo')));
});

/* ---------------- Disponibilidade ---------------- */
const propor = async (quem, dias = 7, pessoa = 'breno', texto = 'Terça a sábado') => (await como(quem, 'select propor_disponibilidade($1, $2, hoje() + $3::int) id', [pessoa, texto, dias]))[0].id;
const vigente = async (dias = 0) => (await um(`select disponibilidade_vigente('breno', hoje() + $1::int) d`, [dias])).d;

test('mínimo de 7 dias; a gerente não propõe nem responde; ninguém responde à própria', async () => {
  await assert.rejects(propor('victor', 6), /7 dias/);
  await assert.rejects(propor('jessica'), /sócios/);
  await assert.rejects(propor('daniel'), /sócios/);
  const p = await propor('victor');
  await assert.rejects(propor('victor'), /aberta/);
  for (const id of ['victor', 'robson', 'jessica', 'daniel']) await assert.rejects(como(id, `select responder_disponibilidade($1, 'aceito')`, [p]), /responde/, id);
  await como('breno', `select responder_disponibilidade($1, 'aceito')`, [p]);
  await b.exec('delete from disponibilidade_propostas');
  const q = await propor('breno');
  await assert.rejects(como('breno', `select responder_disponibilidade($1, 'aceito')`, [q]), /responde/);
  await como('robson', `select responder_disponibilidade($1, 'aceito')`, [q]);
});

test('sem aceite vale a anterior; com aceite, muda na vigência ou no aceite, o que vier depois', async () => {
  await b.q(`update pessoas set disponibilidade = null where id = 'breno'`);
  await como('victor', `update pessoas set disponibilidade = 'Antiga' where id = 'breno'`);
  const p = await propor('victor');
  assert.equal(await vigente(30), 'Antiga');
  await como('breno', `select responder_disponibilidade($1, 'aceito')`, [p]);
  assert.deepEqual([await vigente(6), await vigente(7)], ['Antiga', 'Terça a sábado']);
  await b.q('update disponibilidade_propostas set vigencia = hoje() - 3 where id = $1', [p]);
  assert.deepEqual([await vigente(-1), await vigente(0)], ['Antiga', 'Terça a sábado']);
});

test('disponibilidade já cadastrada só muda por proposta', async () => {
  await assert.rejects(como('victor', `update pessoas set disponibilidade = 'Direto' where id = 'breno'`), /proposta/);
  await como('victor', `update pessoas set rotulo = rotulo, disponibilidade = disponibilidade where id = 'breno'`);
});

test('cada um lê a própria disponibilidade; os sócios, todas', async () => {
  await propor('victor');
  assert.deepEqual([await conta('breno', 'disponibilidade_propostas'), await conta('victor', 'disponibilidade_propostas'), await conta('daniel', 'disponibilidade_propostas'), await conta('jessica', 'disponibilidade_propostas')], [1, 1, 0, 0]);
});
