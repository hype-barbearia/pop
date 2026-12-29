/* 029 · corte dos controles de parceiros */
import {after, before, beforeEach, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, criarExecucao, lerCorte} from './ambiente.mjs';

const SEGUNDA = '2040-12-10', SABADO = '2040-12-15';
const PARCEIROS = ['breno', 'daniel', 'durval', 'heberth'];
const TODOS = ['breno', 'daniel', 'jessica', 'magda', 'robson', 'sistemas', 'suellen', 'victor'];
const HP001 = e => e.code === 'HP001' && e.message === 'Esta ação saiu do app e não foi registrada.';

let b, antes, execBIN, execBFE, execRobson, execABR, ocChecklist, ocCLT, docDAS, ocEspaco, avisosAntes, avisosDepois;
const contagens = async () => (await b.q(`select (select count(*)::int from execucoes) execucoes, (select count(*)::int from execucao_itens) itens,
  (select count(*)::int from cobrancas) cobrancas, (select count(*)::int from ocorrencias) ocorrencias, (select count(*)::int from cultura_registros) cultura`))[0];
const conta = async (id, tabela, filtro = 'true') => (await b.como(id, () => b.q(`select count(*)::int n from ${tabela} where ${filtro}`)))[0].n;
const ausencias = async () => (await b.q('select count(*)::int n from ausencias'))[0].n;
const ontem = async (rotina, pessoa) => { // vencida ontem, sem conclusão
  const [{d}] = await b.q('select hoje() - 1 d');
  return criarExecucao(b, {rotina, pessoa, inicioMin: -1500, prazoMin: -1440, data: d});
};

before(async () => {
  b = await abrirBanco({ate: '028'});
  await b.exec(lerCorte('entrega-1.sql'));
  // O que existia antes do corte
  execBIN = await criarExecucao(b, {rotina: 'BIN', pessoa: 'breno', inicioMin: -100, prazoMin: -90});
  await b.q(`update execucoes set concluida_em = now() - interval '80 min' where id = $1`, [execBIN]);
  execBFE = await criarExecucao(b, {rotina: 'BFE', pessoa: 'breno', inicioMin: -60, prazoMin: -40});
  await b.como('breno', () => b.q(`select marcar_item($1, 'BFE.i1', false, 'Sem tempo')`, [execBFE]));
  await b.como('jessica', () => b.q('select cobrar($1)', [execBFE]));
  execRobson = await criarExecucao(b, {rotina: 'BFE', pessoa: 'robson', inicioMin: -60, prazoMin: -40});
  execABR = await criarExecucao(b, {rotina: 'ABR', pessoa: 'magda', inicioMin: -60, prazoMin: -40});
  await b.como('magda', () => b.q(`select marcar_item($1, 'ABR.i6', false, 'Acabou o café')`, [execABR]));
  for (const [r, p] of [['BFE', 'breno'], ['ABR', 'magda']]) {
    const e = await ontem(r, p);
    await b.q(`insert into execucao_itens (execucao_id, item_id, ok, obs, por) values ($1, $2, false, 'x', $3)`, [e, r + '.i1', p]);
  }
  [{id: ocChecklist}] = await b.q('select id from ocorrencias where execucao_id = $1', [execBFE]);
  [{id: ocCLT}] = await b.q('select id from ocorrencias where execucao_id = $1', [execABR]);
  for (const p of ['breno', 'magda']) await b.como('jessica', () => b.q(`select registrar_cultura($1, null, 'desvio', 'Conversa paralela')`, [p]));
  [{id: docDAS}] = await b.q(`insert into documentos_fiscais (pessoa_id, competencia, tipo, arquivo_path) values ('breno', '2026-11-01', 'das', 'breno/das.pdf') returning id`);
  await b.q(`insert into ausencias (pessoa_id, inicio, fim, motivo) values ('daniel', '2026-12-01', '2026-12-02', 'Viagem')`);
  [{id: ocEspaco}] = await b.q(`insert into ocorrencias (data, origem, titulo, criado_por, responsavel_id, prazo) values (hoje() - 1, 'Equipe', 'Lâmpada queimada', 'jessica', 'breno', hoje() + 3) returning id`);
  await b.q('select gerar_notificacoes()');
  await b.q(`select notificar('breno', 'das:breno:2026-12-18', 'DAS', '')`);
  avisosAntes = (await b.q('select chave from notificacoes')).map(n => n.chave);
  antes = await contagens();
  await b.aplicar('029', '029');
  avisosDepois = (await b.q('select chave from notificacoes')).map(n => n.chave);
});
after(() => b?.fechar());
beforeEach(() => b?.exec('delete from notificacoes'));

