/* =========================================================
   Hype SuperApp · gestão: painel do negócio, assinaturas, financeiro,
   comissões, vendas e relacionamento, conversas e ajustes.
   Processos 03, 04, 06, 07 e 08. Escrita só por RPC; o banco confere quem pode.
   ========================================================= */
const mesSel = chave => S.ui.f[chave] || TODAY_ISO.slice(0, 7);
const mesInput = chave => `<input class="inp" type="month" value="${mesSel(chave)}" data-f="${chave}" aria-label="Mês">`;
const pctT = v => v == null ? '—' : nf2(v) + '%';
const souDonoSA = () => me()?.role === 'socio' || me()?.role === 'dev';
const semLeitura = '<p class="callout small">Esta tela é da gerência e dos sócios.</p>';
const pg = (titulo, lead, corpo) => ph('Negócio', titulo, lead) + `<div class="stack sa">${!saOn() ? '<p class="callout">O SuperApp está desligado.</p>' : souGerenciaSA() ? corpo() : semLeitura}</div>`;

/* ---------- Painel do negócio (processo 08 e indicadores do blueprint) ---------- */
function paginaPainelNegocio(){
  const m = mesSel('saPnMes') + '-01', k = 'painel|' + m, p = saDado(k, () => rpc('painel_dono', {mes:m}));
  if (!p || typeof p !== 'object') return saErro(k) || saVazio;
  const k1 = saKpis([...[['Assinantes ativos', p.assinantes_ativos ?? 0, `${p.em_falha || 0} com cobrança falhando · ${p.suspensas || 0} suspensas`, p.em_falha ? 'warn' : ''],
    ['Receita recorrente (MRR)', brl(p.mrr)], ['Novas assinaturas', p.novas_assinaturas ?? 0, `${p.cancelamentos || 0} cancelamentos`],
    ['Churn do mês', pctT(p.churn_pct), '', (p.churn_pct || 0) > 5 ? 'bad' : '']], ...[['Receita de assinaturas', brl(p.receita_assinaturas)], ['Receita do balcão', brl(p.receita_balcao)], ['Atendimentos', p.atendimentos ?? 0, `ticket médio ${brl(p.ticket_medio)}`],
    ['Despesas pagas', brl(p.despesas), `entradas ${brl(p.entradas)}`]], ...[['NPS', p.nps ?? '—', `${p.notas || 0} notas no mês`, p.nps == null ? '' : p.nps >= 70 ? 'good' : p.nps >= 30 ? 'warn' : 'bad'],
    ['Clientes em risco', p.clientes_risco ?? 0, `${p.clientes_atencao || 0} pedem atenção`, p.clientes_risco ? 'warn' : ''], ['Leads no mês', p.leads_mes ?? 0, `${p.oportunidades_abertas || 0} oportunidades abertas`],
    ['Tarefas', p.tarefas_abertas ?? 0, `${p.tarefas_atrasadas || 0} atrasadas · ${p.conversas_esperando || 0} conversas esperando`, p.tarefas_atrasadas ? 'bad' : '']]]);
  const usos = (p.uso_planos || []).map(u => `<tr><td>${esc(u.plano)}</td><td>${u.assinantes}</td><td>${brl(u.receita)}</td><td>${u.usos}</td></tr>`);
  const avisos = [p.contas_vencendo && `${p.contas_vencendo} contas vencem nos próximos dias`, p.divergencias && `${p.divergencias} divergências de conciliação abertas`].filter(Boolean);
  return `${avisos.length ? `<p class="callout small">${avisos.join(' · ')}.</p>` : ''}${k1}
    ${saCard('Uso dos planos no mês', usos.length ? saTabela(['Plano', 'Assinantes', 'Receita', 'Usos'], usos) : '<p class="small muted">Sem assinaturas ainda.</p>')}
    ${saCard('Produção por profissional', blocoRanking(m))}`;
}
function blocoRanking(m){
  const k = 'rank|' + m, r = saDado(k, () => rpc('ranking_mes', {mes:m}));
  if (!Array.isArray(r)) return saErro(k) || (r === undefined ? saVazio : '<p class="small muted">Só os sócios veem a produção de todos.</p>');
  return saTabela(['Profissional', 'Atendimentos', 'Faturamento', 'Produtos', 'Fichas'], r.map(x => `<tr><td>${esc(x.nome)}</td><td>${x.atendimentos}</td><td>${brl(x.faturamento)}</td><td>${x.produtos}</td><td>${x.fichas}</td></tr>`));
}
SA_PAGINAS.sa_painel = () => ph('Negócio', 'Painel do negócio', 'Assinaturas, receita, atendimento e relacionamento do mês.', mesInput('saPnMes'))
  + `<div class="stack sa">${!saOn() ? '<p class="callout">O SuperApp está desligado.</p>' : souGerenciaSA() ? paginaPainelNegocio() : semLeitura}</div>`;

