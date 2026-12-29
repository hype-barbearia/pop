/* 039 · toalhas viram só um padrão: quem usa a última ou penúltima repõe */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {abrirBanco, lerCorte} from './ambiente.mjs';

test('o POP-13 traz a regra nova, as máquinas ficam fechadas e o parceiro só a recebe por aceite', async () => {
  const b = await abrirBanco({ate: '028'});
  try {
    await b.exec(lerCorte('entrega-1.sql'));
    await b.aplicar('029', '039');
    const ler = async () => (await b.q(`select versao, frequencia, passos from pops where id = 'POP-13'`))[0];
    const p = await ler(), textos = p.passos.map(x => x.t);
    assert.equal(p.versao, 2);
    assert.match(textos[0], /última ou a penúltima toalha.*repõe.*pede a um barbeiro mais livre/);
    assert.doesNotMatch(textos.join(), /máquina “Em uso”|Chegou no mínimo|Agora não posso/);
    assert.equal(textos.length, 3);
    assert.deepEqual(await b.q(`select pop_id from pop_base_parceiro where pop_id = 'POP-13'`), []);
    for (const f of ['toalha_painel()', 'toalha_abrir()', 'toalha_carregada(1, 0)'])
      await assert.rejects(b.como('magda', () => b.q(`select ${f}`)), /permission denied/, f);
    await b.aplicar('039', '039');
    assert.deepEqual(await ler(), p);
  } finally { await b.fechar(); }
});
