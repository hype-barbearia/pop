/* =========================================================
   Hype POP · dias anteriores (Linha do dia dos sócios)
   Busca um dia passado no banco (checklists, itens marcados, fotos, cobranças,
   conferência e combinados) e mostra com as mesmas telas de hoje, como dia encerrado.
   Só leitura: nada aqui grava. Os dados do dia ficam guardados enquanto o app estiver aberto.
   ========================================================= */
const DIAS = {};             // iso → {inst, nudges, itensUsados, carregado_em}
let DIA_CARREGANDO = null;

const diaPassado = () => S.ui.diaVer && S.ui.diaVer < TODAY_ISO ? S.ui.diaVer : null;
// isoMais(iso, n) vem de tv.js
const domingo = iso => new Date(iso + 'T12:00:00Z').getUTCDay() === 0;
const pulaDomingo = (iso, passo) => domingo(iso) ? isoMais(iso, passo) : iso;
const diaLongo = iso => { const d = new Date(iso + 'T12:00:00Z');
  return `${WEEK_FULL[d.getUTCDay()].replace(/^./, c => c.toUpperCase())}, ${dLabelISO(iso)}`; };

async function carregarDia(iso){
  if (DIAS[iso] || DIA_CARREGANDO === iso) return;
  DIA_CARREGANDO = iso;
  try {
    const [ex, ei, co] = (await Promise.all([
      sb.from('execucoes').select('*').eq('data', iso),
      sb.from('execucao_itens').select('*, execucoes!inner(data)').eq('execucoes.data', iso),
      sb.from('cobrancas').select('*, execucoes!inner(data)').eq('execucoes.data', iso).order('em'),
    ])).map(check);
    const doDia = ex.filter(x => S.allTpls.some(t => t.id === x.rotina_id) && acompanhada(x));   // o mesmo filtro de hoje
    const janelas = Object.fromEntries(S.allTpls.flatMap(t => t.slots.map(s => [s[3], s[0]])));
    const inst = doDia.map(x => {
      const checks = {};
      ei.filter(c => c.execucao_id === x.id).forEach(c => checks[c.item_id] = {at:minOf(c.marcado_em), ok:c.ok, photo:c.foto_path || undefined, note:c.obs || ''});
      return {id:x.id, avulso:!!x.agendamento_id, key:`${x.rotina_id}.${x.pessoa_id}.${janelas[x.janela_id] || 'AVULSO'}`, tpl:x.rotina_id, who:x.pessoa_id, titular:x.titular_id || null, janela:x.janela_id,
        start:minOf(x.inicio), due:minOf(x.prazo), checks, doneAt:minOf(x.concluida_em),
        ver:x.conferido_em ? {at:minOf(x.conferido_em), res:x.conferido_resultado, note:x.conferido_obs || '', by:x.conferido_por} : null,
        sorteada:x.sorteada, notas:x.notas || '', passado:true,
        redo:x.refazer_em ? {at:minOf(x.refazer_em), note:x.refazer_obs || ''} : null};
    });
    const itensUsados = new Set(ei.filter(c => inst.some(i => i.id === c.execucao_id)).map(c => c.item_id));
    DIAS[iso] = {inst, nudges:co.filter(c => inst.some(i => i.id === c.execucao_id)).map(c => ({inst:c.execucao_id, at:minOf(c.em), by:c.por})), itensUsados, carregado_em:Date.now()};
    const fotos = inst.flatMap(i => Object.values(i.checks).map(c => c.photo)).filter(p => p && !PHOTO_URL[p]);
    if (fotos.length) { const {data} = await sb.storage.from('fotos').createSignedUrls(fotos, 6 * 3600); (data || []).forEach(d => { if (d.signedUrl) PHOTO_URL[d.path] = d.signedUrl; }); }
  } catch (e) { DIAS[iso] = {erro:e.message || 'erro', inst:[], nudges:[], itensUsados:new Set()}; }
  finally { DIA_CARREGANDO = null; }
  if (S.ui.diaVer === iso) render();
}