/* ---------- Assinaturas e cobrança (processo 03) ---------- */
function paginaAssinaturas(){
  const filtro = S.ui.f.saAsSt || 'ativas', k = 'ass|' + filtro;
  const sts = {ativas:['ativa'], problema:['em_falha','suspensa','pendente'], pausadas:['pausada'], encerradas:['cancelada','expirada']}[filtro];
  const rows = saDado(k, () => lerT(sb.from('assinaturas').select('*, clientes(nome,telefone), planos!assinaturas_plano_id_fkey(nome)').in('status', sts).order('proxima_cobranca').limit(300)));
  const kc = 'cobr', cobr = saDado(kc, () => lerT(sb.from('cobrancas_assinatura').select('*, assinaturas(cliente_id, clientes(nome), planos!assinaturas_plano_id_fkey(nome))').in('status', ['prevista','falhou']).order('referencia').limit(100)));
  const planos = catalogo('planos');
  const item = a => `<div class="feed-i"><div><b>${esc(a.clientes?.nome || '')} · ${esc(a.planos?.nome || '')}</b>
      <span>${brl(a.valor)}/mês · dia ${a.dia_cobranca || '—'} · próxima ${dtISO(a.proxima_cobranca)}${a.falhas_seguidas ? ` · ${a.falhas_seguidas} falhas seguidas` : ''}${a.pausa_ate ? ` · pausada até ${dtISO(a.pausa_ate)}` : ''}${a.valida_ate ? ` · válida até ${dtISO(a.valida_ate)}` : ''}</span>
      <div class="row gap6">${['ativa','em_falha'].includes(a.status) ? `<button class="btn sm" data-act="saAsPausar" data-id="${a.id}">Pausar</button>
        <select class="inp" data-astroca="${a.id}" aria-label="Trocar plano"><option value="">Trocar plano…</option>${planos.filter(p => p.ativo && p.id !== a.plano_id).map(p => `<option value="${p.id}">${esc(p.nome)} · ${brl(p.preco)}</option>`).join('')}</select>
        ${souDonoSA() ? `<button class="btn sm" data-act="saAsReajustar" data-id="${a.id}">Reajustar</button>` : ''}<button class="linkbtn small" data-act="saAsCancelar" data-id="${a.id}">Cancelar</button>` : ''}
        ${['pausada','suspensa','cancelada'].includes(a.status) ? `<button class="btn sm" data-act="saAsReativar" data-id="${a.id}">Reativar</button>` : ''}
        <button class="linkbtn small" data-act="saAbrirFicha" data-id="${a.cliente_id}">Ficha</button></div></div>
      <div class="r">${stChipSA(ST_ASS, a.status)}</div></div>`;
  const cobrH = saLista(cobr, 'Nenhuma cobrança em aberto.', c => `<div class="feed-i"><div><b>${esc(c.assinaturas?.clientes?.nome || '')} · ${esc(c.assinaturas?.planos?.nome || '')}</b>
      <span>${brl(c.valor)} · referência ${dtISO(c.referencia)} · vence ${dtISO(c.vencimento)}${c.tentativas ? ` · ${c.tentativas} tentativas` : ''}</span></div>
      <div class="r">${chip(c.status === 'falhou' ? 'Falhou' : 'Prevista', c.status === 'falhou' ? 'bad' : '')}<button class="btn sm" data-act="saCobrPagar" data-id="${c.id}">Recebido por fora</button></div></div>`);
  return `<div class="row gap8">${segUi('saAsSt', [['ativas','Ativas'], ['problema','Com problema'], ['pausadas','Pausadas'], ['encerradas','Encerradas']], filtro)}</div>
    ${saCard('Assinaturas', saErro(k) + saLista(rows, 'Nenhuma assinatura neste grupo.', item))}
    ${saCard('Cobranças em aberto', `${saErro(kc)}${cobrH}<p class="small muted">A cobrança automática é feita pelo gateway (Celcoin) quando a integração estiver ligada. "Recebido por fora" baixa a mensalidade paga em Pix ou dinheiro no balcão.</p>`)}`;
}
SA_PAGINAS.sa_assinaturas = () => pg('Assinaturas', 'Planos ativos, cobranças, pausas, trocas e cancelamentos.', paginaAssinaturas);

/* ---------- Financeiro (processo 04) ---------- */
function paginaFinanceiro(){
  const m = mesSel('saFnMes'), ini = m + '-01', fim = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).toISOString().slice(0, 10);
  const kc = 'contas', contas = saDado(kc, () => lerT(sb.from('contas').select('*').eq('status', 'aberta').order('vencimento').limit(200)));
  const kl = 'lanc|' + m, lanc = saDado(kl, () => lerT(sb.from('lancamentos').select('*').gte('data', ini).lte('data', fim).order('data', {ascending:false}).limit(500)));
  const kd = 'diverg', div = saDado(kd, () => lerT(sb.from('divergencias').select('*').eq('status', 'aberta').order('criado_em')));
  const ent = (lanc || []).filter(l => l.tipo === 'entrada' && !l.estornado).reduce((s, l) => s + +l.valor, 0), sai = (lanc || []).filter(l => l.tipo === 'saida' && !l.estornado).reduce((s, l) => s + +l.valor, 0);
  const porCat = {}; (lanc || []).filter(l => !l.estornado).forEach(l => { const x = porCat[l.categoria] ??= {e:0, s:0}; x[l.tipo === 'entrada' ? 'e' : 's'] += +l.valor; });
  const cats = lista('categoria_despesa');
  const contaH = saLista(contas, 'Nenhuma conta em aberto.', c => `<div class="feed-i"><div><b>${esc(c.descricao)}</b><span>${c.tipo === 'pagar' ? 'A pagar' : 'A receber'} · ${esc(c.categoria)} · vence ${dtISO(c.vencimento)}${c.fornecedor ? ' · ' + esc(c.fornecedor) : ''}${c.recorrente_mensal ? ' · todo mês' : ''}</span></div>
      <div class="r">${chip(brl(c.valor), c.vencimento < TODAY_ISO ? 'bad' : c.tipo === 'receber' ? 'good' : '')}<button class="btn sm" data-act="saContaBaixar" data-id="${c.id}" data-v="${c.valor}">${c.tipo === 'pagar' ? 'Paguei' : 'Recebi'}</button>
      <button class="linkbtn small" data-act="saContaCancelar" data-id="${c.id}">Cancelar</button></div></div>`);
  const nova = `<details id="fn-nova"><summary class="btn sm">Nova conta</summary><form data-saform="conta" class="form-grid">
      ${campo('Tipo', `<select class="inp" id="ct-tipo">${opts([['pagar','A pagar'], ['receber','A receber']], 'pagar')}</select>`)}${campo('Descrição', inp('ct-desc'))}
      ${campo('Categoria', `<select class="inp" id="ct-cat">${opts(cats.map(x => [x, x]), 'Outras')}</select>`)}${campo('Fornecedor', inp('ct-forn'))}
      ${campo('Valor', inp('ct-valor', 'text', '', 'inputmode="decimal"'))}${campo('Vencimento', inp('ct-venc', 'date', TODAY_ISO))}
      <label class="row gap6 small"><input type="checkbox" id="ct-rec"> Repete todo mês</label><button class="btn sm primary">Salvar</button></form></details>`;
  const manual = `<details id="fn-manual"><summary class="btn sm">Lançamento avulso</summary><form data-saform="lancManual" class="form-grid">
      ${campo('Tipo', `<select class="inp" id="lm-tipo">${opts([['saida','Saída'], ['entrada','Entrada']], 'saida')}</select>`)}${campo('Descrição', inp('lm-desc'))}
      ${campo('Categoria', `<select class="inp" id="lm-cat">${opts(cats.map(x => [x, x]), 'Outras')}</select>`)}${campo('Valor', inp('lm-valor', 'text', '', 'inputmode="decimal"'))}
      ${campo('Meio', `<select class="inp" id="lm-meio">${opts(lista('meio_pagamento').map(x => [x, x]), 'Pix')}</select>`)}${campo('Data', inp('lm-data', 'date', TODAY_ISO))}<button class="btn sm primary">Lançar</button></form></details>`;
  const divH = saLista(div, 'Nenhuma divergência aberta.', x => `<div class="feed-i"><div><b>${esc(x.descricao)}</b><span>${esc(x.tipo)} · ${brl(x.valor)} · ${dtT(x.criado_em)}</span></div>
      <div class="r"><button class="btn sm" data-act="saDivResolver" data-id="${x.id}">Resolver</button></div></div>`);
  const lancH = (lanc || []).slice(0, 60).map(l => `<tr class="${l.estornado ? 'muted' : ''}"><td>${dtISO(l.data)}</td><td>${esc(l.descricao || '')}</td><td>${esc(l.categoria || '')}</td><td>${esc(l.meio || '')}</td>
      <td>${l.tipo === 'entrada' ? '' : '−'}${brl(l.valor)}${l.estornado ? ' (estornado)' : ''}</td></tr>`);
  return `${saKpis([['Entradas no mês', brl(ent), '', 'good'], ['Saídas no mês', brl(sai)], ['Resultado', brl(ent - sai), '', ent - sai >= 0 ? 'good' : 'bad'],
      ['Contas em aberto', (contas || []).length, `${(contas || []).filter(c => c.vencimento < TODAY_ISO).length} vencidas`, (contas || []).some(c => c.vencimento < TODAY_ISO) ? 'bad' : '']])}
    ${saCard('Contas a pagar e a receber', `${saErro(kc)}${contaH}<div class="row gap8">${nova}${manual}</div>`)}
    <div class="grid cols-eq">${saCard('Por categoria', saTabela(['Categoria', 'Entradas', 'Saídas'], Object.entries(porCat).sort((a, b) => b[1].s + b[1].e - a[1].s - a[1].e).map(([c, x]) => `<tr><td>${esc(c)}</td><td>${brl(x.e)}</td><td>${brl(x.s)}</td></tr>`)))}
      ${saCard('Conciliação', `${saErro(kd)}${divH}<form data-saform="extrato" class="stack"><p class="small muted">Importar extrato (CSV com data;descrição;valor, um por linha). As linhas que não batem com os lançamentos viram divergência.</p>
        <select class="inp" id="ex-orig">${opts([['banco','Banco'], ['maquininha','Maquininha'], ['gateway','Gateway']], 'banco')}</select><textarea class="inp" id="ex-txt" rows="3" placeholder="2026-12-01;Pix recebido;150,00"></textarea><button class="btn sm">Importar</button></form>`)}</div>
    ${saCard('Lançamentos do mês', saErro(kl) + (lanc ? lancH.length ? saTabela(['Data', 'Descrição', 'Categoria', 'Meio', 'Valor'], lancH) : '<p class="small muted">Sem lançamentos.</p>' : saVazio))}`;
}
SA_PAGINAS.sa_financeiro = () => ph('Negócio', 'Financeiro', 'Caixa, contas, lançamentos e conciliação.', mesInput('saFnMes'))
  + `<div class="stack sa">${!saOn() ? '<p class="callout">O SuperApp está desligado.</p>' : souGerenciaSA() ? paginaFinanceiro() : semLeitura}</div>`;
