/* =========================================================
   Hype POP · proposta e aceite de padrões
   Padrão novo só vale para o parceiro depois de aceito e vigente. Sem aceite, o texto atual continua.
   Sem cobrança, atraso ou lembrete de quem não respondeu. Responder exige internet e dois toques.
   ========================================================= */
const ANTECEDENCIA_PADRAO = 15;   // o mesmo de prazo_dias('padrao') no banco, que é quem decide

/* Passos do texto atual e do proposto: o que continua, o que sai e o que entra */
function diferencas(anterior, novo){
  const tx = x => typeof x === 'string' ? x : x.t, a = (anterior || []).map(tx), n = (novo || []).map(tx);
  return [...a.map(t => ({tipo:n.includes(t) ? 'igual' : 'saiu', texto:t})), ...n.filter(t => !a.includes(t)).map(t => ({tipo:'entrou', texto:t}))];
}
const ultimaResposta = (prop, pid) => [...S.respostas].filter(x => x.proposta_id === prop && x.pessoa_id === pid).sort((a, b) => b.id - a.id)[0]?.resposta || null;
const ehDoParceiro = (cargos, p) => cargos.includes(p.role) || (cargos.includes('todos') && p.role !== 'spa');
const propostaViva = x => !x.cancelada;

/* ---------- Parceiro ---------- */
function telaProposta(id){
  const x = S.propostas.find(y => y.id === id), p = me(), atual = pop(x.pop_id), antes = atual ? {passos:atual.steps, qualidade:atual.quality, erros:atual.errors} : x.anterior;
  const resp = ultimaResposta(x.id, p.id), rot = {igual:'', saiu:'sai', entrou:'entra'};
  const bloco = (titulo, campo) => { const d = diferencas(antes?.[campo], x.novo[campo]); if (!d.some(i => i.tipo !== 'igual')) return '';
    const lado = fora => d.filter(i => i.tipo !== fora).map(i => `<li class="dif-${i.tipo}">${rot[i.tipo] ? `<span class="chip">${rot[i.tipo]}</span> ` : ''}${esc(i.texto)}</li>`).join('') || '<li class="muted">Nada.</li>';
    return `<h4>${titulo}</h4>${antes ? `<p class="small muted">Texto atual</p><ul class="dif">${lado('entrou')}</ul>` : '<p class="small muted">Padrão novo: não há texto atual.</p>'}<p class="small muted">Texto proposto</p><ul class="dif">${lado('saiu')}</ul>`; };
  return `<article class="card stack gap8 proposta"><h3>Há uma proposta: ${esc(x.novo.titulo)}</h3>
    <p class="small">Vale a partir de <b>${dLabelISO(x.vigencia)}</b>. Sem aceite, o texto atual continua valendo para você.</p>
    ${bloco('Passo a passo', 'passos')}${bloco('Padrão de qualidade', 'qualidade')}${bloco('O que não pode acontecer', 'erros')}
    ${resp === 'nao_aceito' ? '<p class="small muted">Você não aceitou. Pode mudar de ideia quando quiser.</p>' : ''}
    <div class="row gap6"><button class="btn primary" data-act="responderProposta" data-id="${x.id}" data-v="aceito">Aceitar</button>${resp ? '' : `<button class="btn" data-act="responderProposta" data-id="${x.id}" data-v="nao_aceito">Não aceitar</button>`}</div></article>`;
}
function blocoPropostas(p){
  if (!ehParceiro(p)) return '';
  // só a mais nova de cada POP que a pessoa ainda não aceitou
  const porPop = {}; S.propostas.filter(propostaViva).sort((a, b) => a.versao - b.versao).forEach(x => { porPop[x.pop_id] = x; });
  return Object.values(porPop).filter(x => ultimaResposta(x.id, p.id) !== 'aceito' && ehDoParceiro(x.novo.cargos || [], p)).map(x => telaProposta(x.id)).join('');
}

/* ---------- Sócios: quem respondeu o quê ---------- */
function blocoAceite(pp){
  const l = S.propostas.filter(x => x.pop_id === pp.id && propostaViva(x)).sort((a, b) => b.versao - a.versao);
  if (!socioView() || !l.length) return '';
  const parceiros = x => team().filter(p => ehParceiro(p) && ehDoParceiro(x.novo.cargos || [], p));
  const chipR = r => r === 'aceito' ? chip('Aceitou', 'good') : r === 'nao_aceito' ? chip('Não aceitou', 'warn') : chip('Sem resposta');
  return `<section class="panel"><div class="panel-h"><h2>Aceite dos parceiros</h2><p>vale para cada um só depois do aceite e da vigência</p></div>${l.map(x => `
    <div class="stack gap6"><p><b>Proposta ${x.versao}</b> · vigência ${dLabelISO(x.vigencia)}${canEdit() && x.vigencia > TODAY_ISO ? ` <button class="linkbtn small" data-act="cancelarProposta" data-id="${x.id}">Cancelar proposta</button>` : ''}</p>
    ${parceiros(x).map(p => `<div class="rem"><span class="grow">${esc(p.name)}</span>${chipR(ultimaResposta(x.id, p.id))}</div>`).join('')}</div>`).join('')}</section>`;
}
/* No editor do POP: publicar para a CLT e propor aos parceiros são coisas separadas */
function campoProposta(p){
  if (!p.roles.some(x => ['todos', 'barbeiro', 'spa'].includes(x))) return '';
  const min = isoMais(TODAY_ISO, ANTECEDENCIA_PADRAO);
  return `<fieldset class="stack gap6"><legend class="small muted">Parceiros: o texto acima só vale para cada um depois do aceite</legend>
    <div class="row gap6"><label class="small" for="ep-vig">Passa a valer em</label><input class="inp w-auto" type="date" id="ep-vig" min="${min}" value="${min}"><button class="btn" name="modo" value="propor">Propor aos parceiros</button></div></fieldset>`;
}

Object.assign(A, {
  responderProposta(d){
    const aceita = d.v === 'aceito';
    if (!confirmar(null, `prop-${d.id}-${d.v}`, `Toque de novo para ${aceita ? 'aceitar' : 'não aceitar'}.`)) return;
    run(() => rpc('responder_proposta', {p:+d.id, resposta:d.v}), aceita ? 'Aceite registrado.' : 'Resposta registrada. O texto atual continua valendo.');
  },
  cancelarProposta(d){ if (!confirmar(null, `cprop-${d.id}`, 'Toque de novo para cancelar a proposta.')) return; run(() => rpc('cancelar_proposta', {p:+d.id}), 'Proposta cancelada.'); },
});
