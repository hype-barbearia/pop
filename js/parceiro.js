/* =========================================================
   Hype POP · app de quem não tem rotina (parceiro e sócio que atende)
   Uma foto da estação por dia, os POPs para consulta, os registros de clientes com direito
   de resposta e, para o parceiro, a aba Notas. Sem checklist, prazo, atraso ou comparação.
   Nada aqui mostra hora: a foto e o que o parceiro registra têm só a data. A gestão não é
   informada de quem ainda não enviou a foto.
   ========================================================= */
const fotosDe = pid => (S.fotosEstacao || []).filter(f => f.pessoa_id === pid && f.tipo === tipoFoto(person(pid))).sort((a, b) => a.data < b.data ? 1 : -1);
const fotoEstacao = f => photo(f.tipo === 'sala' ? 'sala' : 'estação', null, f.foto_path, f.data === TODAY_ISO ? 'hoje' : dLabelISO(f.data));
const regsCliente = pid => S.occ.filter(o => o.who === pid && ehRegCliente(o));

/* ---------- Foto da estação ---------- */
/* Como a bancada deve ficar: a foto de referência e, só quando já vale para a pessoa, o que pode ficar à vista */
const refEstacao = tipo => tipo === 'bancada' ? PHOTO_URL[S.allTpls.find(t => t.id === 'BFE')?.allItems.find(i => i.id === 'BFE.i1')?.foto_ref] || null : null;
function regraBancada(p){
  // o parceiro já recebe em pop() só o que aceitou; o sócio que atende segue a proposta a partir da vigência
  const prop = p.vinculo === 'socio' ? S.propostas.filter(x => x.pop_id === 'POP-05' && !x.cancelada && x.vigencia <= TODAY_ISO).sort((a, b) => b.versao - a.versao)[0] : null;
  return (prop ? prop.novo.passos : pop('POP-05')?.steps || []).map(x => x.t).filter(t => /sobre a bancada/i.test(t));
}
function cartaoEstacao(p){
  if (!temFoto(p)) return '';
  const f = fotosDe(p.id).find(x => x.data === TODAY_ISO), sala = ehSpa(p);
  return `<section class="card estacao"><h2>${sala ? 'Foto da sala' : 'Foto da estação'}</h2><p class="muted">Quando terminar o último atendimento, fotografe ${sala ? 'a sala' : 'só a bancada'}, sem clientes.</p>
    ${sala ? '' : regraBancada(p).map(t => `<p class="small">${esc(t)}</p>`).join('')}
    ${refEstacao(tipoFoto(p)) ? `<div class="photos sm ref-banca"><figure><img src="${esc(refEstacao('bancada'))}" alt="Como deve ficar a bancada" loading="lazy"><figcaption class="small muted">Como deve ficar</figcaption></figure></div>` : ''}
    ${f ? fotoEstacao(f) : ''}<button class="btn ${f ? '' : 'primary'} big" data-act="fotoEstacao">${icon('camera', 'ni xs')}${f ? 'Trocar foto' : 'Tirar a foto'}</button></section>`;
}

/* ---------- Hoje ---------- */
function pHoje(p){
  // Só o sócio conduz reunião; parceiro nunca tem checklist, nem como "faz junto"
  const reunioes = ehParceiro(p) ? [] : S.inst.filter(i => mine(i, p.id) && ehReuniao(tpl(i.tpl))).sort((a, b) => a.start - b.start);
  return `${heroBand(p, `<p class="hb-eb">${greet()}</p><h1 class="hb-h">${esc(first(p))}</h1>`)}
    <main class="sheet-c">${cardPrivacidade(p)}
      ${p.vinculo === 'a_confirmar' ? `<div class="callout"><b>Seu tipo de contrato ainda está a confirmar.</b> Os sócios definem na tela Equipe. Até lá você consulta os POPs${ehSpa(p) ? '' : ' e pode registrar avisos'}.</div>` : ''}
      ${blocoPropostas(p)}${cartaoDisponivel(p)}${blocoToalhas(p)}${cartaoEstacao(p)}${avisoPush()}${avisoOffline()}${S.fechadoHoje ? `<div class="callout"><b>Hoje é dia sem expediente${S.fechadoHoje.motivo ? `: ${esc(S.fechadoHoje.motivo)}` : ''}.</b></div>` : ''}
      ${reunioes.length ? `<section class="tl"><h2 class="sec-h">Reuniões que você conduz</h2>${reunioes.map(i => tlItem(i)).join('')}</section>` : ''}
      ${ehSpa(p) ? '' : blocoRegistrar(false)}
    </main>`;
}

