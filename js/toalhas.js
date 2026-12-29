/* =========================================================
   Hype POP · toalhas quentes
   Duas máquinas: uma serve enquanto a outra aquece. Mostra só o estado das máquinas e o próximo
   da vez: sem contagem por pessoa, sem atraso e sem a ordem da fila. O banco decide tudo, e a ação
   precisa de internet (não entra na fila offline).
   ========================================================= */
const ESTADO_MAQ = {vazia:['Vazia', ''], aquecendo:['Aquecendo', 'warn'], pronta:['Pronta', 'good'], em_uso:['Em uso', 'acc'], no_minimo:['No mínimo', 'bad']};
const SEM_REDE_TOALHA = 'Precisa de internet para atualizar as máquinas.';

function blocoToalhas(p){
  const t = S.toalhas; if (!t?.maquinas || !recurso('toalhas')) return '';
  const clt = ehCLT(p) && !ehSpa(p), barbeiro = atende(p) && t.posso_participar;
  if (!clt && !barbeiro) return '';
  const livre = t.participo && t.maquinas.every(m => m.estado === 'no_minimo');
  const carrega = clt || (barbeiro && (t.sou_proximo || livre));
  const botao = (f, rot, m, cls = '') => `<button class="btn ${cls}" data-act="toalha" data-f="${f}"${m ? ` data-m="${m}"` : ''}>${rot}</button>`;
  const faltam = m => Math.max(1, Math.ceil((Date.parse(m.pronta_em) - Date.now()) / 60000));
  const chamada = t.chamar_recepcao && clt && p.role === 'atendente' ? t.maquinas.find(m => ['vazia', 'no_minimo'].includes(m.estado)) : null;
  return `<section class="card stack gap8 toalhas"><h2 class="sec-h">Toalhas quentes</h2>
    ${chamada ? `<div class="callout warn"><b>Recepção: carregar a máquina ${chamada.id}</b></div>` : ''}
    ${t.maquinas.map(m => { const [rot, tom] = ESTADO_MAQ[m.estado] || [m.estado, ''];
      return `<div class="rem maq"><span class="grow"><b>${esc(m.nome)}</b> ${chip(rot, tom)}${m.estado === 'aquecendo' && m.pronta_em ? `<span class="small muted block">pronta em ${faltam(m)} min</span>` : ''}</span>
        ${carrega && ['vazia', 'no_minimo'].includes(m.estado) ? botao('carregada', 'Carregada', m.id, 'primary') : ''}${m.estado === 'em_uso' ? botao('minimo', 'Chegou no mínimo', m.id) : ''}<button class="linkbtn small" data-act="toalhaDefeito" data-m="${m.id}">Falta ou defeito</button></div>`; }).join('')}
    ${barbeiro ? (t.sou_proximo ? `<p><b>É a sua vez</b></p><div class="row gap6">${botao('agora_nao', 'Agora não posso')}</div>` : t.proximo ? `<p class="small">Próximo: <b>${esc(t.proximo.nome)}</b></p>` : '')
      + `<div class="row gap6">${botao('participar', t.participo ? 'Hoje não vou carregar' : 'Entrar na fila de hoje', null, t.participo ? '' : 'primary')}</div>` : ''}
    ${clt ? `${t.proximo && !barbeiro ? `<p class="small">Próximo: <b>${esc(t.proximo.nome)}</b></p>` : ''}<div class="row gap6">${botao('abrir', 'Abrir o dia')}${botao('fechar', 'Fechar o dia')}</div>` : ''}</section>`;
}

/* ---------- Configuração, do sócio ---------- */
function configToalhas(){
  const maq = S.toalhaMaquinas?.[0] || {}, d = dis();
  const num = (id, rot, v) => `<div class="field"><label for="${id}">${rot}</label><input class="inp" type="number" min="0" id="${id}" value="${v ?? ''}" ${d}></div>`;
  const barbeiros = team().concat(S.people.filter(x => x.role === 'barbeiro' && x.vinculo === 'socio' && !team().includes(x))).filter(atende);
  return `<section class="panel stack gap8"><div class="panel-h"><h2>Toalhas quentes</h2><p>o DEV liga o recurso depois das medidas preenchidas</p></div>
    <div class="form-grid">${num('tl-cap', 'Capacidade (toalhas)', maq.capacidade)}${num('tl-min', 'Marca mínima (toalhas)', maq.minimo)}${num('tl-aq', 'Aquecimento (minutos)', maq.aquecimento_min)}</div>
    ${canEdit() ? '<div><button class="btn sm primary" data-act="toalhaMedidas">Salvar medidas</button></div>' : ''}
    <p class="day-h">Ordem da fila</p><p class="small muted">A ordem combinada entre os barbeiros. Ela só anda por carga feita.</p>
    ${barbeiros.map((_, k) => `<div class="row gap6"><label class="small" for="tl-f${k}">${k + 1}º</label><select class="inp w-auto" id="tl-f${k}" data-tlfila="${k}" ${d}><option value="">Ninguém</option>${barbeiros.map((b, j) => `<option value="${b.id}" ${j === k ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></div>`).join('')}
    ${canEdit() ? '<div><button class="btn sm" data-act="toalhaOrdem">Salvar ordem</button></div>' : ''}</section>`;
}

const TOALHA_OK = {carregada:'Carga registrada.', minimo:'Máquina marcada no mínimo.', agora_nao:'Tudo bem. Você fica como o primeiro na próxima carga.', participar:'Fila atualizada.', abrir:'Dia aberto.', fechar:'Máquinas fechadas.'};
Object.assign(A, {
  toalha(d){
    if (!navigator.onLine) { toast(SEM_REDE_TOALHA); return; }
    const t = S.toalhas, m = d.m ? +d.m : null;
    const args = d.f === 'carregada' || d.f === 'minimo' ? {m, versao:t.maquinas.find(x => x.id === m).versao} : d.f === 'agora_nao' ? {carga:t.carga} : d.f === 'participar' ? {sim:!t.participo} : {};
    if (d.f === 'fechar' && !confirmar(null, 'toalha-fechar', 'Toque de novo para fechar as duas máquinas.')) return;
    run(() => rpc('toalha_' + d.f, args).catch(e => { throw semRede(e) ? new Error(SEM_REDE_TOALHA) : e; }), TOALHA_OK[d.f]);
  },
  toalhaDefeito(d){ const el = $('#det-rep'), inp = $('#rp-i'); if (!el || !inp) { toast('Avise a gerência.'); return; } el.open = true; inp.value = `Defeito: Máquina ${d.m}`; inp.focus(); },
  toalhaMedidas(){ const n = id => $(id).value === '' ? null : +$(id).value; run(() => rpc('toalha_configurar', {capacidade:n('#tl-cap'), minimo:n('#tl-min'), aquecimento:n('#tl-aq')}), 'Medidas salvas.'); },
  toalhaOrdem(){ const l = [...document.querySelectorAll('[data-tlfila]')].map(x => x.value).filter(Boolean); run(() => rpc('toalha_definir_fila', {pessoas:[...new Set(l)]}), 'Ordem salva.'); },
});
