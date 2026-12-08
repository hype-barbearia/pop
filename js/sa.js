/* =========================================================
   Hype SuperApp · núcleo das telas dentro do app do POP (D-66)
   - Liga/desliga pelo recurso 'superapp' (Desenvolvedor → Recursos).
   - Lê tabelas direto (o RLS do banco filtra) e grava só por RPC.
   - Dados carregados sob demanda, guardados por 60 s e recarregados
     depois de cada ação.
   ========================================================= */
const saOn = () => recurso('superapp');
const SA = {cache:{}, em:{}, carregando:{}, erro:{}};
const brl = v => v == null ? '—' : 'R$ ' + nf2(v);
const SA_TZ = {timeZone:'America/Recife'};
const hrT = t => t ? new Date(t).toLocaleTimeString('pt-BR', {...SA_TZ, hour:'2-digit', minute:'2-digit'}) : '';
const dtT = t => t ? new Date(t).toLocaleDateString('pt-BR', {...SA_TZ, day:'2-digit', month:'2-digit'}) : '';
const dtISO = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '';
const mesAtual = () => TODAY_ISO.slice(0, 8) + '01';
const valorNum = t => { const r = String(t ?? '').replace(/\s|R\$/g, '').replace(/\./g, '').replace(',', '.'); return r === '' || isNaN(+r) ? null : +r; };
const souBalcaoSA = () => { const p = me(); return !!p && (['socio','gerente','atendente','dev'].includes(p.role) || (typeof substitutoHoje === 'function' && substitutoHoje(p.id))); };
const souGerenciaSA = () => { const p = me(); return !!p && (['socio','gerente','dev'].includes(p.role) || (typeof substitutoHoje === 'function' && substitutoHoje(p.id))); };
const barbeiros = () => team().filter(p => p.role === 'barbeiro');
const ST_AG = {marcado:['Marcado', ''], confirmado:['Confirmado', 'good'], em_atendimento:['Em atendimento', 'warn'], concluido:['Concluído', 'good'], faltou:['Faltou', 'bad'], cancelado:['Cancelado', 'bad']};
const ST_ASS = {pendente:['Aguardando 1º pagamento', 'warn'], ativa:['Ativa', 'good'], em_falha:['Cobrança falhou', 'bad'], suspensa:['Suspensa', 'bad'], pausada:['Pausada', ''], cancelada:['Cancelada', ''], expirada:['Expirada', '']};
const stChipSA = (mapa, s) => { const x = mapa[s] || [s, '']; return chip(x[0], x[1]); };

/* Carrega um dado sob demanda. Devolve undefined enquanto carrega; null se falhou. */
function saDado(chave, fn, ttl = 60000){
  const tem = chave in SA.cache, velho = !tem || Date.now() - (SA.em[chave] || 0) > ttl;
  if (velho && !SA.carregando[chave]) {
    SA.carregando[chave] = true;
    Promise.resolve().then(fn).then(d => { SA.cache[chave] = d; delete SA.erro[chave]; }, e => { SA.erro[chave] = e.message; if (!tem) SA.cache[chave] = null; })
      .finally(() => { SA.em[chave] = Date.now(); delete SA.carregando[chave]; if (typeof algoAberto === 'function' && algoAberto()) PENDING = true; else render(); });
  }
  return SA.cache[chave];
}
const saLimpar = () => { SA.em = {}; };
const saVazio = '<p class="small muted">Carregando…</p>';
const saErro = k => SA.erro[k] ? `<div class="callout">Não deu para carregar: ${esc(SA.erro[k])}</div>` : '';
const saLista = (rows, vazio, fn) => !rows ? saVazio : !rows.length ? `<p class="small muted">${vazio}</p>` : `<div class="feed">${rows.map(fn).join('')}</div>`;
const saKpis = itens => `<div class="grid kpis">${itens.filter(Boolean).map(([l, v, s, k]) => kpi(l, v, s || '', k || '')).join('')}</div>`;
const saCard = (titulo, corpo, extra = '') => `<section class="panel"><div class="panel-h"><h2>${titulo}</h2>${extra}</div>${corpo}</section>`;
const lerT = async q => check(await q);
const saTabela = (cab, linhas) => `<div class="tw"><table class="t"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table></div>`;
const campo = (rot, html, cls = '') => `<div class="field ${cls}"><label>${rot}</label>${html}</div>`;
const inp = (id, tipo = 'text', val = '', extra = '') => `<input class="inp" id="${id}" type="${tipo}" value="${esc(String(val ?? ''))}" ${extra}>`;
const opts = (lista, cur, vazio) => `${vazio != null ? `<option value="">${vazio}</option>` : ''}${lista.map(([v, l]) => `<option value="${esc(String(v))}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}`;

