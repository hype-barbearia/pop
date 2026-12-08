/* =========================================================
   Hype SuperApp · balcão: agenda do dia, caixa e comandas, clientes
   Processos 01 (agenda) e 02 (atendimento e caixa).
   ========================================================= */
const catalogo = k => saDado('cat|' + k, async () => {
  if (k === 'servicos') return lerT(sb.from('servicos').select('*').eq('ativo', true).order('ordem'));
  if (k === 'produtos') return lerT(sb.from('produtos').select('*').order('nome'));
  if (k === 'planos') return lerT(sb.from('planos').select('*').order('ordem'));
  if (k === 'listas') return lerT(sb.from('listas').select('*').eq('ativo', true).order('ordem'));
}, 300000) || [];
const lista = tipo => (catalogo('listas') || []).filter(x => x.tipo === tipo).map(x => x.valor);
const nomeServ = id => catalogo('servicos').find(s => s.id === id)?.nome || 'Serviço';
const diaIni = d => d + 'T00:00:00-03:00', diaFim = d => d + 'T23:59:59-03:00';

/* ---------- Escolha de cliente (busca por nome ou telefone, ou cadastro rápido) ---------- */
function escolherCliente(chave, titulo = 'Cliente'){
  const sel = S.ui.f[chave], termo = S.ui.f[chave + 'Busca'] || '';
  if (sel) { const c = saDado('cli1|' + sel, async () => (await lerT(sb.from('clientes').select('id,nome,telefone,bloqueado_ate').eq('id', sel)))[0] || null);
    return campo(titulo, `<div class="row gap8"><b>${c ? esc(c.nome) : '…'}</b>${c?.telefone ? `<span class="small muted">${esc(c.telefone)}</span>` : ''}
      ${c?.bloqueado_ate && c.bloqueado_ate >= TODAY_ISO ? chip('Bloqueado até ' + dtISO(c.bloqueado_ate), 'bad') : ''}
      <button type="button" class="linkbtn small" data-act="saSel" data-k="${chave}" data-v="">Trocar</button></div>`, 'span2'); }
  const res = termo.length >= 2 ? saDado('busca|' + termo, () => buscarClientes(termo)) : null;
  return campo(titulo, `<div class="row gap8"><input class="inp" id="${chave}-q" placeholder="Nome ou telefone" value="${esc(termo)}">
      <button type="button" class="btn sm" data-act="saBuscar" data-k="${chave}">Buscar</button></div>
    ${res ? res.length ? `<div class="feed">${res.slice(0, 8).map(c => `<div class="feed-i"><div><b>${esc(c.nome)}</b><span>${esc(c.telefone || 'sem telefone')} · ${esc(c.situacao || '')}</span></div>
      <div class="r"><button type="button" class="btn sm" data-act="saSel" data-k="${chave}" data-v="${c.id}">Escolher</button></div></div>`).join('')}</div>`
      : `<p class="small muted">Nenhum cliente encontrado.</p>` : ''}
    ${termo.length >= 2 ? `<details id="novo-${chave}"><summary class="linkbtn small">Cadastrar cliente novo</summary><div class="form-grid">
      ${campo('Nome', inp(chave + '-nome', 'text', /\d/.test(termo) ? '' : termo))}${campo('Telefone (WhatsApp)', inp(chave + '-tel', 'tel', /\d/.test(termo) ? termo : ''))}
      ${campo('Como conheceu', `<select class="inp" id="${chave}-orig">${opts(lista('canal_origem').map(x => [x, x]), 'Balcão')}</select>`)}
      <button type="button" class="btn sm primary" data-act="saNovoCli" data-k="${chave}">Cadastrar</button></div></details>` : ''}`, 'span2');
}
async function buscarClientes(t){
  const dig = t.replace(/\D/g, '');
  let q = sb.from('clientes').select('id,nome,telefone,situacao').is('anonimizado_em', null).limit(20);
  q = dig.length >= 4 ? q.ilike('telefone', `%${dig}%`) : q.ilike('nome', `%${t}%`);
  return lerT(q.order('nome'));
}