SA_FORMS.conta = () => { const valor = valorNum(v$('ct-valor')); if (!v$('ct-desc') || valor == null) { toast('Preencha descrição e valor.'); return; }
  saRun(() => rpc('salvar_conta', {dados:{tipo:v$('ct-tipo'), descricao:v$('ct-desc'), categoria:v$('ct-cat'), fornecedor:v$('ct-forn') || null, valor, vencimento:v$('ct-venc'), recorrente_mensal:$('#ct-rec')?.checked}}), 'Conta salva.'); };
SA_FORMS.lancManual = () => { const valor = valorNum(v$('lm-valor')); if (!v$('lm-desc') || !valor) { toast('Preencha descrição e valor.'); return; }
  saRun(() => rpc('lancar_manual', {tipo:v$('lm-tipo'), valor, categoria:v$('lm-cat'), descricao:v$('lm-desc'), meio:v$('lm-meio'), data:v$('lm-data')}), 'Lançado.'); };
SA_FORMS.extrato = () => { const linhas = v$('ex-txt').split('\n').map(l => l.split(';').map(x => x.trim())).filter(l => l.length >= 3)
    .map(([data, descricao, valor]) => ({data, descricao, valor:valorNum(valor)})).filter(l => l.data && l.valor != null);
  if (!linhas.length) { toast('Nenhuma linha válida. Use data;descrição;valor.'); return; }
  saRun(() => rpc('importar_extrato', {origem:v$('ex-orig'), linhas}), `${linhas.length} linhas importadas.`); };

/* ---------- Comissões e cota-parte (processo 04, D-32, D-62) ---------- */
function paginaComissoes(){
  const kq = 'quinz', qs = saDado(kq, () => lerT(sb.from('quinzenas').select('*').order('periodo', {ascending:false}).limit(12)));
  const sel = S.ui.f.saQz || (qs && qs[0]?.periodo), kc = 'comis|' + sel;
  const cs = sel ? saDado(kc, () => lerT(sb.from('comissoes').select('*').eq('periodo', sel).order('total', {ascending:false}))) : [];
  const q = (qs || []).find(x => x.periodo === sel);
  const STQ = {aberta:['Aberta', ''], calculada:['Calculada', 'warn'], publicada:['Publicada', 'good'], paga:['Paga', 'good']};
  const hoje16 = TODAY_ISO.slice(8) >= '16' ? TODAY_ISO.slice(0, 8) + '16' : TODAY_ISO.slice(0, 8) + '01';
  const linhas = (cs || []).map(c => `<tr><td>${esc(person(c.pessoa_id)?.name || c.pessoa_id)}${person(c.pessoa_id)?.parceiro ? '' : ' <span class="small muted">pró-labore</span>'}</td><td>${c.atendimentos}</td><td>${brl(c.servicos)}</td><td>${brl(c.produtos)}</td>
      <td>${brl(+c.headspa + +c.massagem)}</td><td>${c.fichas} · ${brl(+c.pote + +c.extra_pote)}</td><td>${+c.ajustes ? brl(c.ajustes) : '—'}</td><td><b>${brl(c.total)}</b></td>
      <td>${q && ['aberta','calculada'].includes(q.status) ? `<button class="linkbtn small" data-act="saComAjuste" data-id="${c.pessoa_id}" data-v="${sel}">Ajustar</button>` : ''}</td></tr>`);
  return `${saCard('Quinzenas', `${saErro(kq)}<div class="row gap6">${(qs || []).map(x => `<button class="btn sm ${x.periodo === sel ? 'primary' : ''}" data-act="saSel" data-k="saQz" data-v="${x.periodo}">${dtISO(x.periodo)} ${STQ[x.status]?.[0] || x.status}</button>`).join('')}</div>
      <div class="row gap8"><button class="btn sm" data-act="saQzCalcular" data-v="${sel || hoje16}">Calcular ${sel ? 'de novo' : 'esta quinzena'}</button>
      ${!sel || sel !== hoje16 ? `<button class="btn sm" data-act="saQzCalcular" data-v="${hoje16}">Calcular a quinzena atual (${dtISO(hoje16)})</button>` : ''}
      ${q?.status === 'calculada' && souDonoSA() ? `<button class="btn sm primary" data-act="saQzPublicar" data-v="${sel}">Publicar para a equipe</button>` : ''}
      ${q?.status === 'publicada' && souDonoSA() ? `<button class="btn sm primary" data-act="saQzPagar" data-v="${sel}">Marcar como paga</button>` : ''}</div>
      ${q ? `<p class="small muted">${q.base_pote != null ? `Base do pote ${brl(q.base_pote)} · pote ${brl(q.valor_pote)} · ${q.fichas_total || 0} fichas na casa. ` : ''}Ao publicar, o valor de cada parceiro vai para Notas fiscais e a equipe vê no app.</p>` : ''}`)}
    ${sel ? saCard(`Quinzena de ${dtISO(sel)}`, saErro(kc) + (cs ? cs.length ? saTabela(['Pessoa', 'Atend.', 'Avulsos', 'Produtos', 'Spa', 'Cota-parte', 'Ajustes', 'Total', ''], linhas) : '<p class="small muted">Nada calculado ainda.</p>' : saVazio)) : ''}
    ${souDonoSA() ? saCard('Ajuste do pote do mês', `<form data-saform="ajPote" class="form-grid">${campo('Mês', inp('ap-mes', 'month', TODAY_ISO.slice(0, 7)))}${campo('Valor (+ ou −)', inp('ap-valor', 'text', '', 'inputmode="decimal"'))}${campo('Motivo', inp('ap-mot'))}<button class="btn sm">Ajustar</button></form>`) : ''}`;
}
SA_PAGINAS.sa_comissoes = () => pg('Comissões e cota-parte', 'Cálculo por quinzena, ajustes, publicação e pagamento.', paginaComissoes);
SA_FORMS.ajPote = () => { const valor = valorNum(v$('ap-valor').replace(/^−/, '-')); if (valor == null || !v$('ap-mot')) { toast('Informe valor e motivo.'); return; }
  saRun(() => rpc('ajustar_pote', {mes:v$('ap-mes') + '-01', valor, motivo:v$('ap-mot')}), 'Pote ajustado. Calcule a quinzena de novo.'); };