/* Ação do SuperApp: grava, limpa os dados guardados e atualiza a tela */
function saRun(fn, msg){ return run(async () => { await fn(); saLimpar(); }, msg); }
const v$ = id => ($('#' + id)?.value ?? '').trim();

/* Formulários do SuperApp: <form data-saform="nome"> */
const SA_FORMS = {};
document.addEventListener('submit', e => {
  const f = e.target.dataset?.saform; if (!f || !SA_FORMS[f]) return;
  e.preventDefault(); SA_FORMS[f](e.target, e.submitter);
});

/* Navegação: páginas dos sócios e abas do celular */
const SA_PAGINAS = {};   // preenchidas pelos módulos sa-*.js
const SA_TELAS = {};
function navOkSA(k){ return !k.startsWith('sa_') || (saOn() && (k === 'sa_balcao' || k === 'sa_clientes' ? souBalcaoSA() : souGerenciaSA())); }
SNAV.push(
  ['Balcão', [['sa_balcao','Agenda e caixa','hoje'], ['sa_clientes','Clientes','perfil']]],
  ['Negócio', [['sa_painel','Painel do negócio','painel'], ['sa_assinaturas','Assinaturas','check'], ['sa_financeiro','Financeiro','nota'],
    ['sa_comissoes','Comissões','equipe'], ['sa_vendas','Vendas e relacionamento','alerta'], ['sa_conversas','Conversas','sino'], ['sa_config','Ajustes do SuperApp','rotina']]],
);
function abasSA(p, base){
  if (!saOn()) return base;
  if (p.role === 'gerente') return [base[0], ['balcao','Balcão','hoje'], ...base.slice(1)];
  if (p.role === 'atendente') return [['balcao','Balcão','hoje'], ...base];
  if (p.role === 'barbeiro') return [base[0], ['agenda','Agenda','rotina'], ...base.slice(1, -1), ['evolucao','Sua evolução','painel'], base[base.length - 1]];
  return base;
}

/* Seletor simples por segmento guardado em S.ui.f */
const segSA = (chave, itens, padrao) => { const cur = S.ui.f[chave] || padrao; return [segUi(chave, itens, cur), cur]; };

/* ---------- Barbeiro: agenda do dia ---------- */
function telaAgendaBarbeiro(p){
  const d = S.ui.f.saAgDia || TODAY_ISO, k = 'minhaAg|' + d + '|' + p.id;
  const ag = saDado(k, () => rpc('minha_agenda', {d, pessoa:p.id}));
  const lista = Array.isArray(ag) ? ag : ag == null ? ag : [];
  const navDia = `<div class="row gap8"><button class="btn sm" data-act="saDia" data-k="saAgDia" data-v="-1">‹ Dia anterior</button>
    <input class="inp" type="date" value="${d}" data-f="saAgDia" aria-label="Dia"><button class="btn sm" data-act="saDia" data-k="saAgDia" data-v="1">Próximo dia ›</button></div>`;
  const item = a => `<div class="feed-i"><div><b>${hrT(a.inicio)}–${hrT(a.fim)} · ${esc(a.cliente || 'Cliente')}</b>
      <span>${esc((a.servicos || []).join(', '))}${a.visitas ? ` · ${a.visitas}ª visita` : ' · primeira visita'}${a.menor ? ' · menor de idade' : ''}</span>
      ${a.preferencias && Object.keys(a.preferencias).length ? `<span class="small">${Object.entries(a.preferencias).map(([k2, v]) => `${esc(k2)}: ${esc(String(v))}`).join(' · ')}</span>` : ''}
      ${a.observacao ? `<span class="small">Obs.: ${esc(a.observacao)}</span>` : ''}
      ${a.status === 'em_atendimento' ? `<details id="ped-${a.id}"><summary class="linkbtn small">Pedido do cliente na cadeira</summary>
        <form data-saform="pedido" data-id="${a.id}" class="stack gap8"><textarea class="inp" id="ped-t-${a.id}" rows="2" placeholder="Ex.: quer levar a pomada; fez a sobrancelha também"></textarea>
        <button class="btn sm">Avisar o balcão</button></form></details>` : ''}</div>
      <div class="r">${stChipSA(ST_AG, a.status)}</div></div>`;
  return `<div><p class="eyebrow">Sua agenda</p><h1 class="p-title">${d === TODAY_ISO ? 'Hoje' : dLabelISO(d)}</h1></div>
<div class="stack sa">${navDia}${saErro(k)}${saLista(lista, 'Nenhum cliente marcado neste dia.', item)}
    <p class="small muted">Sua disponibilidade da semana é combinada com a gerência. Dia sem atendimento não aparece aqui.</p></div>`;
}
SA_FORMS.pedido = form => { const id = form.dataset.id, t = v$('ped-t-' + id); if (!t) { toast('Escreva o que o cliente pediu.'); return; }
  saRun(() => rpc('registrar_pedido_barbeiro', {agendamento:id, servicos_extra:[], produtos:[], obs:t}), 'O balcão recebeu o pedido.'); };