/* ---------- Agenda do dia (balcão) ---------- */
function blocoAgenda(){
  const d = S.ui.f.saBalDia || TODAY_ISO, k = 'agdia|' + d;
  const ags = saDado(k, () => lerT(sb.from('agendamentos').select('*, clientes(nome,telefone), agendamento_servicos(servico_id)')
    .gte('inicio', diaIni(d)).lte('inicio', diaFim(d)).order('inicio')));
  const filtroB = S.ui.f.saBalBarb || '';
  const linhas = (ags || []).filter(a => !filtroB || a.barbeiro_id === filtroB);
  const botoes = a => {
    const b = (act, l, cls = 'btn sm') => `<button class="${cls}" data-act="${act}" data-id="${a.id}">${l}</button>`;
    if (['marcado','confirmado'].includes(a.status)) return [a.status === 'marcado' && b('saAgConfirmar', 'Confirmar'), !a.checkin_em && b('saAgCheckin', 'Chegou'),
      b('saAgIniciar', 'Iniciar', 'btn sm primary'), b('saAgComanda', 'Comanda'), !a.checkin_em && b('saAgFalta', 'Faltou'), b('saAgCancelar', 'Cancelar', 'linkbtn small')].filter(Boolean).join('');
    if (a.status === 'em_atendimento') return b('saAgTerminar', 'Terminar', 'btn sm primary') + b('saAgComanda', 'Comanda');
    if (a.status === 'concluido') return b('saAgComanda', 'Comanda');
    return '';
  };
  const item = a => `<div class="feed-i"><div><b>${hrT(a.inicio)}–${hrT(a.fim)} · ${esc(a.clientes?.nome || 'Cliente')}</b>
      <span>${esc(first(person(a.barbeiro_id)) || a.barbeiro_id)} · ${(a.agendamento_servicos || []).map(x => esc(nomeServ(x.servico_id))).join(', ')}${a.tipo === 'encaixe' ? ' · encaixe' : ''}${a.espera_min ? ` · espera ${a.espera_min} min` : ''}</span>
      ${a.observacao ? `<span class="small">${esc(a.observacao)}</span>` : ''}
      <div class="row gap6">${botoes(a)}</div></div><div class="r">${stChipSA(ST_AG, a.status)}${a.checkin_em ? `<span class="small muted">chegou ${hrT(a.checkin_em)}</span>` : ''}</div></div>`;
  const resumo = ags ? `${ags.filter(a => a.status !== 'cancelado').length} marcados · ${ags.filter(a => a.status === 'concluido').length} concluídos · ${ags.filter(a => a.status === 'faltou').length} faltas` : '';
  return saCard(`Agenda de ${d === TODAY_ISO ? 'hoje' : dLabelISO(d)}`, `${saErro(k)}${saLista(linhas.filter(a => a.status !== 'cancelado'), 'Nenhum agendamento neste dia.', item)}
      ${(ags || []).some(a => a.status === 'cancelado') ? `<details id="ag-canc"><summary class="linkbtn small">Cancelados (${ags.filter(a => a.status === 'cancelado').length})</summary>${saLista(ags.filter(a => a.status === 'cancelado'), '', a =>
        `<div class="feed-i"><div><b>${hrT(a.inicio)} · ${esc(a.clientes?.nome || '')}</b><span>${esc(a.cancelado_motivo || '')}${a.cancelado_pelo_cliente ? ' · pelo cliente' : ''}</span></div></div>`)}</details>` : ''}`,
    `<div class="row gap8"><span class="small muted">${resumo}</span><button class="btn sm" data-act="saDia" data-k="saBalDia" data-v="-1">‹</button>
      <input class="inp" type="date" value="${d}" data-f="saBalDia" aria-label="Dia"><button class="btn sm" data-act="saDia" data-k="saBalDia" data-v="1">›</button>
      <select class="inp" data-f="saBalBarb" aria-label="Barbeiro">${opts(barbeiros().map(p => [p.id, p.name]), filtroB, 'Todos')}</select></div>`);
}

function blocoNovoAgendamento(){
  const barb = S.ui.f.saNaBarb || '', d = S.ui.f.saNaDia || TODAY_ISO, servs = (S.ui.f.saNaServ || '').split(',').filter(Boolean);
  const cats = catalogo('servicos');
  const k = 'livres|' + [barb, d, servs.join('.')].join('|');
  const livres = barb && servs.length ? saDado(k, async () => { const dur = await rpc('duracao_servicos', {pessoa:barb, servs});
    const r = await rpc('horarios_livres', {pessoa:barb, d, duracao:dur || 30}); return {dur, horas:(Array.isArray(r) ? r : []).map(x => x.inicio || x)}; }) : null;
  const hora = S.ui.f.saNaHora || '';
  return saCard('Novo agendamento', `<form data-saform="agendar" class="form-grid">
      ${escolherCliente('saNaCli')}
      ${campo('Quem atende', `<select class="inp" data-f="saNaBarb">${opts(barbeiros().map(p => [p.id, p.name]), barb, 'Escolha')}</select>`)}
      ${campo('Dia', `<input class="inp" type="date" data-f="saNaDia" value="${d}" min="${TODAY_ISO}">`)}
      ${campo('Serviços', `<div class="row gap6">${cats.map(s => `<button type="button" class="btn sm ${servs.includes(s.id) ? 'primary' : ''}" data-act="saToggle" data-k="saNaServ" data-v="${s.id}">${esc(s.nome)}</button>`).join('') || saVazio}</div>`, 'span2')}
      ${campo('Horário', !barb || !servs.length ? '<span class="small muted">Escolha quem atende e os serviços.</span>' : !livres ? saVazio + saErro(k)
        : livres.horas.length ? `<div class="row gap6">${livres.horas.map(h => `<button type="button" class="btn sm ${hora === h ? 'primary' : ''}" data-act="saSel" data-k="saNaHora" data-v="${h}">${hrT(h)}</button>`).join('')}</div><span class="small muted">Duração: ${livres.dur} min</span>`
        : '<span class="small muted">Sem horário livre neste dia. Tente outro dia ou um encaixe.</span>', 'span2')}
      ${campo('Encaixe (horário manual)', `<input class="inp" id="na-enc" type="time" placeholder="hh:mm">`)}
      ${campo('Observação', inp('na-obs'))}
      ${campo('Motivo para liberar cliente bloqueado', inp('na-lib', 'text', '', 'placeholder="Só se o cliente estiver bloqueado"'))}
      <button class="btn primary">Agendar</button></form>`);
}
SA_FORMS.agendar = () => {
  const servs = (S.ui.f.saNaServ || '').split(',').filter(Boolean), enc = v$('na-enc'), d = S.ui.f.saNaDia || TODAY_ISO;
  const inicio = enc ? `${d}T${enc}:00-03:00` : S.ui.f.saNaHora;
  if (!S.ui.f.saNaCli) { toast('Escolha o cliente.'); return; }
  if (!inicio) { toast('Escolha o horário.'); return; }
  saRun(async () => { await rpc('agendar', {dados:{cliente_id:S.ui.f.saNaCli, barbeiro_id:S.ui.f.saNaBarb, servicos:servs, inicio, canal:'balcao', tipo:enc ? 'encaixe' : 'normal',
      observacao:v$('na-obs') || null, liberar_motivo:v$('na-lib') || null}});
    Object.assign(S.ui.f, {saNaCli:null, saNaCliBusca:'', saNaServ:'', saNaHora:null}); uiSave(); }, 'Agendado. O cliente recebe a confirmação quando o fluxo estiver ligado.');
};