/* ---------- Vendas e relacionamento (processos 06 e 08) ---------- */
function paginaVendas(){
  const [seg, cur] = segSA('saVdSeg', [['tarefas','Tarefas'], ['funil','Oportunidades'], ['canais','Canais e campanhas']], 'tarefas');
  return `<div class="row gap8">${seg}<button class="linkbtn small" data-act="saRecarregar">Atualizar</button></div>${cur === 'funil' ? blocoFunil() : cur === 'canais' ? blocoCanais() : blocoTarefas()}`;
}
function blocoTarefas(){
  const k = 'tarefas', ts = saDado(k, () => lerT(sb.from('tarefas').select('*, clientes(nome,telefone)').in('status', ['aberta','em_andamento']).order('prazo').limit(200)));
  const agora = new Date().toISOString();
  return saCard('Tarefas abertas', `${saErro(k)}${saLista(ts, 'Nenhuma tarefa aberta. Tudo em dia.', t => `<div class="feed-i"><div><b>${esc(t.titulo)}</b>
      <span>${esc(t.tipo)}${t.clientes ? ' · ' + esc(t.clientes.nome) + (t.clientes.telefone ? ' · ' + esc(t.clientes.telefone) : '') : ''} · ${esc(t.responsavel_id ? person(t.responsavel_id)?.name || '' : t.responsavel_funcao || '')}</span>
      ${t.detalhe ? `<span class="small">${esc(t.detalhe)}</span>` : ''}</div>
      <div class="r">${chip('prazo ' + dtT(t.prazo) + ' ' + hrT(t.prazo), t.prazo < agora ? 'bad' : '')}${t.status === 'aberta' ? `<button class="btn sm" data-act="saTarefaAssumir" data-id="${t.id}">Assumir</button>` : ''}
        <button class="btn sm primary" data-act="saTarefaOk" data-id="${t.id}">Concluir</button>${t.cliente_id ? `<button class="linkbtn small" data-act="saAbrirFicha" data-id="${t.cliente_id}">Ficha</button>` : ''}
        <button class="linkbtn small" data-act="saTarefaCancelar" data-id="${t.id}">Cancelar</button></div></div>`)}
    <form data-saform="tarefaLivre" class="row gap8"><input class="inp" id="tl-t" placeholder="Nova tarefa"><select class="inp" id="tl-f">${opts([['gerente','Gerente'], ['atendente','Atendente'], ['socio','Sócio']], 'gerente')}</select><button class="btn sm">Criar</button></form>`);
}
SA_FORMS.tarefaLivre = () => { const t = v$('tl-t'); if (!t) return; saRun(() => rpc('nova_tarefa', {dados:{titulo:t, responsavel_funcao:v$('tl-f')}}), 'Tarefa criada.'); };
function blocoFunil(){
  const kf = 'funis', fs = saDado(kf, () => lerT(sb.from('funis').select('*, funil_etapas(*)').eq('ativo', true).order('nome')));
  const fsel = S.ui.f.saFunil || fs?.[0]?.id, funil = (fs || []).find(f => f.id === fsel);
  const ko = 'oport|' + fsel, ops = fsel ? saDado(ko, () => lerT(sb.from('oportunidades').select('*, clientes(nome,telefone)').eq('funil_id', fsel).eq('status', 'aberta').order('etapa_desde'))) : [];
  const etapas = (funil?.funil_etapas || []).sort((a, b) => a.ordem - b.ordem);
  const col = e => `<div class="panel"><div class="panel-h"><h2>${esc(e.nome)}</h2><span class="small muted">${(ops || []).filter(o => o.etapa_id === e.id).length}</span></div>
    ${(ops || []).filter(o => o.etapa_id === e.id).map(o => `<div class="feed-i"><div><b>${esc(o.clientes?.nome || '')}</b><span>${esc(o.clientes?.telefone || '')}${o.interesse ? ' · ' + esc(o.interesse) : ''} · desde ${dtT(o.etapa_desde)}</span>
      <div class="row gap6"><select class="inp" data-opmover="${o.id}" aria-label="Mover">${opts(etapas.map(x => [x.id, x.nome]), e.id)}</select>
      <button class="linkbtn small" data-act="saOpPerder" data-id="${o.id}">Perdida</button><button class="linkbtn small" data-act="saAbrirFicha" data-id="${o.cliente_id}">Ficha</button></div></div></div>`).join('') || '<p class="small muted">—</p>'}</div>`;
  return `${saErro(kf)}<div class="row gap8">${(fs || []).map(f => `<button class="btn sm ${f.id === fsel ? 'primary' : ''}" data-act="saSel" data-k="saFunil" data-v="${f.id}">${esc(f.nome)}</button>`).join('')}</div>
    ${saErro(ko)}<div class="grid cols-eq">${etapas.map(col).join('')}</div><p class="small muted">A oportunidade vira convertida sozinha quando o cliente fecha a primeira comanda ou assina.</p>`;
}
function blocoCanais(){
  const m = mesSel('saCnMes'), ini = m + '-01', fim = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).toISOString().slice(0, 10);
  const k = 'canais|' + m, r = saDado(k, () => rpc('relatorio_canais', {ini, fim}));
  const kc = 'campanhas', camps = saDado(kc, () => lerT(sb.from('campanhas').select('*').order('nome')));
  const can = r && typeof r === 'object' ? saTabela(['Canal', 'Leads', 'Conversões', 'Assinantes'], (r.canais || []).map(c => `<tr><td>${esc(c.canal)}</td><td>${c.leads}</td><td>${c.conversoes}</td><td>${c.assinantes}</td></tr>`)) : saErro(k) || saVazio;
  const cmp = r && typeof r === 'object' ? saTabela(['Campanha', 'Canal', 'Gasto', 'Leads', 'Conversões', 'Custo por conversão'], (r.campanhas || []).map(c => `<tr><td>${esc(c.nome)}</td><td>${esc(c.canal || '')}</td><td>${brl(c.gasto)}</td><td>${c.leads}</td><td>${c.conversoes}</td><td>${c.conversoes ? brl(c.gasto / c.conversoes) : '—'}</td></tr>`)) : '';
  return `<div class="row gap8">${mesInput('saCnMes')}</div>${saCard('Origem dos clientes', can)}${saCard('Campanhas', `${cmp}
    <form data-saform="gasto" class="form-grid">${campo('Campanha', `<select class="inp" id="gs-c">${opts((camps || []).map(c => [c.id, c.nome]), '', 'Nova campanha')}</select>`)}${campo('Nome (se nova)', inp('gs-n'))}
      ${campo('Dia', inp('gs-d', 'date', TODAY_ISO))}${campo('Gasto', inp('gs-g', 'text', '', 'inputmode="decimal"'))}${campo('Cliques', inp('gs-k', 'number'))}<button class="btn sm">Registrar gasto</button></form>
    <p class="small muted">Os gastos diários do Meta e do Google entram sozinhos quando a automação estiver ligada. Aqui é o registro manual.</p>`)}`;
}
SA_FORMS.gasto = () => { const g = valorNum(v$('gs-g')); if (g == null) { toast('Informe o gasto.'); return; }
  saRun(() => rpc('registrar_gasto', {campanha:v$('gs-c') || null, data:v$('gs-d'), gasto:g, impressoes:null, cliques:+v$('gs-k') || null, resultados:null, nome:v$('gs-n') || null}), 'Gasto registrado.'); };
