/* 036 · os avisos de nota apontam para a aba Notas */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, lerCorte} from './ambiente.mjs';

test('nenhum aviso manda enviar pelo Perfil, e o lembrete continua restrito ao app', async () => {
  const b = await abrirBanco({ate: '028'});
  try {
    await b.exec(lerCorte('entrega-1.sql'));
    await b.aplicar('029', '036');
    const f = await b.q(`select proname, prosrc from pg_proc where proname in ('lembrar_nf', 'lembretes_fiscais')`);
    assert.equal(f.length, 2);
    for (const x of f) { assert.match(x.prosrc, /envie em Notas/, x.proname); assert.doesNotMatch(x.prosrc, /em Perfil/, x.proname); }
    assert.equal((await b.q(`select has_function_privilege('anon', 'lembrar_nf(text, date)', 'execute') a, has_function_privilege('authenticated', 'lembretes_fiscais()', 'execute') l`))[0].a, false);
  } finally { await b.fechar(); }
});
