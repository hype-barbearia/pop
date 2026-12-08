/* Hype POP · ambiente de teste sem internet
   Monta um Supabase falso com os dados de tests/fixture.json e um dia de checklists de exemplo.
   Usado pelos testes automáticos (tests/smoke.js) e pelas telas de conferência visual (tests/mock.js). */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const ARQUIVOS = ['config', 'core', 'consts', 'engine', 'data', 'ui', 'socio', 'app', 'main', 'admin', 'ux', 'recursos', 'tv', 'dev', 'simulador', 'gestao', 'notas', 'cultura', 'dias', 'sa', 'sa-balcao', 'sa-gestao'];
const HORA_FIXA = 15 * 60 + 40; // as telas de teste ficam paradas às 15:40

function hojeRecife(){ return new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); }

/* Dados de exemplo: um dia em andamento, com feitos, atrasados, abertos e agendados */
function dados(){
  const db = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture.json'), 'utf8')), hoje = hojeRecife();
  const ts = (h, m) => new Date(Date.UTC(+hoje.slice(0, 4), +hoje.slice(5, 7) - 1, +hoje.slice(8, 10), h + 3, m)).toISOString();
  const jan = {}; db.rotina_janelas.forEach(j => { jan[j.rotina_id] ??= j.id; });
  db.execucoes = []; db.execucao_itens = [];
  const add = (id, rot, who, a, b, done = null, itens = 0, falha = false) => {
    db.execucoes.push({id, data:hoje, rotina_id:rot, janela_id:jan[rot] ?? null, pessoa_id:who, inicio:ts(...a), prazo:ts(...b), concluida_em:done ? ts(...done) : null,
      conferido_em:null, conferido_resultado:null, refazer_em:null, agendamento_id:null, sorteada:null});
    db.rotina_itens.filter(i => i.rotina_id === rot).slice(0, itens).forEach((i, k) => db.execucao_itens.push({execucao_id:id, item_id:i.id, ok:!(falha && k === 1),
      marcado_em:ts(a[0], a[1] + 2), foto_path:null, obs:falha && k === 1 ? 'Acabou o produto' : null, por:who, execucoes:{data:hoje}}));
  };
  add('e1', 'BIN', 'breno', [8, 50], [9, 0], [8, 56], 4);
  add('e2', 'AMB', 'breno', [14, 0], [14, 30], null, 1);
  add('e3', 'ABR', 'breno', [15, 30], [16, 10], null, 3);
  add('e4', 'INF', 'breno', [19, 40], [20, 10]);
  add('e5', 'BFE', 'breno', [20, 0], [20, 20]);
  add('e6', 'ABR', 'magda', [8, 30], [9, 0], [9, 6], 8);
  add('e7', 'RON', 'jessica', [12, 0], [12, 30], [12, 20], 10);
  add('e8', 'AMB', 'magda', [11, 0], [11, 30], [11, 20], 4, true);
  add('e9', 'FEC', 'suellen', [20, 0], [20, 30]);
  add('e10', 'RON', 'jessica', [16, 30], [17, 0]);
  // Tipos e cultura (migração 024): reuniões, instrução por item, padrões e registros
  db.rotinas.forEach(r => { if (['GES', 'ALI', 'TEC', 'O1T', 'O1Q'].includes(r.id)) r.tipo = 'reuniao'; });
  db.rotina_itens.forEach(i => { if (i.id === 'RON.i2' || i.id === 'RON.i10') i.ativo = false; });
  const abr = db.rotina_itens.find(i => i.rotina_id === 'ABR'); if (abr) abr.instrucao = 'Ligar pelo controle da recepção, em 23 graus.';
  add('e11', 'O1T', 'jessica', [15, 0], [16, 30], null, 1);
  db.cultura_padroes = [{id:1, texto:'Cliente vem primeiro', detalhe:'Ninguém esperando sem atendimento.', pop_id:'POP-00', ordem:1, ativo:true},
    {id:2, texto:'Sorriso e gentileza', detalhe:'No balcão, na cadeira e no lavatório.', pop_id:'POP-00', ordem:2, ativo:true}];
  db.cultura_registros = [{id:1, data:hoje, em:ts(11, 0), pessoa_id:'breno', padrao_id:2, tipo:'destaque', nota:'Recebeu o cliente pelo nome', por:'jessica'},
    {id:2, data:hoje, em:ts(12, 10), pessoa_id:'magda', padrao_id:1, tipo:'desvio', nota:'Cliente esperou no balcão', por:'jessica'}];
  superapp(db, hoje, ts);
  return db;
}