SA_PAGINAS.sa_vendas = () => pg('Vendas e relacionamento', 'Tarefas do dia, oportunidades no funil e resultado dos canais.', paginaVendas);

/* ---------- Conversas (processo 07) ---------- */
function paginaConversas(){
  const sel = S.ui.f.saConv;
  const filtro = S.ui.f.saCvSt || 'aguardando_humano', k = 'convs|' + filtro;
  const cs = saDado(k, () => lerT(sb.from('conversas').select('*, clientes(nome)').eq('estado', filtro).order('ultima_msg', {ascending:false}).limit(100)));
  const ESTC = {ia:['Com a IA', ''], aguardando_humano:['Esperando pessoa', 'bad'], humano:['Com a equipe', 'warn'], encerrada:['Encerrada', '']};
  const listaH = saLista(cs, 'Nenhuma conversa aqui.', c => `<div class="feed-i ${c.id === sel ? 'on' : ''}"><div><b>${esc(c.clientes?.nome || c.contato)}</b>
      <span>${esc(c.canal)} · ${dtT(c.ultima_msg)} ${hrT(c.ultima_msg)}${c.motivo_passagem ? ' · ' + esc(c.motivo_passagem) : ''}${c.responsavel_id ? ' · ' + esc(first(person(c.responsavel_id))) : ''}</span></div>
      <div class="r">${c.nao_lidas ? `<span class="count bad">${c.nao_lidas}</span>` : ''}<button class="btn sm" data-act="saSel" data-k="saConv" data-v="${c.id}">Abrir</button></div></div>`);
  return `<div class="row gap8">${segUi('saCvSt', Object.entries(ESTC).map(([k2, v]) => [k2, v[0]]), filtro)}<button class="linkbtn small" data-act="saRecarregar">Atualizar</button></div>
    <div class="grid cols-2">${sel ? blocoConversa(sel, ESTC) : saCard('Conversa', '<p class="small muted">Escolha uma conversa.</p>')}${saCard('Conversas', saErro(k) + listaH)}</div>
    <p class="small muted">A IA atende no WhatsApp e passa para a equipe quando precisa. A resposta daqui sai pelo WhatsApp quando a integração estiver ligada; fora da janela de 24 h, só modelos aprovados.</p>`;
}
function blocoConversa(id, ESTC){
  const k = 'conv|' + id, d = saDado(k, async () => { const [c, ms] = await Promise.all([lerT(sb.from('conversas').select('*, clientes(nome,telefone)').eq('id', id)),
    lerT(sb.from('mensagens').select('*').eq('conversa_id', id).order('em').limit(200))]); return {...(c[0] || {}), ms}; });
  if (!d) return saCard('Conversa', saErro(k) || saVazio);
  const msgs = (d.ms || []).map(m => `<div class="feed-i ${m.direcao === 'entrada' ? '' : 'saida'}"><div><b>${m.direcao === 'entrada' ? esc(d.clientes?.nome || d.contato) : m.autor === 'ia' ? 'IA' : esc(first(person(m.pessoa_id)) || 'Equipe')}</b>
      <span>${esc(m.texto || '[mídia]')}</span><span class="small muted">${dtT(m.em)} ${hrT(m.em)} · ${esc(m.status)}</span></div></div>`).join('');
  return saCard(esc(d.clientes?.nome || d.contato), `${stChipSA(ESTC, d.estado)}<div class="feed">${msgs || '<p class="small muted">Sem mensagens.</p>'}</div>
    ${d.estado !== 'encerrada' ? `<div class="row gap8">${d.estado !== 'humano' ? `<button class="btn sm primary" data-act="saCvAssumir" data-id="${id}">Assumir</button>` : ''}
      ${d.estado === 'humano' ? `<button class="btn sm" data-act="saCvIa" data-id="${id}">Devolver para a IA</button>` : ''}<button class="linkbtn small" data-act="saCvEncerrar" data-id="${id}">Encerrar</button>
      ${d.cliente_id ? `<button class="linkbtn small" data-act="saAbrirFicha" data-id="${d.cliente_id}">Ficha</button>` : ''}</div>
      ${d.estado === 'humano' ? `<form data-saform="responder" data-id="${id}" class="row gap8"><textarea class="inp" id="cv-txt" rows="2" placeholder="Escreva a resposta"></textarea><button class="btn sm primary">Enviar</button></form>` : ''}` : ''}`,
    `<button class="btn sm" data-act="saSel" data-k="saConv" data-v="">Fechar</button>`);
}
SA_FORMS.responder = form => { const t = v$('cv-txt'); if (!t) return; saRun(() => rpc('responder_conversa', {conversa:form.dataset.id, texto:t}), 'Mensagem na fila de envio.'); };
SA_PAGINAS.sa_conversas = () => pg('Conversas', 'WhatsApp e Instagram: o que a IA passou para a equipe.', paginaConversas);

