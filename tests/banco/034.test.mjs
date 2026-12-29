/* 034 · máquinas de toalha e fila por carga */
import {after, before, beforeEach, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, lerCorte} from './ambiente.mjs';

const ORDEM = ['breno', 'daniel', 'durval', 'heberth', 'robson'];
let b;
const como = (id, sql, p) => b.como(id, () => b.q(sql, p));
const painel = async (id = 'magda') => (await como(id, 'select toalha_painel() p'))[0].p;
const acao = async (id, f, args = []) => (await como(id, `select toalha_${f}(${args.map((_, k) => '$' + (k + 1)).join()}) p`, args))[0].p;
const maq = async (id, f, m) => acao(id, f, [m, (await painel(id)).maquinas[m - 1].versao]);
const passar = min => b.exec(`update toalha_maquinas set pronta_em = pronta_em - interval '${min} min', espera_desde = espera_desde - interval '${min} min'`);
const estado = async () => { const p = await painel(); return [...p.maquinas.map(m => m.estado), p.proximo?.id || null]; };
const ligar = () => b.exec(`update toalha_maquinas set capacidade = 20, minimo = 5, aquecimento_min = 30; update recursos set estado = 'todos' where chave = 'toalhas'`);
const zerar = async () => {
  await b.exec(`delete from notificacoes; delete from toalha_fila; update toalha_controle set carga = 0, chamada = null; update toalha_maquinas set estado = 'vazia', pronta_em = null, espera_desde = null`);
  await como('victor', 'select toalha_definir_fila($1)', [ORDEM]);
};
const hojeTodos = async () => { for (const id of ORDEM) await acao(id, 'participar', [true]); };

before(async () => {
  b = await abrirBanco({ate: '028'});
  await b.exec(lerCorte('entrega-1.sql'));
  await b.aplicar('029', '034');
  await ligar();
  const [{id}] = await como('victor', `select propor_padrao('POP-13', '{}', hoje() + 15) id`);
  for (const p of ['breno', 'daniel', 'durval', 'heberth']) await como(p, `select responder_proposta($1, 'aceito')`, [id]);
  await b.q(`update pop_propostas set vigencia = hoje() where id = $1`, [id]);
});
after(() => b?.fechar());
beforeEach(zerar);

test('um dia inteiro', async () => {
  const confere = async (esperado, passo) => assert.deepEqual(await estado(), esperado, passo);
  await hojeTodos();
  await acao('magda', 'abrir'); await maq('magda', 'carregada', 1); await maq('magda', 'carregada', 2);
  await confere(['aquecendo', 'aquecendo', 'breno'], 'abertura');
  await passar(30); await confere(['em_uso', 'pronta', 'breno'], '30 min');
  await maq('breno', 'minimo', 1); await confere(['no_minimo', 'em_uso', 'breno'], 'mínimo na 1');
  await acao('breno', 'agora_nao', [(await painel('breno')).carga]); await confere(['no_minimo', 'em_uso', 'daniel'], 'agora não');
  await maq('daniel', 'carregada', 1); await confere(['aquecendo', 'em_uso', 'breno'], 'Daniel carrega');
  await acao('durval', 'participar', [false]); await maq('breno', 'minimo', 2); await confere(['aquecendo', 'no_minimo', 'breno'], 'mínimo na 2');
  await passar(30); await confere(['em_uso', 'no_minimo', 'breno'], '1 pronta');
  await maq('breno', 'minimo', 1); await maq('heberth', 'carregada', 2); await confere(['no_minimo', 'aquecendo', 'breno'], 'Heberth carrega a 2');
  await maq('suellen', 'carregada', 1); await confere(['aquecendo', 'aquecendo', 'breno'], 'recepção carrega a 1');
  await acao('magda', 'fechar'); await confere(['vazia', 'vazia', null], 'fechamento');
  await hojeTodos();
  const ordem = [];
  for (let k = 0; k < 5; k++) { const p = await painel(); ordem.push(p.proximo.id); await acao(p.proximo.id, 'agora_nao', [p.carga]); }
  assert.deepEqual(ordem, ['breno', 'durval', 'robson', 'daniel', 'heberth']);
});

test('a mesma confirmação não avança a fila duas vezes', async () => {
  await hojeTodos(); await acao('magda', 'abrir');
  const v = (await painel('breno')).maquinas[0].versao;
  await acao('breno', 'carregada', [1, v]);
  const p1 = await painel('breno');
  await acao('breno', 'carregada', [1, v]);
  assert.deepEqual(await painel('breno'), p1);
  assert.equal(p1.proximo.id, 'daniel');
});

test('só o próximo, a equipe CLT ou, com as duas no mínimo, quem estiver livre carrega', async () => {
  await hojeTodos(); await maq('magda', 'carregada', 1);
  await assert.rejects(maq('durval', 'carregada', 2), /vez de Breno/);
});

test('a outra entra em uso quando ficar pronta, mesmo com o app fechado', async () => {
  await hojeTodos(); await maq('magda', 'carregada', 1); await passar(30);
  await maq('magda', 'carregada', 2); await maq('breno', 'minimo', 1);
  assert.deepEqual((await estado()).slice(0, 2), ['no_minimo', 'aquecendo']);
  await passar(30);
  assert.equal((await estado())[1], 'em_uso');
});