/* ---------- Caixa e comandas ---------- */
function blocoCaixa(){
  const d = S.ui.f.saCxDia || TODAY_ISO, kc = 'caixa|' + d, kl = 'comandas|' + d;
  const cx = saDado(kc, async () => (await lerT(sb.from('caixas_dia').select('*').eq('data', d)))[0] || {});
  const cms = saDado(kl, () => lerT(sb.from('comandas').select('*, clientes(nome)').eq('caixa_data', d).order('numero')));
  const st = cx?.status;
  const topo = cx === undefined ? saVazio : !st ? (d === TODAY_ISO ? `<form data-saform="abrirCaixa" class="row gap8"><span>O caixa de hoje ainda não foi aberto.</span>
      ${campo('Troco inicial', inp('cx-troco', 'text', '0,00', 'inputmode="decimal"'))}<button class="btn primary">Abrir caixa</button></form>` : '<p class="small muted">Sem caixa neste dia.</p>')
    : `<div class="row gap8">${chip(st === 'aberto' ? 'Caixa aberto' : st === 'fechado' ? 'Caixa fechado' : 'Caixa conferido', st === 'aberto' ? 'warn' : 'good')}
      <span class="small muted">Troco inicial ${brl(cx.troco_inicial)}${cx.diferenca != null ? ` · diferença no fechamento ${brl(cx.diferenca)}` : ''}${cx.justificativa ? ` · ${esc(cx.justificativa)}` : ''}</span>
      ${st === 'fechado' && souGerenciaSA() ? `<button class="btn sm" data-act="saCxConferir" data-v="${d}">Conferir</button>` : ''}
      ${st !== 'aberto' && souGerenciaSA() ? `<button class="linkbtn small" data-act="saCxReabrir" data-v="${d}">Reabrir</button>` : ''}</div>`;
  const STC = {aberta:['Aberta', 'warn'], fechada:['Fechada', 'good'], pendente:['Pendente', 'bad'], estornada:['Estornada', '']};
  const lista_ = saLista(cms, 'Nenhuma comanda neste dia.', c => `<div class="feed-i"><div><b>#${c.numero} · ${esc(c.clientes?.nome || 'Sem cliente')}</b>
      <span>${brl(c.total)} · pago ${brl(c.pago)}${c.pedido_barbeiro ? ' · tem pedido do barbeiro' : ''}</span></div>
      <div class="r">${stChipSA(STC, c.status)}<button class="btn sm" data-act="saSel" data-k="saComanda" data-v="${c.id}">Abrir</button></div></div>`);
  const nova = st === 'aberto' ? `<details id="cx-nova"><summary class="linkbtn small">Comanda sem agendamento (venda de produto, cliente de passagem)</summary>
      <form data-saform="novaComanda" class="form-grid">${escolherCliente('saNcCli')}<button class="btn sm primary">Abrir comanda</button></form></details>` : '';
  return saCard(`Caixa de ${d === TODAY_ISO ? 'hoje' : dLabelISO(d)}`, `${saErro(kc)}${topo}${lista_}${nova}${st === 'aberto' ? blocoFecharCaixa(d) : ''}`,
    `<input class="inp" type="date" value="${d}" data-f="saCxDia" aria-label="Dia do caixa">`);
}
function blocoFecharCaixa(d){
  const k = 'previa|' + d, pv = saDado(k, () => rpc('previa_caixa', {d}));
  if (!pv || typeof pv !== 'object') return '';
  const meios = [...new Set([...lista('meio_pagamento'), ...Object.keys(pv.esperado || {})])];
  return `<details id="cx-fechar"><summary class="btn sm">Fechar o caixa</summary><form data-saform="fecharCaixa" data-d="${d}" class="stack">
    ${pv.abertas ? `<p class="callout small">Ainda há ${pv.abertas} ${pv.abertas === 1 ? 'comanda aberta' : 'comandas abertas'}. Feche ou deixe pendente antes.</p>` : ''}
    <p class="small muted">${pv.comandas} comandas fechadas, total ${brl(pv.total)}. Conte o que entrou em cada meio. Em dinheiro, conte também o troco inicial (${brl(pv.troco)}).</p>
    <div class="form-grid">${meios.map((m, i) => campo(`${esc(m)} · esperado ${brl((+(pv.esperado || {})[m] || 0) + (m === 'Dinheiro' ? +pv.troco || 0 : 0))}`, `<input class="inp" id="cx-m-${i}" data-meio="${esc(m)}" inputmode="decimal" placeholder="0,00">`)).join('')}</div>
    ${campo('Justificativa (obrigatória se houver diferença)', inp('cx-just'))}<button class="btn primary">Fechar caixa</button></form></details>`;
}
SA_FORMS.abrirCaixa = () => saRun(() => rpc('abrir_caixa', {troco:valorNum(v$('cx-troco')) || 0}), 'Caixa aberto.');
SA_FORMS.novaComanda = () => { const c = S.ui.f.saNcCli; if (!c) { toast('Escolha o cliente.'); return; }
  saRun(async () => { const id = await rpc('abrir_comanda', {cliente:c, agendamento:null}); S.ui.f.saComanda = id; S.ui.f.saNcCli = null; uiSave(); }, 'Comanda aberta.'); };
