/* 038 · Head Spa e lavatório nos Padrões do SPA */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, lerCorte} from './ambiente.mjs';

test('os Padrões do SPA ganham Head Spa e lavatório, para CLT e parceira; rodar de novo não duplica', async () => {
  const b = await abrirBanco({ate: '028'});
  try {
    await b.exec(lerCorte('entrega-1.sql'));
    await b.aplicar('029', '038');
    const ler = async () => (await b.q(`select p.versao, p.passos, b.conteudo -> 'passos' base from pops p join pop_base_parceiro b on b.pop_id = p.id where p.id = 'POP-12'`))[0];
    const a = await ler(), textos = a.passos.map(x => x.t);
    assert.equal(a.versao, 2);
    assert.equal(textos.length, 7);
    for (const t of ['Fazer o Head Spa.', 'Manter o lavatório limpo após o uso.']) assert.ok(textos.includes(t), t);
    assert.equal(textos.at(-1), 'Fotografar a sala depois do último atendimento, sem clientes.');
    assert.deepEqual(a.base, a.passos);
    assert.deepEqual((await b.q(`select versao from pop_versoes where pop_id = 'POP-12'`)).map(x => x.versao), [1]);
    await b.aplicar('038', '038');
    assert.deepEqual(await ler(), a);
  } finally { await b.fechar(); }
});
