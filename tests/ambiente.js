/* Hype POP · ambiente de teste sem internet
   Monta um Supabase falso com os dados de tests/fixture.json e um dia de checklists de exemplo.
   Usado pelos testes automáticos (tests/smoke.js) e pelas telas de conferência visual (tests/mock.js). */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const ARQUIVOS = ['config', 'core', 'consts', 'engine', 'vinculo', 'data', 'ui', 'socio', 'app', 'main', 'admin', 'ux', 'recursos', 'tv', 'dev', 'simulador', 'gestao', 'notas', 'cultura', 'parceiro', 'aceite', 'casos', 'toalhas', 'disponivel', 'dias'];
const HORA_FIXA = 15 * 60 + 40; // as telas de teste ficam paradas às 15:40

function hojeRecife(){ return new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); }

/* Dados de exemplo: um dia em andamento, com feitos, atrasados, abertos e agendados.
   O Supabase falso não aplica a RLS: tudo o que o banco esconderia (rotina antiga do parceiro, ocorrência
   de checklist, cultura, último acesso) está aqui de propósito, para provar o filtro do próprio app. */
function dados(){
  const db = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture.json'), 'utf8')), hoje = hojeRecife();
  const ts = (h, m) => new Date(Date.UTC(+hoje.slice(0, 4), +hoje.slice(5, 7) - 1, +hoje.slice(8, 10), h + 3, m)).toISOString();
  const jan = {}; db.rotina_janelas.forEach(j => { jan[j.rotina_id] ??= j.id; });
  db.execucoes = []; db.execucao_itens = [];
  const add = (id, rot, who, a, b, done = null, itens = 0, falha = false) => {
    db.execucoes.push({id, data:hoje, rotina_id:rot, janela_id:jan[rot] ?? null, pessoa_id:who, inicio:ts(...a), prazo:ts(...b), concluida_em:done ? ts(...done) : null,
      conferido_em:null, conferido_resultado:null, refazer_em:null, agendamento_id:null, sorteada:null, titular_id:null, acompanha:true});
    db.rotina_itens.filter(i => i.rotina_id === rot).slice(0, itens).forEach((i, k) => db.execucao_itens.push({execucao_id:id, item_id:i.id, ok:!(falha && k === 1),
      marcado_em:ts(a[0], a[1] + 2), foto_path:null, obs:falha && k === 1 ? 'Acabou o produto' : null, por:who, execucoes:{data:hoje}}));
  };
  add('e1', 'GAB', 'magda', [8, 30], [9, 0], [8, 56], 1);
  add('e2', 'AMB', 'magda', [14, 0], [14, 30], null, 1);
  add('e3', 'POR', 'magda', [15, 0], [16, 0], null, 1);
  add('e4', 'LIM', 'suellen', [20, 0], [20, 30]);
  add('e5', 'GFE', 'suellen', [19, 30], [19, 50]);
  add('e6', 'ABR', 'magda', [8, 30], [9, 0], [9, 6], 8);
  add('e7', 'RON', 'jessica', [12, 0], [12, 30], [12, 20], 10);
  add('e8', 'AMB', 'magda', [11, 0], [11, 30], [11, 20], 4, true);
  add('e9', 'FEC', 'jessica', [20, 0], [20, 30]);
  add('e10', 'RON', 'jessica', [16, 30], [17, 0]);
  // Recepção da Jessica atrasada: a Suellen é a substituta do horário e pode assumir
  add('e12', 'REC', 'jessica', [15, 0], [15, 20]);
  // Encontro de técnicas: quem conduz é o Robson
  add('e13', 'TEC', 'robson', [19, 30], [20, 30]);
  // Restos de antes do corte: execuções do parceiro, uma já marcada como fora do acompanhamento e uma cópia sem a coluna
  add('e-antiga', 'BFE', 'breno', [8, 0], [8, 20], null, 1); add('e-antiga2', 'BIN', 'breno', [8, 50], [9, 0], [9, 25], 4);
  db.execucoes.find(x => x.id === 'e-antiga').acompanha = false; delete db.execucoes.find(x => x.id === 'e-antiga2').acompanha;
  db.cobrancas = [{id:1, execucao_id:'e-antiga', por:'jessica', em:ts(9, 0), execucoes:{data:hoje}}];
  // Histórico de 4 semanas (função historico), também com linhas do parceiro
  db._rpc.historico = Array.from({length:12}, (_, k) => new Date(Date.parse(hoje + 'T12:00:00Z') - (k + 1) * 864e5).toISOString().slice(0, 10)).flatMap((data, k) =>
    [['magda', 'ABR'], ['jessica', 'RON'], ['suellen', 'LIM'], ['breno', 'BIN']].map(([pessoa_id, rotina_id]) =>
      ({data, pessoa_id, rotina_id, chave:rotina_id + '.0800', no_prazo:pessoa_id !== 'breno' && k % 4 > 0, atraso:pessoa_id === 'breno' || k % 4 === 0})));
  // Registros: de clientes (com direito de resposta), de checklist (antigo) e feitos por parceiro (o banco grava 12:00)
  const occ = (id, pessoa_id, origem, titulo, descricao, criado_por, em, extra = {}) => ({id, data:hoje, em, pessoa_id, origem, titulo, descricao, criado_por, status:'aberta', execucao_id:null, pop_id:null,
    responsavel_id:null, prazo:null, foto_path:null, historico_parceiro:false, ...extra});
  db.ocorrencias = [occ(1, 'breno', 'Cliente · reclamação', 'Reclamação de cliente', 'Esperou além do combinado', 'jessica', ts(11, 30)),
    occ(2, 'breno', 'Cliente · elogio', 'Elogio de cliente', 'Melhor corte que já fiz', 'suellen', ts(10, 10), {status:'resolvida'}),
    occ(3, 'breno', 'Checklist', 'Bancada limpa e organizada: não feito', 'Sem tempo', 'breno', ts(9, 5), {historico_parceiro:true, execucao_id:'e-antiga'}),
    occ(4, null, 'Equipe', 'Torneira do lavatório pingando', 'Segunda pia', 'breno', ts(12, 0)),
    occ(5, 'magda', 'Observação', 'Bandeja sem reposição', 'Faltou guardanapo', 'jessica', ts(13, 0))];
  db.reposicao.push({id:3, item:'Gola descartável', obs:null, pedido_por:'breno', em:ts(12, 0), resolvido_em:null});
  db.ausencias = [{id:1, pessoa_id:'breno', inicio:hoje, fim:hoje, motivo:'Ausência antiga', substituto:null}];
  db.fotos_estacao = [{id:'f1', pessoa_id:'breno', tipo:'bancada', data:new Date(Date.parse(hoje + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10), foto_path:'estacao/breno/exemplo.jpg'}];
  db.documentos_fiscais = [{id:1, pessoa_id:'breno', competencia:hoje.slice(0, 7) + '-01', tipo:'das', numero:null, valor:null, arquivo_path:'breno/das.pdf', status:'aceita', obs:null, enviado_em:ts(10, 0), revisado_por:null, revisado_em:null}];
  // Tipos e cultura (migração 024): reuniões, instrução por item, padrões e registros
  db.rotinas.forEach(r => { if (['GES', 'ALI', 'TEC', 'O1T', 'O1Q'].includes(r.id)) r.tipo = 'reuniao'; });
  db.rotina_itens.forEach(i => { if (i.id === 'RON.i2' || i.id === 'RON.i10') i.ativo = false; });
  const abr = db.rotina_itens.find(i => i.rotina_id === 'ABR'); if (abr) abr.instrucao = 'Ligar pelo controle da recepção, em 23 graus.';
  add('e11', 'O1T', 'jessica', [15, 0], [16, 30], null, 1);
  db.cultura_padroes = [{id:1, texto:'Cliente vem primeiro', detalhe:'Ninguém esperando sem atendimento.', pop_id:'POP-00', ordem:1, ativo:true},
    {id:2, texto:'Sorriso e gentileza', detalhe:'No balcão, na cadeira e no lavatório.', pop_id:'POP-00', ordem:2, ativo:true}];
  db.cultura_registros = [{id:1, data:hoje, em:ts(11, 0), pessoa_id:'breno', padrao_id:2, tipo:'destaque', nota:'Recebeu o cliente pelo nome', por:'jessica'},
    {id:2, data:hoje, em:ts(12, 10), pessoa_id:'magda', padrao_id:1, tipo:'desvio', nota:'Cliente esperou no balcão', por:'jessica'},
    {id:3, data:hoje, em:ts(13, 10), pessoa_id:'magda', padrao_id:2, tipo:'destaque', nota:'Acalmou o cliente que esperava', por:'jessica'}];
  return db;
}

/* Código do Supabase falso (vira texto para ir dentro da página de teste) */
const SUPABASE_FALSO = `function criarSupabaseFalso(DB, WHO){
  // CHAMADAS guarda o que o app pediu (rpc, gravações e envios); FALHA permite ao teste recusar uma chamada
  const T = {DB, CHAMADAS:[], FALHA:null};
  const q = t => { const o = {_s:false}; ['select','eq','gte','lte','order','limit','is','in','or','neq'].forEach(k => o[k] = () => o); o.range = () => o;
    o.maybeSingle = () => { o._s = true; return o; }; o.single = o.maybeSingle;
    ['update','insert','upsert','delete'].forEach(k => o[k] = v => { T.CHAMADAS.push([k + ':' + t, v]); return o; });
    o.then = (r, j) => Promise.resolve({data:o._s ? (eSpa(t) ? null : DB[t]) : visivel(t), error:null}).then(r, j); return o; };
  // O Supabase falso não tem RLS; para o SPA ele imita o que o banco fecha (031), que o app precisa aguentar vazio
  const FECHADAS = ['rotinas', 'rotina_janelas', 'rotina_itens', 'rotina_agendamentos', 'rodizio_escala', 'execucoes', 'execucao_itens', 'cobrancas', 'lembretes', 'regras_fechadas',
    'reposicao', 'ausencias', 'cultura_padroes', 'pop_versoes', 'pop_leituras'];
  const spa = () => (DB.pessoas.find(p => p.id === WHO) || {}).papel === 'spa';
  const eSpa = t => spa() && FECHADAS.includes(t);
  const visivel = t => { const l = DB[t] || []; if (!spa()) return l; if (FECHADAS.includes(t)) return [];
    if (t === 'pops') return l.filter(p => p.cargos.includes('spa')); if (t === 'ocorrencias') return l.filter(o => o.pessoa_id === WHO);
    if (t === 'pessoas') return l.filter(p => p.id === WHO || ['socio', 'gerente'].includes(p.papel)); return l; };
  const rpc = (f, a) => { T.CHAMADAS.push([f, a]); const error = T.FALHA && T.FALHA(f, a); if (error) return Promise.resolve({data:null, error});
    return Promise.resolve({data:(DB._rpc && DB._rpc[f]) || (f === 'historico' || f === 'relatorio' ? [] : 0), error:null}); };
  return {T, createClient:() => ({from:q, rpc,
    storage:{from:() => ({createSignedUrls:async () => ({data:[]}), upload:async (caminho, arquivo) => { T.CHAMADAS.push(['upload', caminho, arquivo]); return {data:{}, error:null}; }, remove:async () => ({data:[], error:null})})},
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