/* ---------------- Recusas e histórico ---------------- */
for (const [nome, quem, sql] of [
  ['marcar', 'breno', `select marcar_item($1, 'BFE.i1', true, null, 'x.jpg')`],
  ['desmarcar', 'breno', `select desmarcar_item($1, 'BFE.i1')`],
  ['concluir', 'breno', `select concluir($1)`],
  ['cobrar', 'jessica', `select cobrar($1)`],
  ['conferir', 'jessica', `select conferir($1, 'ok')`],
  ['refazer', 'victor', `select conferir($1, 'refazer', 'x')`],
  ['anotar', 'victor', `select anotar_reuniao($1, 'x')`],
  ['assumir', 'suellen', `select assumir_rotina($1)`],
]) test(`${nome} é recusado como ação descontinuada`, async () => {
  await assert.rejects(b.como(quem, () => b.q(sql, [execBFE])), HP001);
});

test('parceiro não age nem em execução da equipe CLT', async () => {
  await assert.rejects(b.como('breno', () => b.q(`select marcar_item($1, 'ABR.i1', true)`, [execABR])), HP001);
  await assert.rejects(b.como('breno', () => b.q('select concluir(gen_random_uuid())')), HP001);
});

test('o histórico continua gravado e fora do alcance do app', async () => {
  assert.deepEqual(await contagens(), antes);
  for (const id of ['breno', 'jessica', 'victor', 'robson', 'sistemas'])
    assert.equal(await conta(id, 'execucoes', `pessoa_id = 'breno'`), 0, id);
});

test('itens e cobranças do parceiro também somem, e a bancada antiga do Robson', async () => {
  for (const id of TODOS) {
    assert.equal(await conta(id, 'execucao_itens', `execucao_id = '${execBFE}'`), 0, id);
    assert.equal(await conta(id, 'cobrancas', `execucao_id = '${execBFE}'`), 0, id);
    assert.equal(await conta(id, 'execucoes', `id = '${execRobson}'`), 0, id);
  }
});

test('a equipe CLT continua vendo e executando o que é dela', async () => {
  assert.equal(await conta('magda', 'execucoes', `id = '${execABR}'`), 1);
  assert.equal(await conta('jessica', 'execucoes', `id = '${execABR}'`), 1);
  await b.como('magda', () => b.q(`select marcar_item($1, 'ABR.i1', true)`, [execABR]));
  await b.como('magda', () => b.q(`select desmarcar_item($1, 'ABR.i1')`, [execABR]));
  await b.como('jessica', () => b.q('select cobrar($1)', [execABR]));
  await b.q('delete from cobrancas where execucao_id = $1', [execABR]);
});

test('mudar o vínculo não traz o histórico de volta', async () => {
  await b.q(`update pessoas set vinculo = 'clt' where id = 'breno'`);
  try {
    assert.equal(await conta('jessica', 'execucoes', `pessoa_id = 'breno'`), 0);
    // nem uma ausência nova repassa a execução antiga a outra pessoa
    await b.como('jessica', () => b.q(`select registrar_ausencia('breno', hoje(), hoje(), 'x', 'magda')`));
    assert.deepEqual(await b.q('select pessoa_id, acompanha from execucoes where id = $1', [execBFE]), [{pessoa_id: 'breno', acompanha: false}]);
    await assert.rejects(b.q(`update execucoes set pessoa_id = 'magda' where id = $1`, [execBFE]), HP001);
  } finally {
    await b.exec(`delete from ausencias where pessoa_id = 'breno'; update pessoas set vinculo = 'parceiro' where id = 'breno'`);
  }
});