test('todos sem poder: a recepção é chamada uma vez e a ordem não muda', async () => {
  await hojeTodos(); await acao('magda', 'abrir');
  const antes = await b.q('select pessoa_id, posicao from toalha_fila order by posicao');
  for (const id of ORDEM) await acao(id, 'agora_nao', [(await painel(id)).carga]);
  await b.q('select toalha_avisos()'); await b.q('select toalha_avisos()');
  const n = await b.q(`select pessoa_id from notificacoes where chave like 'toalha:rec:%' order by 1`);
  assert.deepEqual(n.map(x => x.pessoa_id), ['magda', 'suellen']);
  assert.equal((await painel('suellen')).chamar_recepcao, true);
  assert.deepEqual(await b.q('select pessoa_id, posicao from toalha_fila order by posicao'), antes);
});

test('"agora não" só vale para o próximo, com a carga atual', async () => {
  await hojeTodos();
  await assert.rejects(acao('daniel', 'agora_nao', [(await painel('daniel')).carga]), /sua vez/);
  await acao('breno', 'agora_nao', [99]);
  assert.equal((await painel()).proximo.id, 'breno');
});

test('aviso de espera: aos 20 minutos, sobre a máquina, uma vez', async () => {
  await hojeTodos(); await acao('magda', 'abrir');
  await passar(19); await b.q('select toalha_avisos()');
  assert.equal((await b.q('select count(*)::int n from notificacoes'))[0].n, 0);
  await passar(1); await b.q('select toalha_avisos()'); await b.q('select toalha_avisos()');
  const n = await b.q(`select pessoa_id, titulo || ' ' || corpo t from notificacoes order by chave`);
  assert.deepEqual(n.map(x => x.pessoa_id), ['jessica', 'jessica']);
  assert.match(n[0].t, /Máquina 1/);
  assert.doesNotMatch(n.map(x => x.t).join(), /Breno|Daniel|Durval|Heberth|Robson/);
});

test('fechamento com máquina aquecendo: vazia e sem aviso à noite', async () => {
  await hojeTodos(); await maq('magda', 'carregada', 1); await acao('magda', 'fechar');
  await passar(600); await b.q('select toalha_avisos()');
  assert.deepEqual((await estado()).slice(0, 2), ['vazia', 'vazia']);
  assert.equal((await b.q('select count(*)::int n from notificacoes'))[0].n, 0);
});

test('acesso: parceiro sem aceite, SPA, abrir e fechar, leitura direta', async () => {
  await b.q(`insert into pop_respostas (proposta_id, pessoa_id, resposta) select 0, 'breno', 'aceito' where false`);
  await b.q(`update pessoas set vinculo = 'parceiro', papel = 'barbeiro' where id = 'breno'`);
  const guardado = await b.q(`select * from pop_respostas where pessoa_id = 'heberth'`);
  await b.exec(`delete from pop_respostas where pessoa_id = 'heberth'`);
  try {
    await assert.rejects(acao('heberth', 'participar', [true]), /padrão/);
    await assert.rejects(maq('heberth', 'carregada', 1), /padrão|fila/);
  } finally { for (const r of guardado) await b.q('insert into pop_respostas (proposta_id, pessoa_id, resposta) values ($1, $2, $3)', [r.proposta_id, r.pessoa_id, r.resposta]); }
  for (const id of ['breno', 'victor']) await assert.rejects(acao(id, 'abrir'), /equipe CLT/, id);
  await assert.rejects(acao('breno', 'fechar'), /equipe CLT/);
  await b.q(`insert into pessoas (id, nome, papel, email, vinculo) values ('spa1', 'spa1', 'spa', 't.spa1@exemplo.invalid', 'parceiro')`);
  await assert.rejects(como('spa1', 'select toalha_painel()'), /acesso/);
  await assert.rejects(como('spa1', 'select toalha_abrir()'), /acesso/);
  for (const id of ['breno', 'victor', 'jessica'])
    for (const t of ['toalha_fila', 'toalha_controle']) assert.equal((await como(id, `select count(*)::int n from ${t}`))[0].n, 0, `${id} ${t}`);
  await assert.rejects(como('jessica', 'select toalha_definir_fila($1)', [ORDEM]), /sócio/);
});

test('recurso desligado ou só DEV recusa tudo, e não liga sem as medidas', async () => {
  try {
    for (const e of ['desligado', 'dev']) {
      await b.q(`update recursos set estado = $1 where chave = 'toalhas'`, [e]);
      for (const sql of ['select toalha_painel()', 'select toalha_abrir()', 'select toalha_fechar()', 'select toalha_participar(true)', 'select toalha_carregada(1, 0)', 'select toalha_minimo(1, 0)', 'select toalha_agora_nao(0)'])
        await assert.rejects(como('magda', sql), /desligad/, `${e} ${sql}`);
    }
    await b.exec(`update recursos set estado = 'desligado' where chave = 'toalhas'; update toalha_maquinas set minimo = null`);
    for (const e of ['todos', 'dev']) await assert.rejects(b.q(`update recursos set estado = $1 where chave = 'toalhas'`, [e]), /capacidade/);
  } finally { await ligar(); }
});

test('os itens de abertura e limpeza nascem inativos', async () => {
  assert.deepEqual(await b.q(`select id, ativo from rotina_itens where texto ilike '%toalha%' order by 1`), [{id: 'ABR.i9', ativo: false}, {id: 'LIM.i6', ativo: false}]);
});

test('duas cargas ao mesmo tempo: uma só', async t => {
  const c2 = await b.segundaConexao();
  if (!c2) return t.skip('precisa de duas conexões: rode com DATABASE_URL');
  await hojeTodos(); await acao('magda', 'abrir');
  const v = (await painel()).maquinas[0].versao;
  await Promise.all([como('breno', 'select toalha_carregada(1, $1)', [v]), c2.como('magda', () => c2.q('select toalha_carregada(1, $1)', [v]))]);
  assert.equal((await b.q('select carga from toalha_controle'))[0].carga, 1);
});