/* Roda fn com o dia passado no lugar de hoje: checklists, cobranças, rotinas (com os itens
   que valiam naquele dia) e a hora no fim do dia. Tudo volta ao normal logo depois. */
function comDia(fn){
  const iso = diaPassado(), d = iso && DIAS[iso];
  if (!d || d.erro) return fn();
  const guarda = {inst:S.inst, nudges:S.nudges, tpls:S.tpls, now:S.ui.now, st:ST.atrasado};
  S.inst = d.inst; S.nudges = d.nudges; S.ui.now = 24 * 60;
  S.tpls = S.allTpls.map(t => ({...t, items:t.allItems.filter(i => i.ativo || d.itensUsados.has(i.id)).sort((a, b) => a.ordem - b.ordem)
    .map(i => ({id:i.id, t:i.texto, photo:i.foto, crit:i.critico, ordem:i.ordem, ref:i.foto_ref || null, how:i.instrucao || null}))}));
  ST.atrasado = {l:'Não feito', k:'bad'};
  try { const r = fn(); return typeof r === 'string' ? r.replace('Aguardando a conferência da gerência.', 'A gerência não conferiu este checklist.') : r; }
  finally { S.inst = guarda.inst; S.nudges = guarda.nudges; S.tpls = guarda.tpls; S.ui.now = guarda.now; ST.atrasado = guarda.st; }
}

/* Barra de navegação entre os dias */
function barraDias(){
  const iso = diaPassado();
  const ant = pulaDomingo(isoMais(iso || TODAY_ISO, -1), -1), prox = iso ? pulaDomingo(isoMais(iso, 1), 1) : null;
  const fechado = iso && (S.fechados || []).find(x => x.data === iso);
  return `<section class="panel dias-nav ${iso ? 'passado' : ''}"><div class="dias-row">
      <button class="btn sm" data-act="diaIr" data-v="${ant}" aria-label="Dia anterior">← ${iso ? 'Anterior' : 'Ontem'}</button>
      <div class="dias-c"><b>${iso ? diaLongo(iso) : 'Hoje'}</b><span class="small muted">${iso ? 'Dia encerrado · só leitura' : 'Em andamento'}</span></div>
      ${iso ? `<button class="btn sm" data-act="diaIr" data-v="${prox >= TODAY_ISO ? '' : prox}">${prox >= TODAY_ISO ? 'Hoje' : 'Próximo'} →</button>` : '<span></span>'}
    </div>
    <div class="dias-row sub"><label class="small muted" for="dia-ver">Ir para o dia</label><input class="inp w-auto" type="date" id="dia-ver" data-diaver="1" max="${isoMais(TODAY_ISO, -1)}" value="${iso || ''}">
      ${iso ? '<button class="linkbtn small" data-act="diaIr" data-v="">Voltar para hoje</button>' : ''}</div>
    ${fechado ? `<p class="small"><b>Dia sem expediente:</b> ${esc(fechado.motivo || 'fechado')}</p>` : ''}
    ${iso ? '<p class="small muted">Fotos ficam guardadas por 90 dias; depois disso, o checklist continua com os horários e os itens marcados, sem a imagem.</p>' : ''}</section>`;
}

/* Ocorrências registradas naquele dia */
function occDoDia(iso){
  const l = (S.occ || []).filter(o => o.data === iso && !ehParceiro(person(o.who)));
  if (!l.length) return '';
  return `<section class="panel"><div class="panel-h"><h2>Ocorrências deste dia</h2><p>${l.length}</p></div><div class="stack gap6">${l.map(o => `<div class="rem"><span class="num"><b>${o.semHora ? '' : hm(o.at)}</b></span><span class="grow"><b>${esc(o.title)}</b><span class="small muted block">${esc(o.src || '')}${o.who ? ' · ' + esc(first(person(o.who))) : ''} · ${o.status === 'resolvida' ? 'resolvida' : 'em aberto'}</span></span>${o.foto && PHOTO_URL[o.foto] ? photo(o.title, o.at, o.foto) : ''}</div>`).join('')}</div></section>`;
}

