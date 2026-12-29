/* =========================================================
   Hype POP · casos de padrão, registros de clientes e disponibilidade
   Caso: conversa → notificação com prazo para corrigir → decisão dos sócios, sempre com resposta.
   Só os sócios e o próprio profissional veem. Só datas, sem hora. O app não oferece punição.
   ========================================================= */
const ANTECEDENCIA_DISP = 7;   // o mesmo de prazo_dias('disponibilidade') no banco
const ETAPA = {conversa:'Conversa', notificacao:'Notificação', decisao:'Decisão', encerrado:'Encerrado'};
const EVENTO = {conversa:'Conversa', notificacao:'Notificação', resposta:'Resposta', decisao:'Decisão', encerramento:'Encerramento'};
const ehSocioDeFato = () => { const p = me(); return !!p && (p.role === 'socio' || !!p.socio) && socioView(); };
const podeDecidir = c => c.etapa !== 'decisao' && c.etapa !== 'encerrado' && (c.repeticao_de != null || (c.etapa === 'notificacao' && TODAY_ISO > c.corrigir_ate));

function cartaoCaso(c, socio){
  const ev = S.casoEventos.filter(e => e.caso_id === c.id).sort((a, b) => a.id - b.id), aberto = c.etapa !== 'encerrado';
  const acao = (v, rot) => `<button class="btn sm" data-act="passoCaso" data-id="${c.id}" data-v="${v}">${rot}</button>`;
  return `<article class="card stack gap8 caso"><div class="row between"><b>${esc(pop(c.pop_id)?.title || c.pop_id)}</b>${chip(ETAPA[c.etapa], aberto ? 'warn' : '')}</div>
    <p>${esc(c.descricao)}</p>
    ${c.corrigir_ate && c.etapa === 'notificacao' ? `<p class="small">Prazo para corrigir: ${dLabelISO(c.corrigir_ate)}</p>` : ''}
    <ul class="actions">${ev.map(e => `<li><span class="small muted">${dLabelISO(e.em)} · ${EVENTO[e.tipo]} · ${esc(first(person(e.por)))}</span><p>${esc(e.texto)}</p></li>`).join('')}</ul>
    ${socio ? (aberto ? `<label class="sr" for="tc-${c.id}">Texto</label><textarea class="inp" id="tc-${c.id}" rows="2" placeholder="Escreva o que foi conversado ou decidido"></textarea>
      <div class="row gap6">${c.etapa === 'conversa' ? acao('notificar', 'Registrar notificação') : ''}${podeDecidir(c) ? acao('decidir', 'Registrar decisão') : ''}${acao('encerrar', 'Encerrar')}</div>
      ${c.etapa === 'notificacao' && !podeDecidir(c) ? `<p class="small muted">Decisão a partir de ${dLabelISO(isoMais(c.corrigir_ate, 1))}.</p>` : ''}` : '')
    : `<label class="small muted" for="rc-${c.id}">Sua resposta. Os sócios leem junto com o registro.</label><textarea class="inp" id="rc-${c.id}" rows="2"></textarea>
      <div><button class="btn sm primary" data-act="responderCaso" data-id="${c.id}">Responder</button></div>`}</article>`;
}
/* Na ficha, para os sócios */
function blocoCasos(p){
  if (!ehParceiro(p) || !ehSocioDeFato()) return '';
  const l = S.casos.filter(c => c.pessoa_id === p.id).sort((a, b) => b.id - a.id);
  const pops_ = S.pops.filter(x => ehDoParceiro(x.roles, p));
  return `<div class="stack gap8"><p class="day-h">Casos de padrão</p>${l.map(c => cartaoCaso(c, true)).join('')}
    <details class="reg-d" id="det-caso"><summary class="sum">Abrir caso de padrão</summary><div class="stack gap6">
      <label class="small" for="nc-pop">Padrão</label><select class="inp" id="nc-pop">${pops_.map(x => `<option value="${x.id}">${x.id} · ${esc(x.title)}</option>`).join('')}</select>
      <label class="small" for="nc-txt">O que foi conversado</label><textarea class="inp" id="nc-txt" rows="3"></textarea>
      <div><button class="btn sm primary" data-act="abrirCaso" data-id="${p.id}">Registrar a conversa</button></div></div></details></div>`;
}
/* No app do profissional */
function meusCasos(p){
  const l = S.casos.filter(c => c.pessoa_id === p.id).sort((a, b) => b.id - a.id);
  return l.length ? `<section class="stack gap8"><h2 class="sec-h">Sobre os seus padrões</h2>${l.map(c => cartaoCaso(c, false)).join('')}</section>` : '';
}
/* Registros de clientes, à parte das ocorrências e sem totais por pessoa */
function blocoRegClientes(lista, edit){
  return lista.length ? `<section class="stack gap8"><h2 class="sec-h">Registros de clientes</h2>${lista.map(o => occCard(o, {edit})).join('')}</section>` : '';
}