test('fechar o dia não apaga o histórico do parceiro', async () => {
  await b.como('jessica', () => b.q(`select fechar_dia(hoje(), 'Feriado')`));
  await b.q('delete from dias_fechados');
  assert.equal((await b.q('select count(*)::int n from execucoes where id = $1', [execRobson]))[0].n, 1);
  assert.deepEqual(await contagens(), antes);
});

/* ---------------- O corte só roda completo ---------------- */
test('a 029 não roda com pessoa ativa a confirmar nem com rotina nova sem responsável CLT', async () => {
  const c = await abrirBanco({ate: '028'});
  try {
    const intacto = async () => {
      assert.deepEqual(await c.q(`select column_name from information_schema.columns where table_name = 'execucoes' and column_name = 'acompanha'`), []);
      assert.deepEqual(await c.q(`select id from rotinas where id in ('BIN', 'BIS', 'BIF', 'GRA', 'BFE', 'INF') and not ativo`), []);
    };
    await assert.rejects(c.aplicar('029', '029'), e => /Jessica/.test(e.message) && /Magda/.test(e.message) && /Suellen/.test(e.message) && /GAB 08:30/.test(e.message) && /GFE 17:30/.test(e.message) && /LIM 20:00/.test(e.message));
    await intacto();
    await c.exec(lerCorte('entrega-1.sql'));
    await c.q(`update rotina_janelas set responsavel = 'breno' where rotina_id = 'GFE' and inicio = '19:30'`);
    await assert.rejects(c.aplicar('029', '029'), e => /GFE 19:30/.test(e.message) && !/GAB|LIM|Jessica/.test(e.message));
    await intacto();
    await c.q(`update rotina_janelas set responsavel = 'suellen' where rotina_id = 'GFE'`);
    await c.q(`update rotina_janelas set ativo = false where rotina_id = 'LIM'`);
    await assert.rejects(c.aplicar('029', '029'), e => /LIM/.test(e.message) && !/GAB|GFE/.test(e.message));
    await c.q(`update rotina_janelas set ativo = true where rotina_id = 'LIM'`);
    await c.aplicar('029', '029');
  } finally { await c.fechar(); }
});

/* ---------------- Geração ---------------- */
test('gerar_dia de segunda e de sábado só cria para CLT, mais Robson em reunião', async () => {
  await b.exec(`insert into rotinas (id, titulo, cada_papel) values ('NOV', 'Rotina nova', 'barbeiro'); insert into rotina_janelas (rotina_id, inicio, prazo) values ('NOV', '10:00', '10:30')`);
  try {
    await b.como('victor', () => b.q(`select agendar('TEC', $1, '19:30', '20:30', 'robson')`, [SEGUNDA]));
    for (const d of [SEGUNDA, SABADO]) await b.q('select gerar_dia($1)', [d]);
    const r = await b.q(`select distinct e.data, e.pessoa_id, vinculo_de(e.pessoa_id) v, case when e.pessoa_id = 'robson' then e.rotina_id end rotina, e.acompanha
      from execucoes e where e.data in ($1, $2) order by 1, 2`, [SEGUNDA, SABADO]);
    assert.deepEqual(r.filter(x => x.v !== 'clt'), [{data: SEGUNDA, pessoa_id: 'robson', v: 'socio', rotina: 'TEC', acompanha: true}]);
    assert.ok(r.some(x => x.data === SABADO && x.v === 'clt'));
    assert.ok(r.every(x => x.acompanha));
    assert.deepEqual(await b.q(`select rotina_id, pessoa_id from execucoes where data = $1 and rotina_id in ('GAB', 'GFE', 'LIM', 'NOV') order by 1`, [SEGUNDA]),
      [{rotina_id: 'GAB', pessoa_id: 'magda'}, {rotina_id: 'GFE', pessoa_id: 'suellen'}, {rotina_id: 'LIM', pessoa_id: 'suellen'}]);
  } finally {
    await b.exec(`delete from execucoes where data in ('${SEGUNDA}', '${SABADO}'); delete from rotina_agendamentos; delete from rotinas where id = 'NOV'`);
  }
});