/* ---------- Ajustes do SuperApp: parâmetros, automações, catálogo, grade e saúde técnica ---------- */
function paginaAjustes(){
  const [seg, cur] = segSA('saCfSeg', [['grade','Grade da semana'], ['catalogo','Serviços, planos e produtos'], ['parametros','Parâmetros'], ['fluxos','Automações'], ['tecnico','Saúde técnica']], 'grade');
  return `<div class="row gap8">${seg}</div>${cur === 'catalogo' ? blocoCatalogo() : cur === 'parametros' ? blocoParametros() : cur === 'fluxos' ? blocoFluxos() : cur === 'tecnico' ? blocoTecnico() : blocoGrade()}`;
}
const segundaDe = iso => { const x = new Date(iso + 'T12:00:00Z'), w = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - w); return x.toISOString().slice(0, 10); };
const somaDias = (iso, n) => { const x = new Date(iso + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
function blocoGrade(){
  const sem = S.ui.f.saGrSem || segundaDe(TODAY_ISO), k = 'grade|' + sem;
  const g = saDado(k, () => lerT(sb.from('grades').select('*, grade_periodos(*)').eq('semana', sem)));
  const dias = [0, 1, 2, 3, 4, 5, 6].map(i => somaDias(sem, i)), pessoas = team().filter(p => ['barbeiro'].includes(p.role) || p.atende_spa || p.faz_massagem);
  const per = (pid, d) => ((g || []).find(x => x.pessoa_id === pid)?.grade_periodos || []).filter(x => x.dia === d).sort((a, b) => a.inicio < b.inicio ? -1 : 1).map(x => `${x.inicio.slice(0, 5)}-${x.fim.slice(0, 5)}`).join(', ');
  const pub = (g || []).length && (g || []).every(x => x.publicada_em);
  const linhas = pessoas.map(p => `<tr><td>${esc(p.name)}</td>${dias.map(d => `<td><input class="inp" style="min-width:110px" data-grade="${p.id}|${d}" value="${per(p.id, d)}" placeholder="sem atendimento" ${souGerenciaSA() ? '' : 'disabled'}></td>`).join('')}</tr>`);
  return saCard(`Semana de ${dtISO(sem)} ${pub ? chip('Publicada', 'good') : chip('Rascunho', 'warn')}`, `${saErro(k)}
    ${g ? saTabela(['Pessoa', ...dias.map(d => `${DIA_NOME_CURTO(d)} ${dtISO(d)}`)], linhas) : saVazio}
    <p class="small muted">Escreva os períodos como 09:00-13:00, 14:00-20:00. Em branco é dia sem atendimento. A agenda só abre horários de semanas publicadas.</p>
    <div class="row gap8"><button class="btn sm" data-act="saGrMontar" data-v="${sem}">Montar a partir da semana anterior</button><button class="btn sm primary" data-act="saGrPublicar" data-v="${sem}">Publicar semana</button></div>`,
    `<div class="row gap6"><button class="btn sm" data-act="saGrSem" data-v="-7">‹</button><button class="btn sm" data-act="saGrSem" data-v="7">›</button></div>`);
}
const DIA_NOME_CURTO = iso => ['dom','seg','ter','qua','qui','sex','sáb'][new Date(iso + 'T12:00:00Z').getUTCDay()];
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset?.grade) { const [pid, d] = el.dataset.grade.split('|');
    const periodos = el.value.split(',').map(x => x.trim()).filter(Boolean).map(x => { const [inicio, fim] = x.split('-').map(y => y.trim()); return {inicio, fim}; });
    if (periodos.some(p => !/^\d{1,2}:\d{2}$/.test(p.inicio || '') || !/^\d{1,2}:\d{2}$/.test(p.fim || ''))) { toast('Use o formato 09:00-13:00, 14:00-20:00.'); return; }
    saRun(() => rpc('salvar_grade_dia', {pessoa:pid, d, periodos}), 'Grade atualizada.'); return; }
  if (el.dataset?.astroca && el.value) { saRun(() => rpc('trocar_plano', {assinatura:el.dataset.astroca, plano:el.value}), 'Troca de plano agendada para o próximo ciclo.'); return; }
  if (el.dataset?.opmover) { saRun(() => rpc('mover_oportunidade', {oportunidade:el.dataset.opmover, etapa:+el.value}), 'Oportunidade movida.'); return; }
  if (el.dataset?.param) { const [chave, tipo] = el.dataset.param.split('|'); let valor = el.type === 'checkbox' ? el.checked : el.value;
    if (['inteiro','numero'].includes(tipo)) { valor = valorNum(valor); if (valor == null) { toast('Valor inválido.'); return; } }
    saRun(() => rpc('config_salvar', {tabela:'parametros', dados:{chave, valor}}), 'Parâmetro atualizado.'); return; }
  if (el.dataset?.cat) { const [tabela, id, col] = el.dataset.cat.split('|'); let v = el.type === 'checkbox' ? el.checked : el.value;
    if (['preco','custo','estoque_minimo','duracao_min','fichas_pote','comissao_pct','desconto_extras_pct','desconto_fora_dias_pct'].includes(col)) { v = valorNum(v); if (v == null) { toast('Valor inválido.'); return; } }
    saRun(() => rpc('config_salvar', {tabela, dados:{id, [col]:v}}), 'Salvo. A mudança fica registrada no histórico de configuração.'); return; }
});
function blocoCatalogo(){
  const dono = souDonoSA(), dis_ = dono ? '' : 'disabled';
  const c = (tabela, id, col, v, tipo = 'text') => tipo === 'checkbox' ? `<input type="checkbox" data-cat="${tabela}|${id}|${col}" ${v ? 'checked' : ''} ${dis_}>`
    : `<input class="inp" style="max-width:110px" data-cat="${tabela}|${id}|${col}" value="${esc(String(v ?? ''))}" ${tipo === 'num' ? 'inputmode="decimal"' : ''} ${dis_}>`;
  const servs = saDado('cat|servicosTodos', () => lerT(sb.from('servicos').select('*').order('ordem'))) || [];
  const prods = catalogo('produtos'), planos = catalogo('planos');
  return `${dono ? '' : '<p class="callout small">Só o dono altera preços e catálogo. Você vê os valores.</p>'}
    ${saCard('Serviços', saTabela(['Serviço', 'Preço', 'Duração (min)', 'Fichas do pote', 'Ativo'], servs.map(s => `<tr><td>${esc(s.nome)}</td><td>${c('servicos', s.id, 'preco', nf2(s.preco), 'num')}</td>
      <td>${c('servicos', s.id, 'duracao_min', s.duracao_min, 'num')}</td><td>${c('servicos', s.id, 'fichas_pote', s.fichas_pote, 'num')}</td><td>${c('servicos', s.id, 'ativo', s.ativo, 'checkbox')}</td></tr>`)))}
    ${saCard('Planos', saTabela(['Plano', 'Preço', 'Desconto em extras (%)', 'Ativo'], planos.map(p => `<tr><td>${esc(p.nome)}</td><td>${c('planos', p.id, 'preco', nf2(p.preco), 'num')}</td>
      <td>${c('planos', p.id, 'desconto_extras_pct', p.desconto_extras_pct, 'num')}</td><td>${c('planos', p.id, 'ativo', p.ativo, 'checkbox')}</td></tr>`)))}
    ${saCard('Produtos e estoque', `${saTabela(['Produto', 'Preço', 'Custo', 'Estoque', 'Mínimo', 'Ativo', ''], prods.map(p => `<tr><td>${esc(p.nome)}</td><td>${c('produtos', p.id, 'preco', nf2(p.preco), 'num')}</td>
      <td>${c('produtos', p.id, 'custo', nf2(p.custo), 'num')}</td><td>${p.estoque <= (p.estoque_minimo || 0) ? chip(p.estoque, 'bad') : p.estoque}</td><td>${c('produtos', p.id, 'estoque_minimo', p.estoque_minimo, 'num')}</td>
      <td>${c('produtos', p.id, 'ativo', p.ativo, 'checkbox')}</td><td><button class="linkbtn small" data-act="saEstoque" data-id="${p.id}">Entrada/ajuste</button></td></tr>`))}
      ${dono ? `<form data-saform="novoProduto" class="form-grid">${campo('Novo produto', inp('np2-nome'))}${campo('Preço', inp('np2-preco', 'text', '', 'inputmode="decimal"'))}${campo('Categoria', inp('np2-cat'))}<button class="btn sm">Incluir</button></form>` : ''}`)}`;
}
SA_FORMS.novoProduto = () => { const preco = valorNum(v$('np2-preco')); if (!v$('np2-nome') || preco == null) { toast('Informe nome e preço.'); return; }
  saRun(() => rpc('config_salvar', {tabela:'produtos', dados:{nome:v$('np2-nome'), preco, categoria:v$('np2-cat') || null, ativo:true, estoque:0}}), 'Produto incluído.'); };