SA_FORMS.fecharCaixa = form => { const contado = {}; form.querySelectorAll('[data-meio]').forEach(el => { const v = valorNum(el.value); if (v != null) contado[el.dataset.meio] = v; });
  saRun(() => rpc('fechar_caixa', {d:form.dataset.d, contado, justificativa:v$('cx-just') || null}), 'Caixa fechado. A gerência confere.'); };

function blocoComanda(id){
  const k = 'comanda|' + id;
  const c = saDado(k, async () => {
    const [cm, itens, pags] = await Promise.all([lerT(sb.from('comandas').select('*, clientes(nome)').eq('id', id)), lerT(sb.from('comanda_itens').select('*').eq('comanda_id', id).order('id')),
      lerT(sb.from('pagamentos').select('*').eq('comanda_id', id).order('id'))]);
    return {...(cm[0] || {}), itens, pags};
  });
  const voltar = `<button class="btn sm" data-act="saSel" data-k="saComanda" data-v="">‹ Voltar ao caixa</button>`;
  if (!c) return saCard('Comanda', saErro(k) || saVazio, voltar);
  const aberta = c.status === 'aberta', pagos = (c.pags || []).filter(p => !p.estornado), falta = Math.max(0, (+c.total || 0) - (+c.pago || 0));
  const prods = catalogo('produtos').filter(p => p.ativo), servs = catalogo('servicos');
  const nomeItem = i => i.descricao || (i.servico_id ? nomeServ(i.servico_id) : prods.find(p => p.id === i.produto_id)?.nome || catalogo('produtos').find(p => p.id === i.produto_id)?.nome || 'Item');
  const linhas = (c.itens || []).map(i => `<tr><td>${esc(nomeItem(i))}${i.quantidade > 1 ? ` × ${i.quantidade}` : ''}${i.coberto_plano ? ' ' + chip('Plano', 'good') : ''}${i.regra_preco && !/^(tabela|produto)$/i.test(i.regra_preco) && !i.coberto_plano ? ` <span class="small muted">${esc(i.regra_preco)}</span>` : ''}</td>
      <td>${esc(first(person(i.barbeiro_id)) || '—')}</td><td>${brl(i.preco_tabela)}</td><td>${+i.desconto ? brl(i.desconto) + (i.motivo_desconto ? ` <span class="small muted">${esc(i.motivo_desconto)}</span>` : '') : '—'}</td><td><b>${brl((+i.valor_cobrado || 0) * (i.quantidade || 1))}</b></td>
      <td>${aberta ? `${souGerenciaSA() && !i.coberto_plano ? `<button class="linkbtn small" data-act="saItemDesc" data-id="${i.id}">Desconto</button> ` : ''}<button class="linkbtn small" data-act="saItemDel" data-id="${i.id}">Retirar</button>` : ''}</td></tr>`);
  const tipoNovo = S.ui.f.saItTipo || 'servico';
  const add = aberta ? `<form data-saform="addItem" data-id="${id}" class="form-grid">
      ${campo('Tipo', `<select class="inp" data-f="saItTipo">${opts([['servico','Serviço'], ['produto','Produto'], ['avulso','Avulso']], tipoNovo)}</select>`)}
      ${tipoNovo === 'avulso' ? campo('Descrição', inp('it-desc')) + campo('Valor', inp('it-valor', 'text', '', 'inputmode="decimal"'))
        : campo(tipoNovo === 'servico' ? 'Serviço' : 'Produto', `<select class="inp" id="it-ref">${opts((tipoNovo === 'servico' ? servs : prods).map(x => [x.id, `${x.nome} · ${brl(x.preco)}${x.estoque != null && tipoNovo === 'produto' ? ` · estoque ${x.estoque}` : ''}`]), '')}</select>`)}
      ${campo('Quem fez / vendeu', `<select class="inp" id="it-barb">${opts(team().map(p => [p.id, p.name]), '', 'Quem atendeu')}</select>`)}
      ${campo('Qtd.', inp('it-qtd', 'number', 1, 'min="1"'))}<button class="btn sm primary">Incluir</button></form>` : '';
  const pagsH = pagos.length ? `<div class="feed">${pagos.map(p => `<div class="feed-i"><div><b>${esc(p.meio)} · ${brl(p.valor)}</b><span>${hrT(p.recebido_em)} · ${esc(first(person(p.recebido_por)) || '')}</span></div>
      <div class="r">${aberta ? `<button class="linkbtn small" data-act="saPagDel" data-id="${p.id}">Remover</button>` : ''}</div></div>`).join('')}</div>` : '<p class="small muted">Nenhum pagamento registrado.</p>';
  const pagar = aberta && falta > 0 ? `<form data-saform="pagar" data-id="${id}" class="form-grid">
      ${campo('Meio', `<select class="inp" id="pg-meio">${opts(lista('meio_pagamento').map(x => [x, x]), 'Pix')}</select>`)}
      ${campo('Valor', inp('pg-valor', 'text', nf2(falta), 'inputmode="decimal"'))}<button class="btn sm primary">Registrar pagamento</button></form>` : '';
  const acoes = aberta ? `<div class="row gap8"><button class="btn primary" data-act="saCmFechar" data-id="${id}" ${falta > 0 ? 'disabled' : ''}>Fechar comanda</button>
      <button class="btn sm" data-act="saCmPendente" data-id="${id}">Deixar pendente (fiado)</button></div>`
    : c.status === 'fechada' && souGerenciaSA() ? `<button class="btn sm" data-act="saCmEstornar" data-id="${id}">Estornar comanda</button>` : '';
  return saCard(`Comanda #${c.numero || ''} · ${esc(c.clientes?.nome || 'Sem cliente')}`, `
    ${c.pedido_barbeiro ? `<p class="callout small">Pedido do barbeiro: ${esc(c.pedido_barbeiro)}</p>` : ''}
    ${saTabela(['Item', 'Quem', 'Tabela', 'Desconto', 'Cobrado', ''], linhas.length ? linhas : ['<tr><td colspan="6" class="small muted">Sem itens.</td></tr>'])}
    ${add}${saKpis([['Total', brl(c.total)], ['Pago', brl(c.pago)], ['Falta', brl(falta), '', falta > 0 ? 'warn' : 'good']])}
    <h3>Pagamentos</h3>${pagsH}${pagar}${acoes}
    ${c.status === 'pendente' ? `<p class="callout small">Pendente: ${esc(c.pendente_motivo || '')}. O valor foi para contas a receber.</p>` : ''}
    ${c.status === 'estornada' ? `<p class="callout small">Estornada: ${esc(c.estorno_motivo || '')}</p>` : ''}`, `${stChipSA({aberta:['Aberta','warn'], fechada:['Fechada','good'], pendente:['Pendente','bad'], estornada:['Estornada','']}, c.status)} ${voltar}`);
}
SA_FORMS.addItem = form => { const t = S.ui.f.saItTipo || 'servico', dados = {tipo:t, barbeiro_id:v$('it-barb') || null, quantidade:+v$('it-qtd') || 1};
  if (t === 'avulso') { dados.descricao = v$('it-desc'); dados.valor = valorNum(v$('it-valor')); if (!dados.descricao || dados.valor == null) { toast('Preencha descrição e valor.'); return; } }
  else { const ref = v$('it-ref'); if (!ref) { toast('Escolha o item.'); return; } dados[t === 'servico' ? 'servico_id' : 'produto_id'] = ref; }
  saRun(() => rpc('adicionar_item', {comanda:form.dataset.id, dados}), 'Item incluído.'); };