/* SuperApp (migrações 026 a 033): um dia de balcão, caixa, assinaturas, comissões e conversas */
function superapp(db, hoje, ts){
  const cli = {id:'c1', nome:'Cliente Teste', telefone:'5581999990000', situacao:'assinante', visitas:3};
  db.servicos = [{id:'s1', nome:'Cabelo', preco:60, duracao_min:30, fichas_pote:1, ordem:1, ativo:true}, {id:'s2', nome:'Barba', preco:55, duracao_min:30, fichas_pote:1, ordem:2, ativo:true}];
  db.planos = [{id:'p1', nome:'Essential', preco:149.9, desconto_extras_pct:10, ordem:1, ativo:true}];
  db.produtos = [{id:'pr1', nome:'Pomada', preco:50, custo:20, estoque:2, estoque_minimo:3, ativo:true}];
  db.listas = [['meio_pagamento','Pix'], ['meio_pagamento','Dinheiro'], ['canal_origem','Balcão'], ['categoria_despesa','Aluguel'], ['motivo_perda','Achou caro']].map(([tipo, valor], k) => ({id:k + 1, tipo, valor, ordem:k, ativo:true}));
  db.clientes = [cli];
  db.agendamentos = [{id:'a1', cliente_id:'c1', barbeiro_id:'breno', inicio:ts(16, 0), fim:ts(16, 30), status:'confirmado', tipo:'normal', clientes:cli, agendamento_servicos:[{servico_id:'s1'}]}];
  db.caixas_dia = [{data:hoje, status:'aberto', troco_inicial:100}];
  db.comandas = [{id:'k1', numero:1, caixa_data:hoje, cliente_id:'c1', status:'aberta', total:49.5, pago:0, pedido_barbeiro:'Quer a pomada', clientes:cli}];
  db.comanda_itens = [{id:1, comanda_id:'k1', tipo:'servico', servico_id:'s1', quantidade:1, barbeiro_id:'breno', preco_tabela:60, desconto:60, valor_cobrado:0, coberto_plano:true, regra_preco:'Coberto pelo plano Essential'},
    {id:2, comanda_id:'k1', tipo:'servico', servico_id:'s2', quantidade:1, barbeiro_id:'breno', preco_tabela:55, desconto:5.5, valor_cobrado:49.5, regra_preco:'10% do assinante'}];
  db.pagamentos = [];
  db.assinaturas = [{id:'as1', cliente_id:'c1', plano_id:'p1', status:'ativa', valor:149.9, dia_cobranca:5, proxima_cobranca:hoje, clientes:cli, planos:{nome:'Essential'}}];
  db.cobrancas_assinatura = [{id:'cb1', assinatura_id:'as1', referencia:hoje, valor:149.9, vencimento:hoje, status:'falhou', tentativas:1, assinaturas:{clientes:cli, planos:{nome:'Essential'}}}];
  db.contas = [{id:'ct1', tipo:'pagar', descricao:'Aluguel', categoria:'Aluguel', valor:3000, vencimento:hoje, status:'aberta'}];
  db.lancamentos = [{id:1, data:hoje, tipo:'entrada', valor:149.9, categoria:'Assinaturas', descricao:'Mensalidade', meio:'Cartão de crédito'}];
  db.divergencias = [];
  db.quinzenas = [{periodo:hoje.slice(0, 8) + '01', status:'calculada', base_pote:149.9, valor_pote:52.47, fichas_total:2}];
  db.comissoes = [{periodo:hoje.slice(0, 8) + '01', pessoa_id:'breno', fichas:2, pote:52.47, extra_pote:0, servicos:17.33, produtos:7.5, headspa:0, massagem:0, ajustes:0, total:77.3, atendimentos:1}];
  db.tarefas = [{id:'t1', tipo:'nota_baixa', cliente_id:'c1', titulo:'Ligar para o cliente (nota 5)', responsavel_funcao:'gerente', prazo:ts(18, 0), status:'aberta', clientes:cli}];
  db.funis = [{id:'f1', nome:'Assinatura', ativo:true, funil_etapas:[{id:1, nome:'Novo', ordem:1}, {id:2, nome:'Em conversa', ordem:2}]}];
  db.oportunidades = [{id:'o1', cliente_id:'c1', funil_id:'f1', etapa_id:1, status:'aberta', etapa_desde:ts(10, 0), clientes:cli}];
  db.campanhas = [];
  db.conversas = [{id:'cv1', cliente_id:'c1', canal:'whatsapp', contato:'5581999990000', estado:'aguardando_humano', motivo_passagem:'Reclamação', ultima_msg:ts(15, 0), nao_lidas:1, clientes:cli}];
  db.mensagens = [{id:1, conversa_id:'cv1', direcao:'entrada', autor:'cliente', texto:'Quero falar com alguém', status:'recebida', em:ts(15, 0)}];
  db.parametros = [{chave:'pote_pct', valor:35, tipo:'numero', modulo:'comissao', descricao:'Percentual do pote', minimo:0, maximo:100}];
  db.fluxos = [{codigo:'C4', nome:'Confirmação do horário', grupo:'Agenda', ligado:false}];
  db.grades = [{id:1, pessoa_id:'breno', semana:hoje, grade_periodos:[{dia:hoje, inicio:'09:00:00', fim:'18:00:00'}]}];
  db._rpc = Object.assign(db._rpc || {}, {
    minha_agenda:[{id:'a1', inicio:ts(16, 0), fim:ts(16, 30), status:'em_atendimento', cliente:'Cliente', servicos:['Cabelo'], visitas:3, preferencias:{'Corte':'Degradê baixo'}}],
    minha_cota:{periodo:hoje.slice(0, 8) + '01', fim:hoje, atendimentos:1, servicos:17.33, produtos:7.5, headspa:0, massagem:0, fichas_mes:2, fichas_casa:2, parte_pote_pct:100, historico:[]},
    minha_evolucao:{este_mes:{atendimentos:1, fichas:2, produtos:1}, mes_passado_ate_hoje:{atendimentos:0, fichas:0, produtos:0}, metas:[], posicao:null, destaques:[]},
    previa_caixa:{data:hoje, esperado:{}, troco:100, abertas:1, comandas:0, total:0},
    ficha_cliente:{cliente:cli, assinatura:{id:'as1', status:'ativa', valor:149.9, proxima_cobranca:hoje, plano:'Essential'}, consentimentos:{marketing:true}, proximos:[], comandas:[], tarefas:[], notas:[], beneficios:[], linha_do_tempo:[{tipo:'conversao', em:ts(10, 0), dados:{}}]},
    painel_dono:{mes:hoje, assinantes_ativos:1, mrr:149.9, churn_pct:0, nps:80, notas:1, uso_planos:[{plano:'Essential', assinantes:1, receita:149.9, usos:1}]},
    ranking_mes:[{id:'breno', nome:'Breno', atendimentos:1, faturamento:49.5, produtos:1, fichas:2}],
    relatorio_canais:{canais:[{canal:'Balcão', leads:1, conversoes:1, assinantes:1}], campanhas:[]},
    painel_tecnico:{eventos_na_fila:3, n8n_configurado:false, envios:{}, envios_retidos:[], rotinas:[{rotina:'hype_sa_diaria', status:'succeeded'}], fluxos:[]},
  });
}