function blocoParametros(){
  const k = 'params', ps = saDado(k, () => lerT(sb.from('parametros').select('*').order('modulo').order('chave')));
  const dono = souDonoSA(), grupos = {};
  (ps || []).forEach(p => (grupos[p.modulo] ??= []).push(p));
  const campoP = p => { const v = p.valor; const id = `${p.chave}|${p.tipo}`;
    if (p.tipo === 'booleano') return `<input type="checkbox" data-param="${id}" ${v === true ? 'checked' : ''} ${dono ? '' : 'disabled'}>`;
    return `<input class="inp" style="max-width:140px" data-param="${id}" value="${esc(typeof v === 'object' ? JSON.stringify(v) : String(v ?? ''))}" ${dono ? '' : 'disabled'}>`; };
  return `${saErro(k)}${dono ? '' : '<p class="callout small">Só o dono altera os parâmetros.</p>'}${Object.entries(grupos).map(([m, l]) => saCard(esc(m[0].toUpperCase() + m.slice(1)),
    saTabela(['Parâmetro', 'Valor', 'Limites'], l.map(p => `<tr><td>${esc(p.descricao || p.chave)}<br><span class="small muted">${esc(p.chave)}</span></td><td>${campoP(p)}</td>
      <td class="small muted">${p.minimo != null || p.maximo != null ? `${p.minimo ?? ''} a ${p.maximo ?? ''}` : ''}</td></tr>`)))).join('') || saVazio}`;
}
function blocoFluxos(){
  const k = 'fluxos', fs = saDado(k, () => lerT(sb.from('fluxos').select('*').order('codigo')));
  const dono = souDonoSA();
  return saCard('Automações (mensagens e rotinas)', `${saErro(k)}<p class="small muted">Todas começam desligadas. Ligue uma por vez, depois de conferir o texto do modelo de mensagem.</p>
    ${saLista(fs, 'Nenhuma automação cadastrada.', f => `<div class="feed-i"><div><b>${esc(f.codigo)} · ${esc(f.nome)}</b><span>${esc(f.grupo || '')}${f.descricao ? ' · ' + esc(f.descricao) : ''}</span></div>
      <div class="r">${chip(f.ligado ? 'Ligada' : 'Desligada', f.ligado ? 'good' : '')}${dono ? `<button class="btn sm" data-act="saFluxo" data-id="${f.codigo}" data-v="${f.ligado ? '0' : '1'}">${f.ligado ? 'Desligar' : 'Ligar'}</button>` : ''}</div></div>`)}`);
}
function blocoTecnico(){
  const k = 'tecnico', t = saDado(k, () => rpc('painel_tecnico'));
  if (!t || typeof t !== 'object') return saErro(k) || (t === undefined ? saVazio : '<p class="small muted">Só o dono e o consultor veem a saúde técnica.</p>');
  return `${saKpis([['Eventos na fila do n8n', t.eventos_na_fila ?? 0, t.evento_mais_antigo ? 'mais antigo ' + dtT(t.evento_mais_antigo) + ' ' + hrT(t.evento_mais_antigo) : '', t.eventos_na_fila > 50 ? 'warn' : ''],
      ['n8n', t.n8n_configurado ? 'Configurado' : 'Não configurado', 'endereço e segredo em privado.config', t.n8n_configurado ? 'good' : 'warn'],
      ['Webhooks', t.webhooks_pendentes ?? 0, `${t.webhooks_com_erro || 0} com erro em 7 dias`, t.webhooks_com_erro ? 'bad' : ''], ['Erros no app hoje', t.erros_app_hoje ?? 0, '', t.erros_app_hoje ? 'warn' : '']])}
    ${saCard('Rotinas automáticas', saTabela(['Rotina', 'Última execução', 'Situação', 'Mensagem'], (t.rotinas || []).map(r => `<tr><td>${esc(r.rotina)}</td><td>${r.ultima ? dtT(r.ultima) + ' ' + hrT(r.ultima) : '—'}</td><td>${esc(r.status || '')}</td><td class="small">${esc(r.mensagem || '')}</td></tr>`)))}
    ${saCard('Envios em 7 dias', `<p>${Object.entries(t.envios || {}).map(([s, n]) => `${esc(s)}: <b>${n}</b>`).join(' · ') || 'Nenhum envio.'}</p>${(t.envios_retidos || []).map(r => `<p class="small muted">Retidos por ${esc(r.motivo || '')}: ${r.n}</p>`).join('')}`)}
    <div class="row gap8"><button class="btn sm" data-act="saRodar" data-v="atualizar_situacoes">Atualizar situação dos clientes</button></div>`;
}
SA_PAGINAS.sa_config = () => pg('Ajustes do SuperApp', 'Grade, catálogo, parâmetros, automações e saúde técnica.', paginaAjustes);