/* ---------- Registros de clientes ---------- */
function regCliente(o, responde){
  const elogio = /elogio/.test(o.src);
  return `<article class="occ ${elogio ? 'good' : 'warn'}"><div class="row between">${chip(elogio ? 'Elogio' : 'Reclamação', elogio ? 'good' : 'warn')}<span class="small muted">${dLabelISO(o.data)}</span></div>
    <p>${esc(o.desc || o.title)}</p>
    ${o.actions.length ? `<ul class="actions">${o.actions.map(a => `<li><span class="small muted">${dLabelISO(a.data)} · ${esc(first(person(a.by)))}</span><p>${esc(a.t)}</p></li>`).join('')}</ul>` : ''}
    ${responde && !elogio ? `<div class="stack gap6"><label class="small muted" for="rr-${o.num}">Sua resposta. A gerência e os sócios leem junto com o registro.</label><textarea class="inp" id="rr-${o.num}" rows="2"></textarea>
      <div><button class="btn sm primary" data-act="responderRegistro" data-id="${o.id}">Responder</button></div></div>` : ''}</article>`;
}
function pRegistros(p){
  const regs = regsCliente(p.id), meus = S.occ.filter(o => o.by === p.id && o.who !== p.id);
  return `<div><p class="eyebrow">O que os clientes disseram sobre você</p><h1 class="p-title">Registros de clientes</h1></div>
    ${meusCasos(p)}
    ${regs.length ? regs.map(o => regCliente(o, true)).join('') : '<section class="card"><p class="muted">Nenhum elogio ou reclamação nos últimos 30 dias.</p></section>'}
    ${meus.length ? `<section class="card"><h3>Avisos que você registrou</h3><div class="feed">${meus.map(o => `<div class="feed-i"><div><b>${esc(o.title)}</b><span>${esc(o.desc)}</span></div><div class="r"><span class="small muted">${dLabelISO(o.data)}</span></div></div>`).join('')}</div></section>` : ''}`;
}

/* ---------- Ficha na tela Equipe dos sócios ---------- */
function fichaAtende(p){
  const fotos = fotosDe(p.id), regs = regsCliente(p.id);
  return `<div class="stack gap14">${!canEdit() ? `<dl class="meta-grid"><div><dt>Tipo de contrato</dt><dd>${VINCULO[p.vinculo] || ''}</dd></div><div><dt>Disponibilidade acordada</dt><dd>${esc(p.disponibilidade || 'a combinar')}</dd></div></dl>` : ''}
    ${fotos.length ? `<div><p class="day-h">${ehSpa(p) ? 'Foto da sala' : 'Foto da estação'}</p><div class="photos sm">${fotos.slice(0, 12).map(fotoEstacao).join('')}</div></div>` : ''}
    ${blocoCasos(p)}${blocoDisponibilidade(p)}
    <div class="stack gap6"><p class="day-h">Registros de clientes</p>${regs.map(o => regCliente(o, false)).join('') || '<p class="small muted">Nenhum registro nos últimos 30 dias.</p>'}</div></div>`;
}

Object.assign(A, {
  fotoEstacao(){ FOTO = {estacao:tipoFoto(me())}; const c = $('#cam'); c.value = ''; c.click(); },
  responderRegistro(d){
    const o = S.occ.find(x => x.id === d.id), el = $('#rr-' + o?.num), texto = (el?.value || '').trim(); if (!o) return;
    if (!texto) { toast('Escreva a sua resposta.'); el?.focus(); return; }
    run(() => rpc('responder_registro', {oc:o.num, texto}), 'Resposta registrada.');
  },
});