/* Código do Supabase falso (vira texto para ir dentro da página de teste) */
const SUPABASE_FALSO = `function criarSupabaseFalso(DB, WHO){
  const q = t => { const o = {_s:false}; ['select','eq','gte','lte','order','limit','is','in','or','range','neq','ilike'].forEach(k => o[k] = () => o);
    o.maybeSingle = () => { o._s = true; return o; }; o.single = o.maybeSingle; o.update = () => o; o.insert = () => o; o.upsert = () => o; o.delete = () => o;
    o.then = (r, j) => Promise.resolve({data:o._s ? DB[t] : (DB[t] || []), error:null}).then(r, j); return o; };
  const rpc = f => Promise.resolve({data:(DB._rpc && DB._rpc[f]) || (f === 'historico' || f === 'relatorio' ? [] : 0), error:null});
  return {createClient:() => ({from:q, rpc,
    storage:{from:() => ({createSignedUrls:async () => ({data:[]}), upload:async () => ({data:{}, error:null}), remove:async () => ({data:[], error:null})})},
    auth:{getSession:async () => ({data:{session:{user:{email:'t.' + WHO + '@exemplo.invalid'}}}}), onAuthStateChange(){}, signOut(){}, signInWithOtp:async () => ({}), verifyOtp:async () => ({})},
    channel:() => ({on(){ return this; }, subscribe(){}})})};
}`;

/* Código do app com a hora fixa */
function codigoApp(){
  return ARQUIVOS.map(f => {
    let s = fs.readFileSync(path.join(RAIZ, 'js', f + '.js'), 'utf8');
    if (f === 'core') {
      const antes = 'const nowMin = () => { const d = recife(); return d.getUTCHours() * 60 + d.getUTCMinutes(); };';
      if (!s.includes(antes)) throw new Error('core.js: nowMin mudou; atualize tests/ambiente.js');
      s = s.replace(antes, `const nowMin = () => ${HORA_FIXA};`);
    }
    return `/* ${f}.js */\n${s}`;
  }).join('\n');
}

module.exports = {RAIZ, ARQUIVOS, dados, SUPABASE_FALSO, codigoApp, hojeRecife};