test('rotina descontinuada não volta', async () => {
  for (const id of ['BIN', 'BIS', 'BIF', 'GRA', 'GRB', 'BFE', 'INF'])
    await assert.rejects(b.q('update rotinas set ativo = true where id = $1', [id]), /descontinuada/, id);
  await assert.rejects(b.como('victor', () => b.q(`update rotinas set ativo = true, descontinuada = false where id = 'BIN'`)), /descontinuada/);
  await b.como('victor', () => b.q(`update rotinas set titulo = titulo where id = 'BIN'`));
  assert.deepEqual(await b.q(`select id from rotina_itens where ativo and id in ('REC.i2', 'RON.i9', 'TEC.i2', 'O1T.i1', 'O1T.i3', 'O1T.i4', 'O1Q.i1')`), []);
  assert.equal((await b.q(`select count(*)::int n from rotinas where ativo and id in ('GAB', 'GFE', 'LIM')`))[0].n, 3);
});

/* ---------------- Agenda, ausência e cobertura ---------------- */
test('agendar com parceiro é recusado', async () => {
  await assert.rejects(b.como('victor', () => b.q(`select agendar('TEC', $1, '19:30', '20:30', 'breno')`, [SEGUNDA])), /equipe CLT/);
  await assert.rejects(b.como('victor', () => b.q(`select agendar('ABR', $1, '08:00', '08:30', 'robson')`, [SEGUNDA])), /equipe CLT/);
  assert.deepEqual(await b.q('select id from rotina_agendamentos'), []);
});

test('ausência de parceiro é recusada, sem gravar nada', async () => {
  const n = await ausencias();
  await assert.rejects(b.como('jessica', () => b.q(`select registrar_ausencia('breno', $1, $1, 'x')`, [SEGUNDA])), /Ausência é só da equipe CLT/);
  assert.equal(await ausencias(), n);
});

test('ausência CLT com substituto parceiro é recusada, sem gravar nada', async () => {
  const n = await ausencias();
  await assert.rejects(b.como('victor', () => b.q(`select registrar_ausencia('magda', $1, $1, 'x', 'breno')`, [SEGUNDA])), /Quem cobre precisa ser da equipe CLT/);
  assert.equal(await ausencias(), n);
});

test('ausência antiga com substituto parceiro cai no substituto do horário', async () => {
  await b.exec(`update rotina_janelas set substituto = 'suellen' where rotina_id = 'ABR'; insert into ausencias (pessoa_id, inicio, fim, substituto) values ('magda', '${SEGUNDA}', '${SEGUNDA}', 'breno')`);
  try {
    await b.q('select gerar_dia($1)', [SEGUNDA]);
    assert.deepEqual(await b.q(`select pessoa_id, titular_id from execucoes where rotina_id = 'ABR' and data = $1`, [SEGUNDA]), [{pessoa_id: 'suellen', titular_id: 'magda'}]);
    assert.deepEqual(await b.q('select id from execucoes where data = $1 and not e_clt(pessoa_id)', [SEGUNDA]), []);
  } finally {
    await b.exec(`delete from execucoes where data = '${SEGUNDA}'; delete from ausencias where pessoa_id = 'magda'; update rotina_janelas set substituto = null where rotina_id = 'ABR'`);
  }
});

test('assumir continua funcionando para a equipe CLT', async () => {
  await b.exec(`update rotina_janelas set responsavel = 'jessica', substituto = 'suellen' where rotina_id = 'REC'`);
  const e = await criarExecucao(b, {rotina: 'REC', pessoa: 'jessica', inicioMin: -5, prazoMin: 10});
  await b.como('suellen', () => b.q('select assumir_rotina($1)', [e]));
  assert.deepEqual(await b.q('select pessoa_id, titular_id, acompanha from execucoes where id = $1', [e]), [{pessoa_id: 'suellen', titular_id: 'jessica', acompanha: true}]);
  await assert.rejects(b.q(`update execucoes set pessoa_id = 'breno' where id = $1`, [e]), /Quem cobre precisa ser da equipe CLT/);
  await b.q('delete from execucoes where id = $1', [e]);
});