SA_FORMS.pagar = form => { const valor = valorNum(v$('pg-valor')); if (!valor) { toast('Informe o valor.'); return; }
  saRun(() => rpc('registrar_pagamento', {comanda:form.dataset.id, meio:v$('pg-meio'), valor}), 'Pagamento registrado.'); };

/* ---------- Clientes ---------- */
function blocoClientes(){
  const sel = S.ui.f.saFicha;
  if (sel) return fichaCliente(sel);
  const termo = S.ui.f.saCliQ || '', k = 'clientes|' + termo;
  const rows = saDado(k, () => termo.length >= 2 ? buscarClientes(termo)
    : lerT(sb.from('clientes').select('id,nome,telefone,situacao').is('anonimizado_em', null).order('atualizado_em', {ascending:false}).limit(30)));
  const SIT = {lead:['Lead', ''], ativo:['Ativo', 'good'], assinante:['Assinante', 'good'], risco:['Em risco', 'warn'], atencao:['Atenção', 'warn'], inativo:['Inativo', 'bad'], cancelado:['Cancelado', '']};
  return `${saCard('Clientes', `<form data-saform="buscaCli" class="row gap8"><input class="inp" id="cli-q" value="${esc(termo)}" placeholder="Buscar por nome ou telefone"><button class="btn sm">Buscar</button></form>
      ${saErro(k)}${saLista(rows, 'Nenhum cliente.', c => `<div class="feed-i"><div><b>${esc(c.nome)}</b><span>${esc(c.telefone || 'sem telefone')}</span></div>
        <div class="r">${stChipSA(SIT, c.situacao)}<button class="btn sm" data-act="saSel" data-k="saFicha" data-v="${c.id}">Ficha</button></div></div>`)}`)}
    ${saCard('Cadastrar cliente', `<form data-saform="novoCli" class="form-grid">${campo('Nome', inp('nc-nome'))}${campo('Telefone (WhatsApp)', inp('nc-tel', 'tel'))}
      ${campo('Nascimento', inp('nc-nasc', 'date'))}${campo('Como conheceu', `<select class="inp" id="nc-orig">${opts(lista('canal_origem').map(x => [x, x]), 'Balcão')}</select>`)}
      ${campo('Barbeiro preferido', `<select class="inp" id="nc-barb">${opts(barbeiros().map(p => [p.id, p.name]), '', 'Nenhum')}</select>`)}
      <label class="row gap6 small"><input type="checkbox" id="nc-mkt"> Aceita receber mensagens da casa no WhatsApp</label>
      <button class="btn primary">Cadastrar</button></form>`)}`;
}
SA_FORMS.buscaCli = () => { S.ui.f.saCliQ = v$('cli-q'); uiSave(); render(); };
SA_FORMS.novoCli = () => { const nome = v$('nc-nome'); if (!nome) { toast('Informe o nome.'); return; }
  saRun(async () => { const id = await rpc('salvar_cliente', {dados:{nome, telefone:v$('nc-tel') || null, nascimento:v$('nc-nasc') || null, origem_canal:v$('nc-orig'), barbeiro_preferido_id:v$('nc-barb') || null}});
    if ($('#nc-mkt')?.checked) await rpc('registrar_consentimento', {cliente:id, tipo:'marketing', aceito:true, canal:'balcao', versao:1});
    S.ui.f.saFicha = id; uiSave(); }, 'Cliente cadastrado.'); };

