/* 028 · foto da estação sem horário, acesso às fotos e resposta a registros de clientes */
import {after, before, test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, criarExecucao, uid} from './ambiente.mjs';

let b;
before(async () => {
  b = await abrirBanco({ate: '028'});
  await b.q(`update pessoas set vinculo = 'clt' where id in ('jessica', 'magda', 'suellen')`);
});
after(() => b?.fechar());

const registrar = (id, foto, tipo = 'bancada') => b.como(id, () => b.q('select registrar_foto_estacao($1, $2)', [tipo, foto]));
const guardar = (nome, dono = null) => b.q(`insert into storage.objects (bucket_id, name, owner_id) values ('fotos', $1, $2)`, [nome, dono && uid(dono)]);
const enxerga = async (id, nome) => (await b.como(id, () => b.q('select count(*)::int n from storage.objects where name = $1', [nome])))[0].n;
const quemEnxerga = async nome => {
  const r = [];
  for (const id of ['breno', 'daniel', 'jessica', 'magda', 'robson', 'sistemas', 'victor']) if (await enxerga(id, nome)) r.push(id);
  return r;
};

test('a foto da estação não guarda horário', async () => {
  const c = await b.q(`select column_name from information_schema.columns where table_name = 'fotos_estacao' and data_type like 'timestamp%'`);
  assert.deepEqual(c, []);
});

test('só a própria pessoa e os sócios veem a foto', async () => {
  await b.como('breno', () => b.q(`select registrar_foto_estacao('bancada', 'estacao/breno/7d0c.jpg')`));
  const conta = async id => (await b.como(id, () => b.q('select count(*)::int n from fotos_estacao')))[0].n;
  assert.deepEqual([await conta('breno'), await conta('victor'), await conta('robson'), await conta('jessica'), await conta('daniel'), await conta('sistemas')], [1, 1, 1, 0, 0, 0]);
});

test('a segunda foto do dia substitui a primeira', async () => {
  await registrar('breno', 'estacao/breno/7d0c.jpg');
  await registrar('breno', 'estacao/breno/8e1d.jpg');
  assert.deepEqual(await b.q(`select tipo, data = hoje() hoje, foto_path from fotos_estacao where pessoa_id = 'breno'`), [{tipo: 'bancada', hoje: true, foto_path: 'estacao/breno/8e1d.jpg'}]);
});

test('o sócio que atende também registra a foto', async () => {
  await registrar('robson', 'estacao/robson/9f2e.jpg');
  assert.equal((await b.q(`select count(*)::int n from fotos_estacao where pessoa_id = 'robson'`))[0].n, 1);
});

test('caminho de outra pessoa, ou com outro formato, é recusado', async () => {
  for (const foto of ['estacao/daniel/7d0c.jpg', '2026-12-28/estacao/breno/7d0c.jpg', 'estacao/breno/../daniel/7d0c.jpg', 'estacao/breno/bancada-20h15.jpg', 'estacao/breno/', '', null])
    await assert.rejects(registrar('breno', foto), /Arquivo inválido/, String(foto));
});

test('equipe CLT, gerência, sócio que não atende e DEV não registram foto de bancada', async () => {
  for (const id of ['magda', 'jessica', 'victor', 'sistemas']) await assert.rejects(registrar(id, `estacao/${id}/7d0c.jpg`), /só de quem atende/, id);
});

test('tipo desconhecido é recusado', async () => {
  await assert.rejects(registrar('breno', 'estacao/breno/7d0c.jpg', 'chegada'), /Tipo inválido/);
});

test('ninguém grava foto da estação direto na tabela', async () => {
  await assert.rejects(b.como('breno', () => b.q(`insert into fotos_estacao (pessoa_id, tipo, foto_path) values ('breno', 'bancada', 'estacao/breno/7d0c.jpg')`)), /row-level security|permission denied/);
});

test('o arquivo da estação segue a mesma visibilidade da foto', async () => {
  await guardar('estacao/breno/aa01.jpg');
  assert.deepEqual(await quemEnxerga('estacao/breno/aa01.jpg'), ['breno', 'robson', 'victor']);
});

test('ninguém envia arquivo para a pasta da estação de outra pessoa', async () => {
  const enviar = (id, nome) => b.como(id, () => b.q(`insert into storage.objects (bucket_id, name, owner_id) values ('fotos', $1, auth.uid()::text)`, [nome]));
  await assert.rejects(enviar('jessica', 'estacao/breno/aa02.jpg'), /row-level security/);
  await enviar('breno', 'estacao/breno/aa02.jpg');
});

test('foto de execução só aparece para quem pode ver a execução', async () => {
  const e = await criarExecucao(b, {rotina: 'ABR', pessoa: 'magda', inicioMin: -5, prazoMin: 10});
  const nome = `2026-12-28/${e}/ABR.i4-1.jpg`;
  await guardar(nome);
  assert.deepEqual(await quemEnxerga(nome), ['jessica', 'magda', 'robson', 'sistemas', 'victor']);
});