/* ---------- Ações ---------- */
Object.assign(A, {
  saAbrirFicha(d){ S.ui.f.saFicha = d.id; S.ui.f.saBalSeg = 'clientes'; S.ui.view = 'sa_clientes'; if (!socioView()) S.ui.tab = 'balcao'; uiSave(); render(); window.scrollTo(0, 0); },
  saAsPausar(d){ const ate = pedir('Pausar até (aaaa-mm-dd):', somaDias(TODAY_ISO, 30)); if (!ate) return; const m = pedir('Motivo:'); if (m == null) return;
    saRun(() => rpc('pausar_assinatura', {assinatura:d.id, ate, motivo:m || null}), 'Assinatura pausada.'); },
  saAsCancelar(d){ const m = pedir('Motivo do cancelamento (' + lista('motivo_cancelamento').join(', ') + '):', lista('motivo_cancelamento')[0] || ''); if (!m) return;
    saRun(() => rpc('cancelar_assinatura', {assinatura:d.id, motivo:m, obs:null}), 'Assinatura cancelada. Vale até o fim do ciclo pago.'); },
  saAsReativar(d){ saRun(() => rpc('reativar_assinatura', {assinatura:d.id}), 'Assinatura reativada.'); },
  saAsReajustar(d){ const v = valorNum(pedir('Novo valor mensal (R$):')); if (v == null) return; const m = pedir('Motivo:', 'Reajuste anual'); if (!m) return;
    saRun(() => rpc('reajustar_assinatura', {assinatura:d.id, valor:v, motivo:m}), 'Reajuste registrado para o próximo ciclo.'); },
  saCobrPagar(d){ const meio = pedir('Meio (' + lista('meio_pagamento').join(', ') + '):', 'Pix'); if (!meio) return;
    saRun(() => rpc('pagar_mensalidade_manual', {cobranca:d.id, meio, obs:null}), 'Mensalidade baixada.'); },
  saContaBaixar(d){ const v = valorNum(pedir('Valor pago (R$):', nf2(d.v))); if (v == null) return; const meio = pedir('Meio:', 'Pix'); if (!meio) return;
    saRun(() => rpc('baixar_conta', {conta:d.id, pago_em:TODAY_ISO, valor_pago:v, meio}), 'Conta baixada e lançada no financeiro.'); },
  saContaCancelar(d){ const m = pedir('Motivo:'); if (!m) return; saRun(() => rpc('cancelar_conta', {conta:d.id, motivo:m}), 'Conta cancelada.'); },
  saDivResolver(d){ const r = pedir('Como foi resolvida?'); if (!r) return; saRun(() => rpc('resolver_divergencia', {divergencia:+d.id, resolucao:r}), 'Divergência resolvida.'); },
  saQzCalcular(d){ saRun(() => rpc('calcular_quinzena', {p_periodo:d.v}).then(() => { S.ui.f.saQz = d.v; }), 'Quinzena calculada. Confira antes de publicar.'); },
  saQzPublicar(d){ if (!confirmar(null, 'pub-' + d.v, 'Publicar envia os valores para a equipe e para Notas fiscais. Toque de novo para confirmar.')) return;
    saRun(() => rpc('publicar_quinzena', {periodo:d.v}), 'Quinzena publicada.'); },
  saQzPagar(d){ saRun(() => rpc('marcar_quinzena_paga', {periodo:d.v}), 'Quinzena marcada como paga.'); },
  saComAjuste(d){ const v = valorNum((pedir('Ajuste (R$, use - para descontar):') || '').replace(/^−/, '-')); if (v == null) return; const m = pedir('Motivo:'); if (!m) return;
    saRun(() => rpc('ajustar_comissao', {periodo:d.v, pessoa:d.id, valor:v, motivo:m}), 'Ajuste registrado. Calcule de novo para atualizar o total.'); },
  saTarefaAssumir(d){ saRun(() => rpc('assumir_tarefa', {tarefa:d.id}), 'Tarefa com você.'); },
  saTarefaCancelar(d){ const m = pedir('Motivo:'); if (!m) return; saRun(() => rpc('cancelar_tarefa', {tarefa:d.id, motivo:m}), 'Tarefa cancelada.'); },
  saOpPerder(d){ const m = pedir('Motivo (' + lista('motivo_perda').join(', ') + '):', lista('motivo_perda')[0] || ''); if (!m) return;
    saRun(() => rpc('perder_oportunidade', {oportunidade:d.id, motivo:m}), 'Oportunidade marcada como perdida.'); },
  saCvAssumir(d){ saRun(() => rpc('assumir_conversa', {conversa:d.id}), 'Conversa com você.'); },
  saCvIa(d){ saRun(() => rpc('devolver_para_ia', {conversa:d.id}), 'Conversa devolvida para a IA.'); },
  saCvEncerrar(d){ saRun(async () => { await rpc('encerrar_conversa', {conversa:d.id}); S.ui.f.saConv = null; uiSave(); }, 'Conversa encerrada.'); },
  saGrSem(d){ S.ui.f.saGrSem = somaDias(S.ui.f.saGrSem || segundaDe(TODAY_ISO), +d.v); uiSave(); render(); },
  saGrMontar(d){ saRun(() => rpc('montar_semana', {semana:d.v}), 'Semana montada como rascunho.'); },
  saGrPublicar(d){ saRun(() => rpc('publicar_semana', {semana:d.v}), 'Semana publicada. A agenda já abre esses horários.'); },
  saEstoque(d){ const q = parseInt(pedir('Quantidade (positivo entra, negativo sai):') || '', 10); if (!q) return; const m = pedir('Motivo: compra, ajuste, perda ou contagem', q > 0 ? 'compra' : 'ajuste'); if (!m) return;
    saRun(() => rpc('movimentar_estoque', {produto:d.id, quantidade:q, motivo:m, obs:null}), 'Estoque atualizado.'); },
  saFluxo(d){ saRun(() => rpc('ligar_fluxo', {codigo:d.id, ligado:d.v === '1'}), d.v === '1' ? 'Automação ligada.' : 'Automação desligada.'); },
  saRodar(d){ saRun(() => rpc(d.v), 'Rotina executada.'); },
});