/* ---------- Disponibilidade acordada ---------- */
const dispAberta = pid => S.dispPropostas.filter(x => x.pessoa_id === pid && (x.resposta == null || (x.resposta === 'aceito' && x.vigencia > TODAY_ISO))).sort((a, b) => b.id - a.id)[0];
/* A que vale hoje: a última proposta aceita que já começou ou, sem ela, a cadastrada */
function dispVigente(pid, cadastrada, propostas){
  const x = (propostas || []).filter(y => y.pessoa_id === pid && y.resposta === 'aceito' && y.vigencia <= TODAY_ISO && y.respondida_em <= TODAY_ISO).sort((a, b) => b.id - a.id)[0];
  return x ? x.novo : cadastrada;
}
function blocoDisponibilidade(p){
  if (!ehParceiro(p)) return '';
  const x = dispAberta(p.id), eu_ = me(), proprio = eu_.id === p.id, socio = ehSocioDeFato();
  // quem responde é a outra parte
  const respondo = x && x.resposta == null && (x.proposta_por === x.pessoa_id ? socio && !proprio : proprio);
  const min = isoMais(TODAY_ISO, ANTECEDENCIA_DISP);
  return `<section class="card stack gap8"><h3>Disponibilidade acordada</h3><p><span class="small muted">Em vigor</span><br><b>${esc(p.disponibilidade || 'a combinar')}</b></p>
    ${x ? `<p class="small">${x.resposta === 'aceito' ? 'Aceita, proposta para' : 'Há uma proposta para'} ${dLabelISO(x.vigencia)}: <b>${esc(x.novo)}</b></p>` : ''}
    ${respondo ? `<div class="row gap6"><button class="btn sm primary" data-act="responderDisp" data-id="${x.id}" data-v="aceito">Aceitar</button><button class="btn sm" data-act="responderDisp" data-id="${x.id}" data-v="nao_aceito">Não aceitar</button></div>` : ''}
    ${(proprio || socio) && (!x || x.resposta != null) ? `<details class="reg-d" id="det-disp"><summary class="sum">Propor mudança</summary><div class="stack gap6">
      <label class="small" for="dp-txt">Nova disponibilidade</label><input class="inp" id="dp-txt" placeholder="Ex.: terça a sábado"><label class="small" for="dp-vig">A partir de</label><input class="inp w-auto" type="date" id="dp-vig" min="${min}" value="${min}">
      <div><button class="btn sm primary" data-act="proporDisp" data-id="${p.id}">Enviar proposta</button></div></div></details>` : ''}</section>`;
}

const textoDe = id => { const t = ($(id)?.value || '').trim(); if (!t) { toast('Escreva o texto.'); $(id)?.focus?.(); } return t; };
const PASSO_CASO = {notificar:['notificar_caso', 'Notificação registrada.'], decidir:['decidir_caso', 'Decisão registrada.'], encerrar:['encerrar_caso', 'Caso encerrado.']};
Object.assign(A, {
  abrirCaso(d){ const descricao = textoDe('#nc-txt'); if (descricao) run(() => rpc('abrir_caso', {pessoa:d.id, pop:$('#nc-pop').value, descricao}), 'Conversa registrada.'); },
  passoCaso(d){ const texto = textoDe('#tc-' + d.id); if (!texto) return; const [f, msg] = PASSO_CASO[d.v];
    if (!confirmar(null, `caso-${d.id}-${d.v}`, 'Toque de novo para confirmar.')) return; run(() => rpc(f, {c:+d.id, texto}), msg); },
  responderCaso(d){ const texto = textoDe('#rc-' + d.id); if (texto) run(() => rpc('responder_caso', {c:+d.id, texto}), 'Resposta registrada.'); },
  proporDisp(d){ const novo = textoDe('#dp-txt'); if (novo) run(() => rpc('propor_disponibilidade', {pessoa:d.id, novo, vigencia:$('#dp-vig').value}), 'Proposta enviada.'); },
  responderDisp(d){ if (!confirmar(null, `disp-${d.id}-${d.v}`, 'Toque de novo para confirmar.')) return; run(() => rpc('responder_disponibilidade', {p:+d.id, resposta:d.v}), 'Resposta registrada.'); },
});