test('parceiro como substituto antigo da gerente não vira gestor', async () => {
  await b.q(`insert into ausencias (pessoa_id, inicio, fim, substituto) values ('jessica', hoje(), hoje(), 'breno')`);
  try {
    assert.equal((await b.como('breno', () => b.q('select sou_gestor() g')))[0].g, false);
    assert.deepEqual(await b.q('select * from gerentes_do_dia(hoje())'), []);
    await b.q(`update ausencias set substituto = 'magda' where pessoa_id = 'jessica'`);
    assert.equal((await b.como('magda', () => b.q('select sou_gestor() g')))[0].g, true);
    assert.deepEqual(await b.q('select gerentes_do_dia g from gerentes_do_dia(hoje())'), [{g: 'magda'}]);
  } finally { await b.q(`delete from ausencias where pessoa_id = 'jessica'`); }
});

/* ---------------- Avisos ---------------- */
test('execução aberta e vencida do parceiro não gera aviso para ninguém', async () => {
  await b.q('select gerar_notificacoes()');
  assert.deepEqual(await b.q(`select chave from notificacoes where chave like '%' || $1 || '%' or chave like '%' || $2 || '%' or pessoa_id = any($3) or titulo like '%Breno%'`, [execBFE, execBIN, PARCEIROS]), []);
});

test('execução CLT vencida gera os avisos de atraso', async () => {
  await b.q('select gerar_notificacoes()');
  const chaves = (await b.q('select chave from notificacoes')).map(n => n.chave);
  assert.ok(chaves.includes('atr:' + execABR));
  assert.ok(chaves.includes(`atrg:${execABR}:jessica`));
});

test('quem vira parceiro com checklist aberto não recebe atraso nem cobrança', async () => {
  await b.q(`update pessoas set vinculo = 'parceiro' where id = 'magda'`);
  try {
    await b.q('select gerar_notificacoes()');
    assert.deepEqual((await b.q('select chave from notificacoes')).filter(n => n.chave.includes(execABR)), []);
    await assert.rejects(b.como('jessica', () => b.q('select cobrar($1)', [execABR])), HP001);
  } finally { await b.q(`update pessoas set vinculo = 'clt' where id = 'magda'`); }
});

test('avisos antigos sobre o parceiro saem do app; os da equipe CLT ficam', async () => {
  const doParceiro = c => c.includes(execBFE) || c.startsWith('cob:') || c.startsWith('das:');
  assert.ok(avisosAntes.some(c => c === 'atr:' + execBFE) && avisosAntes.some(c => c.startsWith('cob:')));
  assert.deepEqual(avisosDepois.filter(doParceiro), []);
  assert.ok(avisosDepois.includes('atr:' + execABR));
});

test('ocorrência em aberto com prazo para parceiro volta à gerência, com cópia guardada', async () => {
  assert.deepEqual(await b.q('select responsavel_id, prazo, historico_parceiro from ocorrencias where id = $1', [ocEspaco]), [{responsavel_id: null, prazo: null, historico_parceiro: false}]);
  assert.equal((await b.q('select responsavel_id from privado.arquivo_responsaveis where ocorrencia_id = $1', [ocEspaco]))[0].responsavel_id, 'breno');
  assert.equal(await conta('jessica', 'ocorrencias', `id = ${ocEspaco}`), 1);
});