/* Linha do dia: hoje como antes; dia passado com os dados daquele dia */
const _pgHojeOriginal = pgHoje;
pgHoje = function(){
  const iso = diaPassado();
  if (!iso) { const h = _pgHojeOriginal(), k = h.indexOf('<section class="panel">'); return k < 0 ? barraDias() + h : h.slice(0, k) + barraDias() + h.slice(k); }
  const d = DIAS[iso];
  if (!d) { carregarDia(iso); return `${ph(eyebrow(), 'Linha do dia', '')}${barraDias()}<section class="panel"><p class="muted">Carregando ${esc(diaLongo(iso))}…</p></section>`; }
  if (d.erro) return `${ph(eyebrow(), 'Linha do dia', '')}${barraDias()}<section class="panel"><p class="bad-t">Não foi possível carregar este dia: ${esc(d.erro)}</p><button class="btn sm" data-act="diaRecarregar" data-v="${iso}">Tentar de novo</button></section>`;
  if (!d.inst.length) return `${ph(eyebrow(), 'Linha do dia', '')}${barraDias()}<section class="panel"><p class="muted">Nenhum checklist em ${esc(diaLongo(iso))}.${domingo(iso) ? ' Domingo a casa não abre.' : ''}</p></section>${occDoDia(iso)}`;
  return comDia(() => {
    const html = _pgHojeOriginal()
      .replace(eyebrow(), `Sócios · ${diaLongo(iso)} · dia encerrado`)
      .replace('<i class="dot" style="background:var(--bad)"></i>atrasado</span><span><i class="dot" style="background:var(--accent)"></i>aberto</span><span><i class="dot" style="background:var(--line)"></i>agendado</span><span><i class="dash"></i>agora</span>', '<i class="dot" style="background:var(--bad)"></i>não feito</span>')
      .replace('Cada barra é um checklist na sua janela de horário. Toque para ver os itens, os horários e as fotos.', 'Como o dia terminou: cada barra é um checklist. Toque para ver os itens marcados, os horários, as fotos e a conferência.')
      .replace(/>Atrasados (\d+)</, '>Não feitos $1<').replace(/>Abertos \d+</, '>Abertos 0<').replace(/>Próximos \d+</, '>Próximos 0<');
    const i = html.indexOf('<section class="panel">');
    return i < 0 ? barraDias() + html : html.slice(0, i) + barraDias() + resumoDia() + html.slice(i) + occDoDia(iso);
  });
};
function resumoDia(){
  const s = dayStats(), conf = S.inst.filter(i => verVis(i)).length, pend = S.inst.filter(i => needsVer(i)).length;
  return `<section class="grid kpis dias-kpi"><div class="kpi"><span class="l">No prazo</span><b class="v">${rateTxt(s.rate)}</b><span class="small muted">${s.feito} de ${s.total}</span></div>
    <div class="kpi"><span class="l">Com atraso</span><b class="v">${s.tarde}</b></div><div class="kpi"><span class="l">Não feitos</span><b class="v">${s.atrasado}</b></div>
    <div class="kpi"><span class="l">Conferidos</span><b class="v">${conf}</b>${pend ? `<span class="small muted">${pend} sem conferência</span>` : ''}</div></section>`;
}

Object.assign(A, {
  diaIr(d){ S.ui.diaVer = d.v && d.v < TODAY_ISO ? d.v : null; S.ui.open = null; S.ui.f.st = 'todos'; render(); window.scrollTo(0, 0); },
  diaRecarregar(d){ delete DIAS[d.v]; render(); },
});
document.addEventListener('change', e => {
  if (e.target.dataset.diaver) { const v = e.target.value; A.diaIr({v:v && v < TODAY_ISO ? pulaDomingo(v, -1) : ''}); }
});