test('foto de referência aparece para todos', async () => {
  await guardar('ref/BFE.i1-1.jpg');
  assert.equal((await quemEnxerga('ref/BFE.i1-1.jpg')).length, 7);
});

test('quem enviou o arquivo consegue lê-lo antes de o registro existir', async () => {
  const nome = '2026-12-28/ocorrencias/oc-1.jpg';
  await b.como('daniel', () => b.q(`insert into storage.objects (bucket_id, name, owner_id) values ('fotos', $1, auth.uid()::text)`, [nome]));
  assert.deepEqual(await quemEnxerga(nome), ['daniel']);
});

test('foto de ocorrência aparece para quem vê a ocorrência', async () => {
  // o app guarda em <data>/ocorrencias/; aceita também ocorrencias/ na raiz
  for (const nome of ['2026-12-28/ocorrencias/oc-2.jpg', 'ocorrencias/oc-3.jpg']) {
    await guardar(nome);
    assert.deepEqual(await quemEnxerga(nome), []);
    await b.como('jessica', () => b.q(`select abrir_ocorrencia('Vidro trincado', '', 'Equipe', null, null, 'magda', null, $1)`, [nome]));
    assert.deepEqual(await quemEnxerga(nome), ['jessica', 'magda', 'robson', 'sistemas', 'victor']);
  }
});

test('ocorrência apontando para a foto da estação não abre a foto', async () => {
  await guardar('estacao/breno/aa03.jpg');
  await b.como('jessica', () => b.q(`select abrir_ocorrencia('Teste', '', 'Equipe', null, null, null, null, 'estacao/breno/aa03.jpg')`));
  assert.equal(await enxerga('jessica', 'estacao/breno/aa03.jpg'), 0);
});

test('caminho fora do padrão não derruba a listagem nem aparece', async () => {
  await guardar('solta.jpg'); await guardar('2026-12-28/nao-e-uuid/x.jpg');
  assert.deepEqual(await quemEnxerga('solta.jpg'), []);
  assert.deepEqual(await quemEnxerga('2026-12-28/nao-e-uuid/x.jpg'), []);
});

/* ---------------- Resposta a registros de clientes ---------------- */
const registro = async pessoa => (await b.como('jessica', () => b.q(`select registrar_cliente('reclamacao', 'Achou o corte rápido demais', $1) id`, [pessoa])))[0].id;
const responder = (id, oc, texto = 'Conversei com o cliente.') => b.como(id, () => b.q('select responder_registro($1, $2)', [oc, texto]));

test('Breno responde a um registro de cliente sobre ele, inclusive resolvido, sem mudar o status', async () => {
  const oc = await registro('breno');
  await responder('breno', oc);
  assert.equal((await b.q('select status from ocorrencias where id = $1', [oc]))[0].status, 'aberta');
  await b.como('jessica', () => b.q(`select registrar_acao($1, 'Cliente avisado', true)`, [oc]));
  await responder('breno', oc, 'Obrigado pelo retorno.');
  assert.equal((await b.q('select status from ocorrencias where id = $1', [oc]))[0].status, 'resolvida');
  assert.deepEqual(await b.q(`select texto from ocorrencia_acoes where ocorrencia_id = $1 and por = 'breno' order by id`, [oc]), [{texto: 'Conversei com o cliente.'}, {texto: 'Obrigado pelo retorno.'}]);
});

test('Breno não responde ao registro de Daniel nem a ocorrência de outra origem', async () => {
  await assert.rejects(responder('breno', await registro('daniel')), /registros de clientes sobre você/);
  const [{id}] = await b.q(`insert into ocorrencias (data, pessoa_id, origem, titulo) values (hoje(), 'breno', 'Checklist', 'Bancada: não feito') returning id`);
  await assert.rejects(responder('breno', id), /registros de clientes sobre você/);
  await assert.rejects(responder('breno', 999999), /registros de clientes sobre você/);
});

test('resposta vazia é recusada', async () => {
  await assert.rejects(responder('breno', await registro('breno'), '  '), /Escreva a resposta/);
});

test('a limpeza apaga a foto da estação com mais de 90 dias', async () => {
  await b.q(`insert into fotos_estacao (pessoa_id, tipo, data, foto_path) values ('durval', 'bancada', hoje() - 91, 'estacao/durval/01.jpg'), ('durval', 'bancada', hoje() - 90, 'estacao/durval/02.jpg')`);
  const [{r}] = await b.q('select limpar_registros_tecnicos() r');
  assert.equal(r.fotos_estacao, 1);
  assert.deepEqual(await b.q(`select foto_path from fotos_estacao where pessoa_id = 'durval'`), [{foto_path: 'estacao/durval/02.jpg'}]);
});