/* ---------------- Relatórios ---------------- */
test('histórico, relatório e falhas ignoram o que não é acompanhado', async () => {
  const comoVictor = sql => b.como('victor', () => b.q(sql));
  const pessoas = async sql => [...new Set((await comoVictor(sql)).map(r => r.pessoa_id))];
  assert.deepEqual(await pessoas('select pessoa_id from historico(28)'), ['magda']);
  assert.deepEqual(await pessoas('select pessoa_id from relatorio(hoje() - 7, hoje())'), ['magda']);
  for (const f of ['falhas_itens(7)', 'falhas_periodo(hoje() - 7, hoje())']) {
    const itens = (await comoVictor(`select item_id from ${f}`)).map(r => r.item_id);
    assert.ok(itens.includes('ABR.i6'), f);
    assert.deepEqual(itens.filter(i => i.startsWith('BFE')), [], f);
  }
  assert.deepEqual(await b.como('breno', () => b.q('select * from historico(28)')), []);
});

test('o resumo do dia conta só o que é acompanhado', async () => {
  const [{t}] = await b.q('select resumo_do_dia(hoje()) t');
  assert.match(t, /\(0 de 1\)\. Com atraso: 0\. Não feitos: 1\. Ocorrências: 1\./);
});

/* ---------------- Acesso e atividade ---------------- */
test('status da equipe e diagnóstico não mostram atividade do parceiro', async () => {
  const st = Object.fromEntries((await b.como('victor', () => b.q('select pessoa_id, ultimo_acesso from status_equipe()'))).map(r => [r.pessoa_id, r.ultimo_acesso]));
  assert.equal(st.breno, null); assert.ok('breno' in st); assert.ok(st.magda);
  await b.q(`select notificar('breno', 'nf:x', 'Nota fiscal', ''), notificar('magda', 'ini:x', 'Hora do checklist', '')`);
  await b.q(`insert into push_inscricoes (endpoint, pessoa_id, p256dh, auth) values ('e1', 'breno', 'x', 'x'), ('e2', 'magda', 'x', 'x') on conflict do nothing`);
  await b.como('breno', () => b.q(`select registrar_erro('falhou', 'tela')`));
  const [{d}] = await b.como('sistemas', () => b.q('select dev_diagnostico() d'));
  assert.equal(d.acessos.find(a => a.pessoa_id === 'breno').ultimo_acesso, null);
  assert.ok(d.acessos.find(a => a.pessoa_id === 'magda').ultimo_acesso);
  assert.deepEqual(d.avisos.ultimos.map(n => n.pessoa_id), ['magda']);
  assert.equal(d.aparelhos.find(a => a.pessoa_id === 'breno').ultimo, null);
  assert.equal(d.erros.find(e => e.msg === 'falhou').pessoa_id, null);
  assert.equal(d.checklists_hoje, 1);
});

test('as ausências antigas do parceiro ficam gravadas e fora do alcance do app', async () => {
  assert.equal((await b.q(`select count(*)::int n from ausencias where pessoa_id = 'daniel'`))[0].n, 1);
  for (const id of TODOS) assert.equal(await conta(id, 'ausencias', `pessoa_id = 'daniel'`), 0, id);
});

test('turno e folga de quem não é CLT saem da ficha e ficam arquivados', async () => {
  assert.deepEqual(await b.q(`select id from pessoas where vinculo <> 'clt' and (turno is not null or folga is not null)`), []);
  assert.deepEqual(await b.q(`select turno, folga, rotulo from privado.arquivo_turnos where pessoa_id = 'breno'`), [{turno: 'abertura, 08:50', folga: 3, rotulo: 'Barbeiro de abertura'}]);
  assert.deepEqual(await b.q(`select distinct rotulo from pessoas where vinculo = 'parceiro'`), [{rotulo: 'Barbeiro parceiro'}]);
  assert.equal((await b.q(`select turno from pessoas where id = 'magda'`))[0].turno, 'abertura, 08:30');
  await assert.rejects(b.como('victor', () => b.q('select * from privado.arquivo_turnos')), /permission denied/);
});

/* ---------------- Cultura e ocorrências ---------------- */
test('cultura só se registra e só se lê sobre CLT', async () => {
  for (const p of ['breno', 'robson']) await assert.rejects(b.como('jessica', () => b.q(`select registrar_cultura($1, null, 'destaque')`, [p])), /equipe CLT/, p);
  for (const id of TODOS) assert.equal(await conta(id, 'cultura_registros', `pessoa_id = 'breno'`), 0, id);
  assert.equal(await conta('magda', 'cultura_registros', `pessoa_id = 'magda'`), 1);
});