function fichaCliente(id){
  const k = 'ficha|' + id, f = saDado(k, () => rpc('ficha_cliente', {cliente:id}));
  const voltar = `<button class="btn sm" data-act="saSel" data-k="saFicha" data-v="">‹ Clientes</button>`;
  if (!f || typeof f !== 'object') return saCard('Ficha do cliente', saErro(k) || saVazio, voltar);
  const c = f.cliente || {}, a = f.assinatura, planos = catalogo('planos').filter(p => p.ativo);
  const mk = (f.consentimentos || {}).marketing, mkt = mk == null ? null : {aceito:mk};
  const dados = `<div class="form-grid">${[['Telefone', c.telefone], ['E-mail', c.email], ['Nascimento', c.nascimento && dtISO(c.nascimento)], ['Origem', c.origem_canal], ['Visitas', c.visitas],
      ['Última visita', c.ultima_visita && dtISO(c.ultima_visita)], ['Barbeiro preferido', c.barbeiro_preferido_id && person(c.barbeiro_preferido_id)?.name], ['Healthscore', c.healthscore],
      ['Mensagens da casa', mkt ? (mkt.aceito ? 'aceita' : 'recusou') : 'não perguntado']]
      .map(([l, v]) => campo(l, `<span>${v == null || v === '' ? '—' : esc(String(v))}</span>`)).join('')}</div>
    ${c.bloqueado_ate && c.bloqueado_ate >= TODAY_ISO ? `<p class="callout small">Bloqueado até ${dtISO(c.bloqueado_ate)}: ${esc(c.bloqueio_motivo || '')}
      ${souGerenciaSA() ? `<button class="linkbtn small" data-act="saDesbloquear" data-id="${id}">Desbloquear</button>` : ''}</p>` : ''}
    <div class="row gap8"><button class="btn sm" data-act="saConsent" data-id="${id}" data-v="${mkt?.aceito ? '0' : '1'}">${mkt?.aceito ? 'Registrar que não quer mais mensagens' : 'Registrar aceite de mensagens'}</button>
      <button class="btn sm" data-act="saOport" data-id="${id}">Abrir oportunidade de assinatura</button></div>`;
  const ass = a && !['cancelada','expirada'].includes(a.status) ? `<div class="row gap8">${stChipSA(ST_ASS, a.status)}<b>${esc(a.plano || catalogo('planos').find(p => p.id === a.plano_id)?.nome || '')}</b><span class="small muted">${brl(a.valor)}/mês · próxima cobrança ${dtISO(a.proxima_cobranca)}</span></div>
      ${a.link_url ? `<p class="small">Link de pagamento: <a href="${esc(a.link_url)}" target="_blank" rel="noopener">${esc(a.link_url)}</a></p>` : ''}`
    : `<form data-saform="assinar" data-id="${id}" class="form-grid">${campo('Plano', `<select class="inp" id="as-plano">${opts(planos.map(p => [p.id, `${p.nome} · ${brl(p.preco)}`]), '')}</select>`)}
      ${campo('Dia da cobrança', inp('as-dia', 'number', '', 'min="1" max="28" placeholder="Hoje"'))}<button class="btn sm primary">Criar assinatura</button></form>
      <p class="small muted">A assinatura fica aguardando o primeiro pagamento pelo link do gateway (Celcoin). Até a integração estar ligada, a gerência marca o pagamento em Assinaturas.</p>`;
  const prox = saLista(f.proximos || [], 'Nenhum horário marcado.', g => `<div class="feed-i"><div><b>${dtT(g.inicio)} ${hrT(g.inicio)}</b><span>${esc(g.barbeiro || '')}</span></div><div class="r">${stChipSA(ST_AG, g.status)}</div></div>`);
  const cmds = saLista(f.comandas || [], 'Nenhuma visita registrada.', x => `<div class="feed-i"><div><b>#${x.numero} · ${dtISO(x.data)}</b><span>${esc((x.itens || []).filter(Boolean).join(', '))}</span></div><div class="r">${brl(x.total)}</div></div>`);
  const tl = saLista((f.linha_do_tempo || []).slice(0, 40), 'Sem registros.', e => `<div class="feed-i"><div><b>${esc(e.tipo)}</b><span>${dtT(e.em)} ${hrT(e.em)}${e.dados && Object.keys(e.dados).length ? ' · ' + esc(Object.entries(e.dados).map(([k2, v]) => `${k2}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(', ')) : ''}</span></div></div>`);
  const tarefas = saLista(f.tarefas || [], 'Nenhuma tarefa aberta.', t => `<div class="feed-i"><div><b>${esc(t.titulo)}</b><span>prazo ${dtT(t.prazo)} ${hrT(t.prazo)}</span></div>
      <div class="r"><button class="btn sm" data-act="saTarefaOk" data-id="${t.id}">Concluir</button></div></div>`);
  const notas = (f.notas || []).length ? `<p class="small">${f.notas.map(n => `<b>${n.nota}</b> ${n.comentario ? '“' + esc(n.comentario) + '”' : ''} (${dtT(n.em)})`).join(' · ')}</p>` : '';
  return `${saCard(esc(c.nome || 'Cliente'), dados, voltar)}
    <div class="grid cols-eq">${saCard('Assinatura', ass)}${saCard('Próximos horários', prox)}</div>
    <div class="grid cols-eq">${saCard('Tarefas', `${tarefas}<form data-saform="tarefa" data-id="${id}" class="row gap8"><input class="inp" id="tf-t" placeholder="Nova tarefa sobre este cliente"><button class="btn sm">Criar</button></form>`)}
      ${saCard('Nota do atendimento', `${notas}<form data-saform="nota" data-id="${id}" class="row gap8"><input class="inp" id="nt-n" type="number" min="0" max="10" placeholder="0 a 10" style="width:90px"><input class="inp" id="nt-c" placeholder="Comentário"><button class="btn sm">Registrar</button></form>`)}</div>
    <div class="grid cols-eq">${saCard('Visitas', cmds)}${saCard('Linha do tempo', tl)}</div>
    ${souGerenciaSA() ? saCard('LGPD', `<p class="small muted">Pedido de exclusão: os dados pessoais são apagados e as vendas continuam no financeiro sem identificação. Só o dono executa.</p>
      <button class="btn sm" data-act="saAnonimizar" data-id="${id}">Atender pedido de exclusão</button>`) : ''}`;
}
SA_FORMS.assinar = form => { const plano = v$('as-plano'); if (!plano) { toast('Escolha o plano.'); return; }
  saRun(() => rpc('criar_assinatura', {cliente:form.dataset.id, plano, canal:'balcao', dia:+v$('as-dia') || null, vendido_por:S.ui.user}), 'Assinatura criada. Falta o primeiro pagamento.'); };
SA_FORMS.tarefa = form => { const t = v$('tf-t'); if (!t) return; saRun(() => rpc('nova_tarefa', {dados:{titulo:t, cliente_id:form.dataset.id}}), 'Tarefa criada.'); };
SA_FORMS.nota = form => { const n = +v$('nt-n'); if (v$('nt-n') === '' || n < 0 || n > 10) { toast('Nota de 0 a 10.'); return; }
  saRun(() => rpc('registrar_nota', {cliente:form.dataset.id, nota:n, comentario:v$('nt-c') || null, comanda:null, canal:'balcao'}), 'Nota registrada.'); };

/* ---------- Página do balcão ---------- */
function paginaBalcao(){
  if (!saOn()) return '<p class="callout">O SuperApp está desligado.</p>';
  if (S.ui.f.saComanda) return blocoComanda(S.ui.f.saComanda);
  const [seg, cur] = segSA('saBalSeg', [['agenda','Agenda'], ['novo','Agendar'], ['caixa','Caixa'], ['clientes','Clientes']], 'agenda');
  const corpo = cur === 'novo' ? blocoNovoAgendamento() : cur === 'caixa' ? blocoCaixa() : cur === 'clientes' ? blocoClientes() : blocoAgenda();
  return `<div class="row gap8">${seg}<button class="linkbtn small" data-act="saRecarregar">Atualizar</button></div>${corpo}`;
}
SA_PAGINAS.sa_balcao = () => ph('Balcão · ' + DIA_CURTO, 'Agenda e caixa', 'Agenda do dia, comandas, pagamentos e fechamento do caixa.') + `<div class="stack sa">${paginaBalcao()}</div>`;
SA_PAGINAS.sa_clientes = () => ph('Balcão', 'Clientes', 'Cadastro, ficha, assinatura e histórico de cada cliente.') + `<div class="stack sa">${saOn() ? blocoClientes() : ''}</div>`;
SA_TELAS.balcao = () => `<div><p class="eyebrow">Balcão</p><h1 class="p-title">Agenda e caixa</h1></div><div class="stack sa">${paginaBalcao()}</div>`;

/* ---------- Ações ---------- */
const pedir = (msg, padrao = '') => { const r = window.prompt(msg, padrao); return r == null ? null : r.trim(); };
Object.assign(A, {
  saBuscar(d){ S.ui.f[d.k + 'Busca'] = ($('#' + d.k + '-q')?.value || '').trim(); uiSave(); render(); },
  saToggle(d){ const l = (S.ui.f[d.k] || '').split(',').filter(Boolean), i = l.indexOf(d.v); if (i >= 0) l.splice(i, 1); else l.push(d.v); S.ui.f[d.k] = l.join(','); S.ui.f.saNaHora = null; uiSave(); render(); },
  saNovoCli(d){ const nome = v$(d.k + '-nome'); if (!nome) { toast('Informe o nome.'); return; }
    saRun(async () => { S.ui.f[d.k] = await rpc('salvar_cliente', {dados:{nome, telefone:v$(d.k + '-tel') || null, origem_canal:v$(d.k + '-orig') || 'Balcão'}}); uiSave(); }, 'Cliente cadastrado.'); },
  saAgConfirmar(d){ saRun(() => rpc('confirmar_agendamento', {agendamento:d.id}), 'Confirmado.'); },
  saAgCheckin(d){ saRun(() => rpc('checkin', {agendamento:d.id}), 'Chegada registrada.'); },
  saAgIniciar(d){ saRun(() => rpc('iniciar_atendimento', {agendamento:d.id}), 'Atendimento iniciado.'); },
  saAgTerminar(d){ saRun(() => rpc('terminar_atendimento', {agendamento:d.id}), 'Atendimento terminado. Feche a comanda no caixa.'); },
  saAgFalta(d){ if (!confirmar(null, 'falta-' + d.id, 'Toque de novo em Faltou para confirmar.')) return; saRun(() => rpc('marcar_falta', {agendamento:d.id}), 'Falta registrada.'); },
  saAgCancelar(d){ const m = pedir('Motivo do cancelamento:'); if (m == null) return; const cli = window.confirm('O cancelamento foi pedido pelo cliente?');
    saRun(() => rpc('cancelar_agendamento', {agendamento:d.id, motivo:m || null, pelo_cliente:cli}), 'Agendamento cancelado.'); },
  saAgComanda(d){ saRun(async () => { const ag = (SA.cache['agdia|' + (S.ui.f.saBalDia || TODAY_ISO)] || []).find(a => a.id === d.id);
    S.ui.f.saComanda = await rpc('abrir_comanda', {cliente:ag?.cliente_id || null, agendamento:d.id}); uiSave(); }); },
  saCxConferir(d){ saRun(() => rpc('conferir_caixa', {d:d.v}), 'Caixa conferido.'); },
  saCxReabrir(d){ const m = pedir('Motivo para reabrir o caixa:'); if (!m) return; saRun(() => rpc('reabrir_caixa', {d:d.v, motivo:m}), 'Caixa reaberto.'); },
  saItemDesc(d){ const v = valorNum(pedir('Valor do desconto (R$):')); if (v == null) return; const m = pedir('Motivo do desconto:', 'Cortesia'); if (!m) return;
    saRun(() => rpc('descontar_item', {item:+d.id, valor_desconto:v, motivo:m}), 'Desconto aplicado.'); },
  saItemDel(d){ saRun(() => rpc('remover_item', {item:+d.id}), 'Item retirado.'); },
  saPagDel(d){ saRun(() => rpc('remover_pagamento', {pagamento:+d.id}), 'Pagamento removido.'); },
  saCmFechar(d){ saRun(async () => { await rpc('fechar_comanda', {comanda:d.id}); S.ui.f.saComanda = null; uiSave(); }, 'Comanda fechada.'); },
  saCmPendente(d){ const m = pedir('Por que fica pendente? (vira conta a receber)'); if (!m) return;
    saRun(async () => { await rpc('deixar_pendente', {comanda:d.id, motivo:m}); S.ui.f.saComanda = null; uiSave(); }, 'Comanda pendente. Foi para contas a receber.'); },
  saCmEstornar(d){ const m = pedir('Motivo do estorno:', lista('motivo_estorno')[0] || ''); if (!m) return; saRun(() => rpc('estornar_comanda', {comanda:d.id, motivo:m}), 'Comanda estornada.'); },
  saDesbloquear(d){ const m = pedir('Motivo para desbloquear:'); if (!m) return; saRun(() => rpc('desbloquear_cliente', {cliente:d.id, motivo:m}), 'Cliente desbloqueado.'); },
  saConsent(d){ saRun(() => rpc('registrar_consentimento', {cliente:d.id, tipo:'marketing', aceito:d.v === '1', canal:'balcao', versao:1}), 'Preferência registrada.'); },
  saOport(d){ saRun(() => rpc('abrir_oportunidade', {cliente:d.id, funil:'Assinatura', interesse:null}), 'Oportunidade aberta em Vendas.'); },
  saTarefaOk(d){ const r = pedir('Resultado:', 'Feito'); if (r == null) return; saRun(() => rpc('concluir_tarefa', {tarefa:d.id, resultado:r || 'Feito', reabrir_em_dias:null}), 'Tarefa concluída.'); },
  saAnonimizar(d){ if (!confirmar(null, 'anon-' + d.id, 'Isto apaga os dados pessoais do cliente e não pode ser desfeito. Toque de novo para confirmar.')) return;
    const m = pedir('Motivo (ex.: pedido do titular por WhatsApp em dd/mm):'); if (!m) return;
    saRun(async () => { await rpc('anonimizar_cliente', {cliente:d.id, motivo:m}); S.ui.f.saFicha = null; uiSave(); }, 'Dados pessoais apagados.'); },
});