/* ---------- Barbeiro: sua evolução e cota-parte (D-64: sem posição para quem está abaixo) ---------- */
function telaEvolucao(p){
  const kc = 'cota|' + p.id, ke = 'evol|' + p.id;
  const c = saDado(kc, () => rpc('minha_cota', {pessoa:p.id})), e = saDado(ke, () => rpc('minha_evolucao', {pessoa:p.id}));
  const cota = c && typeof c === 'object' ? `${saKpis([
      ['Serviços avulsos', brl(c.servicos)], ['Produtos', brl(c.produtos)], c.headspa ? ['Head spa', brl(c.headspa)] : null, c.massagem ? ['Massagem', brl(c.massagem)] : null,
      ['Sua cota-parte do mês', `${c.fichas_mes || 0} fichas`, `${nf2(c.parte_pote_pct || 0)}% das fichas da casa`],
      ['Atendimentos', c.atendimentos || 0, 'nesta quinzena']])}
    <p class="small muted">Valores da quinzena de ${dtISO(c.periodo)} a ${dtISO(c.fim)}, até agora. A cota-parte do pote só é calculada no fechamento do mês.</p>
    ${(c.historico || []).length ? saTabela(['Quinzena','Fichas','Cota-parte','Total'], c.historico.map(h =>
      `<tr><td>${dtISO(h.periodo)}</td><td>${h.fichas || 0}</td><td>${brl(h.pote)}</td><td><b>${brl(h.total)}</b></td></tr>`)) : ''}` : c === null ? saErro(kc) : saVazio;
  const ev = e && typeof e === 'object' ? (() => { const m = e.este_mes || {}, a = e.mes_passado_ate_hoje || {};
    const comp = (l, x, y) => `<tr><td>${l}</td><td><b>${x ?? 0}</b></td><td>${y ?? 0}</td></tr>`;
    return `<table class="t"><thead><tr><th></th><th>Este mês</th><th>Mês passado, até hoje</th></tr></thead><tbody>
      ${comp('Atendimentos', m.atendimentos, a.atendimentos)}${comp('Fichas', m.fichas, a.fichas)}${comp('Produtos', m.produtos, a.produtos)}</tbody></table>
      ${(e.metas || []).length ? `<h3>Metas da casa</h3><div class="feed">${e.metas.map(x => `<div class="feed-i"><div><b>${esc(x.descricao || x.indicador)}</b><span>Alvo: ${esc(String(x.alvo))}</span></div></div>`).join('')}</div>` : ''}
      ${e.posicao ? `<p class="callout small">Você está entre os destaques do mês: ${e.posicao}º de ${e.participantes}.</p>` : ''}
      ${(e.destaques || []).length ? `<p class="small muted">Destaques do mês: ${e.destaques.map(x => esc(x.nome || x)).join(', ')}.</p>` : ''}`; })() : e === null ? saErro(ke) : saVazio;
  return `<div><p class="eyebrow">Parceria</p><h1 class="p-title">Sua evolução</h1></div><div class="stack sa">${saCard('Cota-parte e ganhos', cota)}${saCard('Como está o mês', ev)}</div>`;
}

Object.assign(SA_TELAS, {agenda:telaAgendaBarbeiro, evolucao:telaEvolucao});

Object.assign(A, {
  saDia(d){ const cur = S.ui.f[d.k] || TODAY_ISO, x = new Date(cur + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + +d.v); S.ui.f[d.k] = x.toISOString().slice(0, 10); uiSave(); render(); },
  saSel(d){ S.ui.f[d.k] = d.v || null; uiSave(); render(); window.scrollTo(0, 0); },
  saRecarregar(){ saLimpar(); render(); },
});