test('abrir ocorrência com parceiro envolvido ou responsável é recusado', async () => {
  const msg = /Use o registro de cliente\. Padrão do parceiro é tratado com os sócios\./;
  await assert.rejects(b.como('jessica', () => b.q(`select abrir_ocorrencia('x', 'breno', 'Equipe', null)`)), msg);
  await assert.rejects(b.como('jessica', () => b.q(`select abrir_ocorrencia('x', '', 'Equipe', null, null, 'breno')`)), msg);
  await assert.rejects(b.como('magda', () => b.q(`select abrir_ocorrencia('x', 'breno', 'Equipe', null)`)), msg);
  await assert.rejects(b.como('jessica', () => b.q(`select ajustar_ocorrencia($1, 'breno', $2)`, [ocCLT, SEGUNDA])), msg);
  const [{id}] = await b.como('jessica', () => b.q(`select abrir_ocorrencia('Vidro trincado', 'magda', 'Equipe', null, null, 'suellen') id`));
  await b.q('delete from ocorrencias where id = $1', [id]);
});

test('registro de cliente sobre parceiro: leem a gerência, os sócios e o próprio', async () => {
  const [{id}] = await b.como('jessica', () => b.q(`select registrar_cliente('reclamacao', 'Demorou', 'breno') id`));
  const le = {};
  for (const p of ['jessica', 'victor', 'robson', 'breno', 'daniel', 'magda']) le[p] = await conta(p, 'ocorrencias', `id = ${id}`);
  assert.deepEqual(le, {jessica: 1, victor: 1, robson: 1, breno: 1, daniel: 0, magda: 0});
  await b.como('breno', () => b.q(`select responder_registro($1, 'Peço desculpas.')`, [id]));
  assert.equal(await conta('jessica', 'ocorrencia_acoes', `ocorrencia_id = ${id}`), 1);
  await b.q('delete from ocorrencias where id = $1', [id]);
});

test('ocorrência de checklist antiga do parceiro fica gravada e invisível para todos', async () => {
  assert.deepEqual(await b.q('select historico_parceiro from ocorrencias where id = $1', [ocChecklist]), [{historico_parceiro: true}]);
  await b.q(`insert into ocorrencia_acoes (ocorrencia_id, por, texto) values ($1, 'jessica', 'x')`, [ocChecklist]);
  for (const id of TODOS) {
    assert.equal(await conta(id, 'ocorrencias', `id = ${ocChecklist}`), 0, id);
    assert.equal(await conta(id, 'ocorrencia_acoes', `ocorrencia_id = ${ocChecklist}`), 0, id);
  }
  assert.equal(await conta('jessica', 'ocorrencias', `id = ${ocCLT}`), 1);
  await assert.rejects(b.como('jessica', () => b.q(`select registrar_acao($1, 'x')`, [ocChecklist])), HP001);
  await assert.rejects(b.como('jessica', () => b.q(`select ajustar_ocorrencia($1, 'magda', $2)`, [ocChecklist, SEGUNDA])), HP001);
});

test('o que o parceiro registra não guarda a hora', async () => {
  const hora = `to_char(em at time zone 'America/Recife', 'HH24:MI:SS') h, (em at time zone 'America/Recife')::date = hoje() dia`;
  const [{id}] = await b.como('breno', () => b.q(`select registrar_cliente('elogio', 'Cliente gostou', 'breno') id`));
  await b.como('breno', () => b.q(`select responder_registro($1, 'Obrigado')`, [id]));
  const [{r}] = await b.como('breno', () => b.q(`select pedir_reposicao('Lâmina') r`));
  const meioDia = [{h: '12:00:00', dia: true}];
  assert.deepEqual(await b.q(`select ${hora} from ocorrencias where id = $1`, [id]), meioDia);
  assert.deepEqual(await b.q(`select ${hora} from ocorrencia_acoes where ocorrencia_id = $1`, [id]), meioDia);
  assert.deepEqual(await b.q(`select ${hora} from reposicao where id = $1`, [r]), meioDia);
  const [{m}] = await b.como('magda', () => b.q(`select pedir_reposicao('Café') m`));
  assert.equal((await b.q(`select em > now() - interval '1 min' and em <= now() agora from reposicao where id = $1`, [m]))[0].agora, true);
  await b.exec(`delete from ocorrencias where id = ${id}; delete from reposicao`);
});

/* ---------------- Fiscal ---------------- */
test('o DAS não é mais pedido nem recebido; a nota fiscal continua', async () => {
  await assert.rejects(b.como('breno', () => b.q(`select enviar_documento('2026-12-01', 'das', null, null, 'breno/das2.pdf')`)), HP001);
  await b.q('update regras set nf_exigir_das = true where id = 1'); // nem se alguém religar a regra
  await b.q('select lembretes_fiscais()');
  const chaves = (await b.q('select chave from notificacoes')).map(n => n.chave);
  assert.deepEqual(chaves.filter(c => /^das(atr)?:/.test(c)), []);
  assert.ok(chaves.some(c => c.startsWith('nfsemval:breno:')));
  await b.q('update regras set nf_exigir_das = false where id = 1');
  await b.como('jessica', () => b.q(`select definir_valor_nf('breno', '2026-12-01', 1500)`));
  const [{id}] = await b.como('breno', () => b.q(`select enviar_documento('2026-12-01', 'nfse', '12', 1500, 'breno/nf.pdf') id`));
  assert.ok(id);
});

test('o corte desliga a exigência do DAS', async () => {
  assert.equal((await b.q('select nf_exigir_das from regras where id = 1'))[0].nf_exigir_das, false);
});

test('o dono continua lendo o DAS já enviado', async () => {
  assert.equal(await conta('breno', 'documentos_fiscais', `id = ${docDAS}`), 1);
  assert.equal(await conta('daniel', 'documentos_fiscais', `id = ${docDAS}`), 0);
});

test('assinar POP é recusado para parceiro e continua para a equipe CLT', async () => {
  await assert.rejects(b.como('breno', () => b.q(`select assinar_pop('POP-05')`)), HP001);
  await b.como('magda', () => b.q(`select assinar_pop('POP-01')`));
  assert.equal((await b.q(`select count(*)::int n from pop_leituras where pessoa_id = 'magda'`))[0].n, 1);
});

/* ---------------- Permissões ---------------- */
test('as funções internas da entrega não são chamáveis pelo app', async () => {
  const abertas = await b.q(`select p.proname, r.papel from pg_proc p cross join (values ('anon'), ('authenticated')) r(papel)
    where p.pronamespace = 'public'::regnamespace and has_function_privilege(r.papel, p.oid, 'execute') and p.proname = any($1) order by 1, 2`,
  [['sincronizar_vinculo', 'vinculo_de', 'pode_receber_rotina', 'e_clt', 'socio_autorizado', 'pode_assumir', 'assumir_rotina', 'registrar_foto_estacao', 'responder_registro',
    'exigir_rotina', 'recusar_descontinuada', 'recusar_parceiro', 'pode_cobrir', 'marcar_acompanhamento', 'proteger_descontinuada', 'esconder_hora', 'gerar_dia', 'gerar_agendamento',
    'quem_faz', 'gerar_notificacoes', 'resumo_do_dia', 'gerentes_do_dia', 'lembretes_fiscais']]);
  assert.deepEqual(abertas.filter(f => f.papel === 'anon'), []);
  // assumir, foto e resposta o app chama; as outras entram nas regras de acesso das tabelas
  assert.deepEqual(abertas.map(f => f.proname), ['assumir_rotina', 'e_clt', 'pode_receber_rotina', 'registrar_foto_estacao', 'responder_registro', 'socio_autorizado', 'vinculo_de']);
});
