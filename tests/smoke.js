/* Hype POP · teste automático de todas as telas, para cada tipo de acesso
   Uso: node tests/smoke.js   (sai com erro se alguma tela quebrar)
   Roda sozinho no GitHub antes de publicar. */
const vm = require('vm');
const {dados, SUPABASE_FALSO, codigoApp} = require('./ambiente');

const PERFIS = ['victor', 'robson', 'jessica', 'breno', 'magda', 'suellen', 'sistemas', 'spa1'];
/* Controle de rotina que nunca pode aparecer para o parceiro. Não afrouxar para um teste passar. */
const PROIBIDO = /atrasad|com atraso|no prazo|cobr(ou|ança)|refazer|aguardando conferência|sequência|dias perfeitos|meta da casa|desvio|entrou \d/i;
/* Retira da página um trecho em que o parceiro pode aparecer (notas fiscais, registro de cliente) antes de procurar o nome dele */
const sem = (html, ...trechos) => trechos.reduce((h, re) => h.replace(re, ''), html);
const NOTAS = /<section[^>]*id="notas">[\s\S]*?<\/section>/, REG_CLIENTE = /<details[^>]*id="det-cli">[\s\S]*?<\/details>/, PEDIDO = /Gola descartável<\/b><span class="small muted block">Breno · \d\d\/\d\d<\/span>/, OCC_CLIENTE = /<article class="occ [^"]*">(?:(?!<\/article>)[\s\S])*?Cliente · (?:elogio|reclamação)[\s\S]*?<\/article>/g;
let falhas = 0;
const ok = (cond, msg) => { if (!cond) { falhas++; console.log('  ✗ ' + msg); } };

async function testar(who){
  // Navegador falso: o suficiente para o app montar as telas em texto
  const els = {};
  const el = () => ({innerHTML:'', value:'', className:'', hidden:true, dataset:{}, style:{}, files:null, addEventListener(){}, classList:{toggle(){}, add(){}, remove(){}, contains:() => false},
    getContext:() => ({drawImage(){}}), toBlob:f => f({limpa:true}),
    focus(){}, click(){}, remove(){}, querySelector:() => null, querySelectorAll:() => [], appendChild(){}, offsetWidth:0});
  const ls = {'hype-pop-cache':JSON.stringify({dia:'2026-12-26', rows:[]})};
  const ouvintes = {};
  const ctx = {
    console, setTimeout:(f) => 0, clearTimeout(){}, setInterval:() => 0, clearInterval(){}, Promise, Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Intl, URL, Blob:function(){}, crypto:require('crypto').webcrypto,
    navigator:{onLine:true, userAgent:'node', vibrate(){}}, fetch:async () => ({headers:{get:() => 'teste'}}), caches:{keys:async () => []}, matchMedia:() => ({matches:false}),
    localStorage:{getItem:k => ls[k] ?? null, setItem:(k, v) => { ls[k] = String(v); }, removeItem:k => { delete ls[k]; }},
    location:{origin:'https://exemplo.invalid', pathname:'/', href:'https://exemplo.invalid/'},
    document:{querySelectorAll:() => [], getElementById:() => null, querySelector:s => (s.startsWith('.') || s.startsWith('details') || s.startsWith('input[')) ? null : (els[s] ??= el()),
      addEventListener(t, f){ (ouvintes[t] ??= []).push(f); }, createElement:el, activeElement:null, body:{appendChild(){}, prepend(){}, classList:{toggle(){}, add(){}, remove(){}}}},
    window:{scrollTo(){}, addEventListener(){}},
  };
  ctx.sessionStorage = ctx.localStorage; ctx.globalThis = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(SUPABASE_FALSO + `\nvar supabase = criarSupabaseFalso(${JSON.stringify(dados())}, ${JSON.stringify(who)});`, ctx);
  vm.runInContext(codigoApp(), ctx, {filename:'app.js'});
  const html = () => ctx.document.querySelector('#app').innerHTML;
  const r = code => vm.runInContext(code, ctx);
  const T = r('supabase.T'), espera = async () => { for (let k = 0; k < 40; k++) await null; };
  const enviarForm = async (form, dataset = {}) => { (ouvintes.submit || []).forEach(f => f({target:{dataset:{form, ...dataset}, querySelector:() => null}, preventDefault(){}})); await espera(); };
  const chamou = nome => T.CHAMADAS.filter(c => c[0] === nome);

  prepararAceite();
  await r('iniciar_()'); await espera();
  ok(ls['hype-pop-cache'] === undefined, `${who}: a cópia local antiga continuou no aparelho`);
  ok(r(`S.inst.every(i => i.who !== 'breno')`), `${who}: uma execução antiga do parceiro entrou nos dados do app`);
  const telas = [];
  const ver = (nome, fn, espera) => {
    try { r(fn); r('render()'); const h = html(); telas.push(`${nome}:${h.length}`); ok(h.length > 200, `${who}/${nome}: tela vazia`);
      if (espera) ok(h.includes(espera), `${who}/${nome}: faltou "${espera}"`); }
    catch (e) { falhas++; console.log(`  ✗ ${who}/${nome}: ${e.message}`); }
  };
  if (r('S.ui.dev')) {
    // Acesso DEV: painel, diagnóstico, hora simulada e "ver como" cada pessoa, sem gravar nada
    ver('dev-painel', ``, 'Painel de desenvolvimento');
    await r('A.devDiag()'); ver('dev-diagnostico', ``, 'Tarefas automáticas');
    ver('dev-hora', `A.devHora({v:'08:30'})`, 'simulando 08:30');
    for (const [id, mode, espera] of [['victor', null, 'Para definir'], ['robson', 'app', 'Robson'], ['robson', 'socio', 'Painel'], ['jessica', null, 'Jessica'], ['breno', null, 'Breno'], ['magda', null, 'Magda']])
      ver(`dev-ver-${id}${mode ? '-' + mode : ''}`, `A.devHoraReal(); A.devVer({id:'${id}', mode:${JSON.stringify(mode)}})`, espera);
    let gravou = false; ctx.__gravou = () => { gravou = true; };
    await r(`run(async () => { __gravou(); })`); ok(!gravou, 'sistemas: o DEV conseguiu gravar vendo como outra pessoa');
    // Vendo como o parceiro: a mesma lista de controles vedados vale para o DEV
    r(`A.devVer({id:'breno'})`);
    for (const t of ['hoje', 'pops', 'hist']) { r(`S.ui.tab='${t}'; render()`); ok(!PROIBIDO.test(html()), `sistemas/ver como breno/${t}: apareceu controle vedado`); }
    r(`A.devVer({id:''})`); await r('A.devDiag()');
    const cartaoBreno = html().split('<div class="dv-p">').find(x => x.includes('Breno Teste')) || '';
    ok(cartaoBreno && !/feitos|sem checklists|folga|entrou|avisos/.test(cartaoBreno), 'sistemas: o painel DEV mostra rotina ou acesso do parceiro');
    ok(!/<td>Breno<\/td>/.test(html()), 'sistemas: o diagnóstico mostra acesso ou aviso do parceiro');
    ver('dev-treino', `A.devVer({id:'magda'}); A.treino(); A.check({id:'TREINO', it:'T1'})`, 'Feito às');
    ver('dev-volta', `A.devVer({id:''})`, 'Ver o app como');
    ver('dev-recursos', ``, 'Recursos');
    ver('dev-registro', ``, 'Registro de acessos');
    // Simulador: um barbeiro marca de verdade, a gerente confere de verdade, nada sai do aparelho
    await r(`A.simIniciar({v:'15:40'})`);
    ok(r('!!SIM && S.inst.length > 0 && S.inst.every(i => String(i.id).startsWith("sim-"))'), 'sistemas: o simulador não montou o dia fictício');
    ok(r(`SIM.db.execucoes.every(x => { const p = SIM.db.pessoas.find(p => p.id === x.pessoa_id), t = SIM.db.rotinas.find(t => t.id === x.rotina_id); return p.vinculo === 'clt' || (p.vinculo === 'socio' && t.tipo === 'reuniao'); })`), 'sistemas: o simulador criou execução para quem não é CLT');
    r(`A.devVer({id:'breno'})`); ok(!PROIBIDO.test(html()), 'sistemas: no simulador, apareceu controle vedado para o parceiro');
    ok(await r(`sb.rpc('concluir', {e:S.inst[0].id}).then(x => x.error?.code)`) === 'HP001', 'sistemas: no simulador, o parceiro conseguiu acionar um checklist');
    ver('sim-painel', `A.devVer({id:''})`, 'Sair do simulador');
    const alvo = r(`(() => { const i = S.inst.find(x => !isDone(x) && NOW() >= x.start - 30 && tpl(x.tpl).items.some(it => !it.photo && !x.checks[it.id]));
      if (!i) return null; A.devVer({id:i.who}); return [i.id, tpl(i.tpl).items.find(it => !it.photo && !i.checks[it.id]).id]; })()`);
    ok(alvo, 'sistemas: nenhum checklist aberto no simulador');
    if (alvo) { await r(`run(() => rpc('marcar_item', {e:'${alvo[0]}', item:'${alvo[1]}', feito:true}))`);
      ok(r(`!!inst('${alvo[0]}').checks['${alvo[1]}']`), 'sistemas: no simulador, marcar um item não funcionou'); }
    const conf = r(`(() => { A.devVer({id:'jessica'}); return S.inst.find(i => needsVer(i))?.id || null; })()`);
    if (conf) { await r(`run(() => rpc('conferir', {e:'${conf}', resultado:'ok', nota:null}))`); ok(r(`!!inst('${conf}').ver`), 'sistemas: no simulador, conferir não funcionou'); }
    ver('sim-gerente', `A.devVer({id:'jessica'})`, 'Jessica');
    await r(`A.simSair()`); ok(r('SIM === null && S.inst.every(i => !String(i.id).startsWith("sim-"))'), 'sistemas: sair do simulador não voltou aos dados reais');
    // Recurso desligado some da tela
    ver('recurso-desligado', `S.recursos.find(x => x.chave === 'treino').estado = 'desligado'; A.devVer({id:'magda'}); localStorage.removeItem('hype-treino-magda')`);
    ok(!r(`document.querySelector('#app').innerHTML.includes('checklist de treino')`), 'sistemas: recurso desligado continuou aparecendo');
    r(`S.recursos.find(x => x.chave === 'treino').estado = 'dev'`); r(`render()`);
    ok(r(`document.querySelector('#app').innerHTML.includes('checklist de treino')`), 'sistemas: recurso "só DEV" não apareceu para o DEV');
    ok(!r(`team().some(p => p.role === 'dev')`), 'sistemas: o DEV apareceu na lista da equipe');
  } else if (who === 'spa1') {
    await profissionalSpa();
  } else if (r('socioView()')) {
    for (const v of ['painel', 'definir', 'hoje', 'ocorrencias', 'relatorios', 'equipe', 'notas', 'gerente', 'pops', 'rotina', 'info'])
      ver(v, `S.ui.view='${v}'; S.ui.open=null; S.ui.pop=null; S.ui.rotEdit=null;`);
    ver('definir-conteudo', `S.ui.view='definir'`, 'POPs para revisar');
    ver('relatorios-pauta', `S.ui.view='relatorios'`, 'Pauta do alinhamento');
    ver('ocorrencias-reposicao', `S.ui.view='ocorrencias'`, 'Álcool 70%');
    ver('rotina-editor', `S.ui.view='rotina'; S.ui.rotEdit='AMB'`, 'foto de referência');
    ver('pop-editor', `S.ui.rotEdit=null; S.ui.view='pops'; S.ui.pop='POP-07'; S.ui.popEdit='POP-07'`);
    // Dias anteriores: carrega um dia passado e mostra como dia encerrado, com o checklist aberto em janela
    await r(`carregarDia(pulaDomingo(isoMais(TODAY_ISO, -1), -1))`);
    ver('dia-passado', `S.ui.pop=null; S.ui.popEdit=null; S.ui.rotEdit=null; S.ui.view='hoje'; S.ui.diaVer=pulaDomingo(isoMais(TODAY_ISO, -1), -1)`, 'Dia encerrado');
    ok(r(`document.querySelector('#app').innerHTML.includes('Não feitos')`), `${who}/dia-passado: faltou o resumo do dia`);
    ver('dia-passado-checklist', `S.ui.open = DIAS[S.ui.diaVer].inst.find(i => Object.keys(i.checks).length).id`);
    ok(r(`document.querySelector('#modal').innerHTML.includes('Feito às')`), `${who}/dia-passado: o checklist do dia passado não abriu com os itens`);
    ok(r(`S.inst.every(i => !i.passado)`), `${who}/dia-passado: o dia passado ficou no lugar de hoje`);
    ver('dia-volta-hoje', `S.ui.open=null; A.diaIr({v:''})`, 'Em andamento');
    ver('rotina-tipos', `S.ui.pop=null; S.ui.popEdit=null; S.ui.view='rotina'; S.ui.rotEdit=null`, 'Tipos de atividade');
    ver('info-padroes', `S.ui.view='info'`, 'Padrões de comportamento');
    ver('equipe-cultura', `S.ui.view='equipe'; S.ui.selP='magda'`, 'Acalmou o cliente que esperava');
    // Gestão restrita à equipe CLT: o parceiro não vira linha nem número
    const pagina = v => { r(`S.ui.view='${v}'; S.ui.selP=null; S.ui.open=null; S.ui.diaVer=null; S.ui.rotEdit=null; render()`); return html(); };
    r(`REL[TODAY_ISO.slice(0, 7)] = supabase.T.DB._rpc.relatorio`);
    for (const v of ['painel', 'hoje', 'relatorios', 'definir']) ok(!pagina(v).includes('Breno'), `${who}/${v}: o parceiro apareceu numa tela de acompanhamento`);
    ok(pagina('relatorios').includes('Magda') && !html().includes('Durval') && !html().includes('Chegada e grades'), `${who}/relatorios: o relatório mudou para a equipe CLT ou mostrou rotina de parceiro`);
    const eq = pagina('equipe'), corte = eq.indexOf('Parceiros e sócio que atende');
    ok(corte > 0 && !eq.slice(0, corte).includes('Breno'), `${who}/equipe: o parceiro apareceu na tabela de desempenho`);
    ok(eq.slice(corte).includes('Breno') && eq.slice(corte).includes('Robson'), `${who}/equipe: faltou a lista de parceiros e sócio que atende`);
    ok(!/<option value="breno"/.test(eq), `${who}/equipe: o parceiro pode ser escolhido na ausência`);
    ok(!eq.includes('Ausência antiga'), `${who}/equipe: apareceu ausência antiga do parceiro`);
    r(`S.ui.selP='breno'; render()`);
    const ficha = html().slice(html().indexOf('id="ficha-pessoa"')).split('id="ausencias"')[0];
    for (const t of ['Parceiro', 'Segunda, terça e de quinta a sábado', 'Foto da estação', 'Registros de clientes', 'Esperou além do combinado']) ok(ficha.includes(t), `${who}/ficha do parceiro: faltou "${t}"`);
    ok(!PROIBIDO.test(ficha) && !/Checklists de hoje|Termo de ciência|Cultura · 30 dias|Bancada limpa/.test(ficha), `${who}/ficha do parceiro: apareceu controle vedado`);
    ok(!/<span>\d\d:\d\d<\/span>/.test(ficha), `${who}/ficha do parceiro: a foto apareceu com hora`);
    ok(pagina('ocorrencias').includes('Torneira do lavatório') && !/hoje, 12:00|12:00/.test(html()), `${who}/ocorrencias: apareceu a hora de um registro feito por parceiro`);
    ok(!html().includes('Bancada limpa e organizada'), `${who}/ocorrencias: apareceu ocorrência de checklist do parceiro`);
    const rot = pagina('rotina'), caixa = rot.split('<div class="tpl-box').find(x => x.includes('Bancada limpa antes de sair')) || '';
    ok(caixa.includes('descontinuad') && !caixa.includes('Reativar') && !caixa.includes('data-act="rotEditar"'), `${who}/rotina: rotina descontinuada pode ser reativada`);
    ok(!rot.includes('value="breno"'), `${who}/rotina: o parceiro pode ser escolhido numa rotina`);
    ok(!pagina('gerente').includes('DAS'), `${who}/gerente: a regra do DAS continua na tela`);
    ver('conflitos', `S.ui.pop=null; S.ui.popEdit=null; S.ui.view='painel'; if (!Array.isArray(conflitos())) throw new Error('conflitos() não é lista')`);
    if (r(`canEdit()`)) {
      // Vínculo: gravado como campo próprio, sem mexer na marcação antiga; quem não é CLT não recebe turno nem folga
      ver('ficha-clt', `S.ui.view='equipe'; S.ui.selP='magda'`, 'id="fp-turno"');
      ok(/id="fp-vinc"/.test(html()) && !/fp-parc/.test(html()) && /<option value="a_confirmar" selected>/.test(html().slice(html().indexOf('id="np-vinc"'))), `${who}/ficha: faltou o seletor de vínculo ou o padrão "A confirmar"`);
      T.CHAMADAS.length = 0;
      r(`$('#fp-vinc').value = 'parceiro'; $('#fp-nome').value = 'Magda'; $('#fp-disp').value = 'Combinada'`); await enviarForm('ficha', {id:'magda'});
      const gravou = chamou('update:pessoas')[0]?.[1] || {};
      ok(gravou.vinculo === 'parceiro' && gravou.disponibilidade === 'Combinada' && gravou.turno === null && gravou.folga === null && !('parceiro' in gravou), `${who}/ficha: gravou ${JSON.stringify(gravou)}`);
      // Editor: substituto por horário, só com a equipe CLT; a reunião aceita também o sócio
      ver('rotina-substituto', `S.ui.view='rotina'; S.ui.selP=null; S.ui.rotEdit='REC'`, 'Substituto');
      ok(html().includes('Não definido') && /data-jan="4\|substituto"/.test(html()) && !/value="cargo"[\s\S]*?<option value="barbeiro"/.test(html().slice(html().indexOf('id="editor-rotina"')).split('</form>')[0]), `${who}/rotina-substituto: editor sem substituto ou com o cargo Barbeiros`);
      ok(!/id="jr-4"[\s\S]*?<option value="robson"[\s\S]*?<\/select>/.test(html().split('id="js-4"')[0].slice(html().indexOf('id="jr-4"'))), `${who}/rotina-substituto: o sócio pode receber rotina que não é reunião`);
      ver('rotina-reuniao', `S.ui.rotEdit='GES'`, '<option value="robson"');
      r(`S.ui.rotEdit=null`);
      // PJ não tem vínculo empregatício: na gestão o campo se chama "Tipo de contrato"
      for (const v of ['equipe', 'notas', 'info', 'gerente']) { r(`S.ui.view='${v}'; S.ui.selP=${v === 'equipe' ? "'breno'" : null}; render()`); ok(!/[Vv]ínculo/.test(html()), `${who}/${v}: ainda fala em vínculo`); }
      r(`S.ui.view='equipe'; S.ui.selP='breno'; render()`);
      ok(html().includes('Tipo de contrato') && html().includes('Parceiro (PJ)') && />CLT<\/option>/.test(html()), `${who}/ficha: faltou "Tipo de contrato" com CLT e Parceiro (PJ)`);
      // SPA: cargo na inclusão, texto fiscal próprio nas regras e conta só com vínculo confirmado
      ver('spa-inclusao', `S.ui.view='equipe'; S.ui.selP=null`, '<option value="spa">Profissional de SPA</option>');
      for (const [form, dados_] of [['pessoa', {}], ['ficha', {id:'spa1'}]]) {
        T.CHAMADAS.length = 0;
        r(`$('#np-nome').value='Nova'; $('#np-papel').value='spa'; $('#np-vinc').value='a_confirmar'; $('#np-email').value='n@exemplo.invalid'; $('#fp-papel').value='spa'; $('#fp-vinc').value='a_confirmar'; $('#fp-nome').value='Tuila'`);
        await enviarForm(form, dados_);
        ok(!chamou('insert:pessoas').length && !chamou('update:pessoas').length && ctx.document.querySelector('#toast').innerHTML.includes('Defina o tipo de contrato antes de liberar o acesso.'), `${who}/${form}: conta de SPA sem vínculo foi enviada`);
      }
      ok(!r(`equipeCLT().some(p => p.role === 'spa')`) && !r(`elegiveis({kind:'check'}).some(p => p.role === 'spa')`), `${who}: o SPA entrou nos seletores de rotina`);
      ver('spa-regras', `S.ui.view='gerente'`, 'Descrição do serviço de SPA');
      ver('copia', `S.ui.view='info'`, 'Baixar cópia dos dados');
      aceiteDosSocios();
      await das_gestao();
      ver('toalhas-config', `S.ui.view='gerente'; S.ui.pop=null; S.ui.selP=null`, 'Toalhas quentes');
      ok(/id="tl-cap"/.test(html()) && html().includes('Ordem da fila'), `${who}/regras: faltou a configuração das toalhas`);
      ver('ref-bancada', `S.ui.view='equipe'; S.ui.selP=null`, 'Foto de referência da bancada');
      ver('modo-tv', `S.ui.view='tv'`, 'Iniciar apresentação');
      // Todos os slides ligados, com dados de uma semana de exemplo
      ver('modo-tv-slides', `const c = tvCfg(); Object.keys(c.on).forEach(k => c.on[k] = true); c.nomes = true; c.recado = 'Boa semana!';
        const p = tvPeriodo('passada'), linha = (pid, rot) => ({pessoa_id:pid, rotina_id:rot, previstos:5, no_prazo:4, atraso:1, nao_feito:0, itens_nao:1});
        const tot = [linha('breno','BIN'), linha('durval','BFE'), linha('magda','ABR'), linha('jessica','RON')];
        const sl = tvSlides(c, {p, dias:[p.de, p.ate], tot, falhas:[{texto:'Copa organizada', rotina:'Banheiros', pop_id:'POP-04', falhas:3}], porDia:[tot, []]});
        if (sl.length !== 11 || sl.some(x => !x.includes('tvs'))) throw new Error('slides: ' + sl.length);
        const tv = sl.join(''); if (/Breno|Durval|Chegada e grades|Esperou além|Melhor corte/.test(tv)) throw new Error('o Modo TV citou um parceiro');
        if (!tv.includes('Magda')) throw new Error('o Modo TV perdeu a equipe CLT');`);
    }
  } else {
    const ger = r(`me().role === 'gerente'`);
    for (const t of (ger ? ['agora', 'equipe', 'ocorrencias', 'pops', 'perfil'] : ['hoje', 'pops', 'hist', 'perfil']))
      ver(t, `S.ui.tab='${t}'; S.ui.open=null; S.ui.pop=null;`);
    ver('registrar', `S.ui.tab='${ger ? 'agora' : 'hoje'}'`, 'Falta material ou produto');
    ver('privacidade-perfil', `S.ui.tab='perfil'`, 'Privacidade');
    if (who === 'magda') ver('perfil-cultura', `S.ui.tab='perfil'`, 'Acalmou o cliente que esperava');
    if (who === 'breno') { await aceiteDoParceiro(); await parceiro(); bancada(); }
    if (who === 'robson') bancada();
    await toalhas();
    await fila_e_das();
    if (who === 'jessica') await das_gestao();
    if (who === 'robson') {
      ver('socio-hoje', `S.ui.tab='hoje'; S.ui.open=null`, 'Foto da estação');
      ok(html().includes('Reunião de técnicas') && !html().includes('Bancada limpa antes de sair') && !PROIBIDO.test(html()), 'robson/hoje: faltou a reunião que conduz ou sobrou controle de rotina');
      ver('socio-registros', `S.ui.tab='hist'`, 'Registros de clientes');
      ok(!/>Notas</.test(html().split('class="tabbar2"')[1] || ''), 'robson: a aba Notas é só de parceiro');
    }
    if (who === 'suellen') {
      ver('cobrir', `S.ui.tab='hoje'; S.ui.open=null`, 'Assumir');
      ok(html().includes('Você pode cobrir') && html().includes('Recepção aberta'), 'suellen/hoje: faltou "Você pode cobrir"');
      T.CHAMADAS.length = 0; r(`A.assumir({id:'e12'})`); await espera();
      ok(chamou('assumir_rotina').length === 1 && chamou('assumir_rotina')[0][1].e === 'e12', 'suellen: "Assumir" não chamou assumir_rotina({e})');
      T.FALHA = f => f === 'assumir_rotina' ? {message:'Failed to fetch'} : null; r(`A.assumir({id:'e12'})`); await espera(); T.FALHA = null;
      ok(r('fila().length') === 0, 'suellen: "Assumir" entrou na fila offline');
      Object.assign(T.DB.execucoes.find(x => x.id === 'e12'), {pessoa_id:'suellen', titular_id:'jessica'}); await r('recarregar(true)');
      ver('cobrindo', ``, 'cobrindo Jessica'); ok(!html().includes('Você pode cobrir'), 'suellen/hoje: continuou oferecendo o que já assumiu');
      await fila();
    }
    if (who === 'magda') ok((r(`S.ui.tab='hoje'; S.ui.open=null; render()`), !html().includes('Você pode cobrir')), 'magda/hoje: ofereceu cobertura a quem não é substituta');
    if (ger) {
      r(`S.ui.tab='agora'; S.ui.open=null; render()`);
      ok(REG_CLIENTE.exec(html())?.[0].includes('Breno'), 'jessica/agora: faltou o parceiro em "Sobre quem" do registro de cliente');
      ok(/Gola descartável<\/b><span class="small muted block">Breno · \d\d\/\d\d<\/span>/.test(html()), 'jessica/agora: o pedido de material do parceiro precisa mostrar só a data');
      ok(!sem(html(), REG_CLIENTE, PEDIDO).includes('Breno'), 'jessica/agora: o parceiro apareceu fora do registro de cliente e do pedido de material');
      r(`S.ui.tab='equipe'; render()`); ok(!sem(html(), NOTAS).includes('Breno'), 'jessica/equipe: o parceiro apareceu fora das notas fiscais');
      r(`S.ui.tab='ocorrencias'; render()`); ok(html().includes('Esperou além do combinado') && !sem(html(), OCC_CLIENTE).replace(/registrada por Breno/g, '').includes('Breno'), 'jessica/ocorrencias: o parceiro apareceu fora do registro de cliente');
      for (const t of ['agora', 'equipe', 'ocorrencias', 'pops', 'perfil']) { r(`S.ui.tab='${t}'; S.ui.open=null; S.ui.pop=null; render()`); ok(!/\bcasos?\b|Aceite dos parceiros/i.test(html()), `jessica/${t}: a gerente viu caso ou aceite`); }
      r(`S.ui.tab='ocorrencias'; render()`);
      ok(r(`S.nudges.every(x => inst(x.inst)) && Array.isArray(gerenteLog())`), 'jessica: cobrança antiga do parceiro ficou nos números da gerência');
      // Assumida pela Suellen, a recepção deixa de ser atraso da Jessica
      ok(r(`dayStats(i => i.who === 'jessica').atrasado`) === 1, 'jessica: a recepção de exemplo deveria estar atrasada antes da cobertura');
      const antes = T.DB.execucoes.find(x => x.id === 'e12'); Object.assign(antes, {pessoa_id:'suellen', titular_id:'jessica'}); await r('recarregar(true)');
      r(`S.ui.tab='agora'; render()`);
      ok(r(`dayStats(i => i.who === 'jessica').atrasado === 0 && gerenteStats().own.every(i => i.id !== 'e12')`) && !html().includes('Seu checklist está atrasado: Recepção'), 'jessica: a execução assumida ainda conta como atraso dela');
      Object.assign(antes, {pessoa_id:'jessica', titular_id:null}); await r('recarregar(true)');
    }
    if (r(`S.inst.some(i => mine(i, S.ui.user))`)) ver('checklist', `S.ui.tab='${ger ? 'agora' : 'hoje'}'; S.ui.open=S.inst.find(i => mine(i, S.ui.user)).id`);
    if (ger) {
      ver('lote', `S.ui.open=null; S.ui.lote=true`, 'Conferência rápida');
      ver('cultura-registrar', `S.ui.lote=false; S.ui.open=null; S.ui.tab='agora'`, 'Comportamento: destaque ou desvio');
      ver('reuniao', `S.ui.open='e11'`, 'Combinados e presença');
      ok(r(`document.querySelector('#app').innerHTML.includes('Últimos 7 dias: 1 destaque')`), `${who}/reuniao: faltou o resumo de cultura no one-on-one`);
      ok(!html().includes('Breno'), `${who}/reuniao: o one-on-one ainda cita o parceiro`);
      ver('verificar', `S.ui.lote=false; S.ui.open=S.inst.find(i => needsVer(i)).id`, 'Conferência');
    }
    // Treino (só para quem tem checklist): abre, marca, registra um "não deu" e conclui sem tocar no servidor
    if (r('ehCLT(me())')) {
    ver('treino', `S.ui.open=null; S.ui.lote=false; A.treino()`, 'Checklist de treino');
    ver('treino-marca', `A.check({id:'TREINO', it:'T1'})`, 'Feito às');
    ver('treino-fim', `TREINO.checks.T2={at:NOW(),ok:true}; TREINO.checks.T3={at:NOW(),ok:false,note:'teste'}; A.finish({id:'TREINO'})`);
    ok(r(`TREINO === null && S.inst.every(i => i.id !== 'TREINO')`), `${who}/treino: deixou rastro nos números`);
    }
  }

  /* Entrega 3: proposta e aceite, casos de padrão e disponibilidade */
  function prepararAceite(){
    const hojeIso = r('TODAY_ISO'), mais = n => r(`isoMais(TODAY_ISO, ${n})`), pop5 = T.DB.pops.find(p => p.id === 'POP-05');
    T.DB.pop_propostas = [{id:1, pop_id:'POP-05', versao:1, anterior:{...pop5, passos:[{t:'Passo que sai'}, {t:'Passo igual'}]}, novo:{...pop5, passos:[{t:'Passo igual'}, {t:'Passo que entra'}]}, publicada_em:hojeIso, vigencia:mais(15), publicada_por:'victor', cancelada:false}];
    T.DB.pop_respostas = [{id:1, proposta_id:1, pessoa_id:'daniel', resposta:'nao_aceito', em:new Date().toISOString()}];
    T.DB.casos_padrao = [{id:7, pessoa_id:'breno', pop_id:'POP-05', descricao:'Bancada fora do padrão', etapa:'notificacao', aberto_em:mais(-3), notificado_em:mais(-2), corrigir_ate:mais(8), encerrado_em:null, repeticao_de:null}];
    T.DB.caso_eventos = [{id:1, caso_id:7, por:'victor', tipo:'conversa', texto:'Conversamos sobre a bancada', em:mais(-3)}, {id:2, caso_id:7, por:'victor', tipo:'notificacao', texto:'Notificação escrita', em:mais(-2)}];
    T.DB.disponibilidade_propostas = [{id:3, pessoa_id:'breno', anterior:'Segunda', novo:'Quinta a sábado', vigencia:mais(9), proposta_por:'victor', resposta:null, respondida_por:null, respondida_em:null}];
    if (who === 'breno') T.DB._rpc.meus_padroes = T.DB.pops.filter(p => p.cargos.includes('barbeiro') || p.cargos.includes('todos'))
      .map(p => ({pop_id:p.id, conteudo:p.id === 'POP-05' ? {...p, passos:[{t:'Passo que sai'}, {t:'Passo igual'}]} : p}));
  }
  async function aceiteDoParceiro(){
    ok(r(`JSON.stringify(diferencas([{t:'A'}, {t:'B'}], [{t:'A'}, {t:'C'}]).map(x => x.tipo + x.texto))`) === '["igualA","saiuB","entrouC"]', 'diferencas: resultado errado');
    r(`S.ui.tab='perfil'; render()`); ok(html().includes('respostas a propostas de padrão'), 'breno: o aviso de privacidade não cita as propostas e os casos');
    ver('proposta', `S.ui.tab='pops'; S.ui.open=null; S.ui.pop=null`, 'Texto proposto');
    for (const t of ['Texto atual', 'Vale a partir de', 'Aceitar', 'Não aceitar', 'Sem aceite, o texto atual continua valendo para você.', 'Passo que entra']) ok(html().includes(t), `breno/proposta: faltou "${t}"`);
    r(`S.ui.pop='POP-05'; render()`); ok(!html().split('Há uma proposta')[0].includes('Passo que entra') && html().includes('Passo que sai'), 'breno/POP-05: a proposta futura apareceu como regra');
    r(`S.ui.pop=null; S.ui.tab='pops'; render()`); T.CHAMADAS.length = 0; r(`A.responderProposta({id:'1', v:'aceito'})`); await espera();
    ok(!chamou('responder_proposta').length, 'breno: aceitou com um toque só'); r(`A.responderProposta({id:'1', v:'aceito'})`); await espera();
    ok(JSON.stringify(chamou('responder_proposta')[0]?.[1]) === JSON.stringify({p:1, resposta:'aceito'}), 'breno: o aceite não chamou responder_proposta({p, resposta})');
    ver('caso-parceiro', `S.ui.tab='hist'`, 'Notificação escrita'); ok(html().includes('data-act="responderCaso"'), 'breno/registros: faltou responder ao caso');
    T.CHAMADAS.length = 0; r(`$('#rc-7').value='Vou ajustar'; A.responderCaso({id:'7'})`); await espera();
    ok(chamou('responder_caso')[0]?.[1].texto === 'Vou ajustar', 'breno: a resposta ao caso não foi enviada');
    ver('disp-parceiro', `S.ui.tab='perfil'`, 'proposta para'); ok(html().includes('Em vigor') && html().includes('Quinta a sábado') && html().includes('data-act="responderDisp"'), 'breno/perfil: faltou a disponibilidade em vigor, a proposta ou a resposta');
  }
  function aceiteDosSocios(){
    const pag = fn => { r(fn); r('render()'); return html(); };
    let h = pag(`S.ui.view='pops'; S.ui.pop='POP-05'; S.ui.popEdit=null; S.ui.selP=null`);
    for (const t of ['Aceite dos parceiros', 'Não aceitou', 'Sem resposta']) ok(h.includes(t), `${who}/pop: faltou "${t}"`);
    ok(!/atrasad|cobrar/i.test(h.slice(h.indexOf('Aceite dos parceiros'))), `${who}/pop: o aceite fala em atraso ou cobrança`);
    h = pag(`S.ui.view='equipe'; S.ui.pop=null; S.ui.selP='breno'`);
    for (const t of ['Abrir caso de padrão', 'Bancada fora do padrão', 'Decisão a partir de', 'Em vigor', 'proposta para']) ok(h.includes(t), `${who}/ficha: faltou "${t}"`);
    ok(!h.includes('data-v="decidir"') && !/multa|suspens|desconto/i.test(h), `${who}/ficha: liberou a decisão antes do prazo ou oferece punição`);
    r(`S.casos.find(c => c.id === 7).corrigir_ate = isoMais(TODAY_ISO, -1)`); ok(pag('').includes('data-v="decidir"'), `${who}/ficha: não liberou a decisão depois do prazo`);
    h = pag(`S.ui.view='ocorrencias'; S.ui.selP=null; S.ui.f.oc='todas'`);
    ok(h.indexOf('Registros de clientes') > 0 && h.indexOf('Esperou além do combinado') > h.indexOf('Registros de clientes'), `${who}/ocorrencias: registro de cliente fora da seção própria`);
    if (r('canEdit()')) { h = pag(`S.ui.view='pops'; S.ui.pop='POP-05'; S.ui.popEdit='POP-05'`); ok(h.includes('Propor aos parceiros') && h.includes('Publicar para a equipe CLT') && h.includes('id="ep-vig"'), `${who}/editor: faltou separar publicação e proposta`); r(`S.ui.popEdit=null; S.ui.pop=null`); }
  }

  /* Entrega 4: referência da bancada e máquinas de toalha */
  function painelToalhas(extra = {}){ return {maquinas:[{id:1, nome:'Máquina 1', estado:'no_minimo', pronta_em:null, versao:4}, {id:2, nome:'Máquina 2', estado:'em_uso', pronta_em:null, versao:2}],
    proximo:{id:'breno', nome:'Breno'}, sou_proximo:false, participo:true, posso_participar:false, chamar_recepcao:false, carga:3, ...extra}; }
  async function toalhas(){
    const mostrar = (painel, aba = 'hoje') => { ctx.__t = painel; r(`S.toalhas = __t; S.ui.tab='${aba}'; S.ui.open=null; S.ui.pop=null; S.ui.lote=false; render()`); return html(); };
    const aba = r(`me().role === 'gerente'`) ? 'agora' : 'hoje';
    r(`S.recursos = S.recursos.filter(x => x.chave !== 'toalhas')`);
    let h;
    if (who === 'breno') {
      h = mostrar(painelToalhas({sou_proximo:true, posso_participar:true}), aba);
      for (const t of ['Máquina 1', 'No mínimo', 'Em uso', 'É a sua vez', 'Carregada', 'Agora não posso', 'Falta ou defeito']) ok(h.includes(t), `breno/toalhas: faltou "${t}"`);
      T.CHAMADAS.length = 0; r(`A.toalha({f:'carregada', m:'1'})`); await espera();
      ok(JSON.stringify(chamou('toalha_carregada')[0]?.[1]) === JSON.stringify({m:1, versao:4}), 'breno: "Carregada" não enviou a máquina e a versão vista');
      mostrar(painelToalhas({sou_proximo:true, posso_participar:true}), aba); ctx.navigator.onLine = false; T.CHAMADAS.length = 0; r(`A.toalha({f:'agora_nao'})`); await espera();
      ok(!chamou('toalha_agora_nao').length && r('fila().length') === 0 && ctx.document.querySelector('#toast').innerHTML.includes('Precisa de internet para atualizar as máquinas.'), 'breno: sem internet a ação das toalhas não pode ir para a fila');
      ctx.navigator.onLine = true;
      ok(!mostrar(painelToalhas(), aba).includes('Máquina 1'), 'breno: sem o padrão aceito, as toalhas não aparecem');
    }
    if (who === 'robson') { h = mostrar(painelToalhas({posso_participar:true}), aba); ok(h.replace(/<[^>]+>/g, '').includes('Próximo: Breno') && !h.includes('É a sua vez') && !h.includes('Agora não posso'), 'robson/toalhas: faltou o próximo da vez'); }
    if (who === 'suellen') { h = mostrar(painelToalhas({proximo:null, chamar_recepcao:true}), aba); ok(h.includes('Recepção: carregar a máquina 1'), 'suellen/toalhas: faltou o chamado da recepção'); }
    if (['breno', 'robson', 'suellen', 'magda', 'jessica'].includes(who)) {
      h = mostrar(painelToalhas({posso_participar:true}), aba).split('class="card stack gap8 toalhas"')[1]?.split('</section>')[0] || '';
      ok(h && !/\d+ cargas?\b|esperando há|Daniel|Durval|Heberth/.test(h), `${who}/toalhas: mostrou contagem, espera ou a ordem da fila`);
      r(`S.recursos.push({chave:'toalhas', estado:'desligado'})`); ok(!mostrar(painelToalhas({posso_participar:true}), aba).includes('class="card stack gap8 toalhas"'), `${who}: recurso desligado continuou na tela`);
      r(`S.recursos = S.recursos.filter(x => x.chave !== 'toalhas')`);
    }
    r(`S.toalhas = null`);
  }
  function bancada(){
    r(`S.allTpls.find(t => t.id === 'BFE').allItems[0].foto_ref = 'ref/BFE.i1.jpg'; PHOTO_URL['ref/BFE.i1.jpg'] = 'https://exemplo.invalid/ref.jpg'`);
    const cartao = () => { r(`S.ui.tab='hoje'; S.ui.open=null; S.ui.pop=null; render()`); return html().split('class="card estacao"')[1]?.split('</section>')[0] || ''; };
    ok(cartao().includes('Como deve ficar') && cartao().includes('exemplo.invalid/ref.jpg'), `${who}: faltou a referência da bancada`);
    ok(!cartao().includes('Só produtos da linha HYPE sobre a bancada'), `${who}: a regra nova apareceu sem estar vigente`);
    if (who === 'breno') r(`pop('POP-05').steps.push({t:'Só produtos da linha HYPE sobre a bancada.'})`);
    else r(`S.propostas = [{id:9, pop_id:'POP-05', versao:9, cancelada:false, vigencia:TODAY_ISO, novo:{passos:[{t:'Só produtos da linha HYPE sobre a bancada.'}]}}]`);
    ok(cartao().includes('Só produtos da linha HYPE sobre a bancada'), `${who}: faltou a regra vigente do que fica à vista`);
    ok(!/refazer|prazo|\d\d:\d\d/i.test(cartao()), `${who}: o cartão da bancada fala em hora, prazo ou refazer`);
    r(`PHOTO_URL['ref/BFE.i1.jpg'] = undefined; S.allTpls.find(t => t.id === 'BFE').allItems[0].foto_ref = null`);
    ok(!cartao().includes('Como deve ficar'), `${who}: espaço vazio de referência`);
  }

  /* Entrega 5: "Estou disponível" e DAS publicado pela gestão */
  async function fila_e_das(){
    const abrir = aba => { r(`S.ui.tab='${aba}'; S.ui.open=null; S.ui.pop=null; S.ui.lote=false; render()`); return html(); };
    const bloco = classe => (html().split(`class="card stack gap8 ${classe}"`)[1] || '').split('</section>')[0];
    if (who === 'breno' || who === 'robson') {
      r(`S.disponivel = false`); let h = abrir('hoje'); ok(bloco('disp').includes('Estou disponível'), `${who}: faltou "Estou disponível"`);
      T.CHAMADAS.length = 0; r(`A.disponivel()`); await espera(); ok(chamou('declarar_disponivel').length === 1, `${who}: não declarou`);
      r(`S.disponivel = true`); abrir('hoje'); ok(bloco('disp').includes('Você está na fila') && bloco('disp').includes('Pausar') && !/\d\d:\d\d|há \d|\d min/.test(bloco('disp')), `${who}: faltou "Pausar", ou apareceu hora`);
      T.CHAMADAS.length = 0; r(`A.pausar()`); await espera(); ok(chamou('pausar_disponibilidade').length === 1, `${who}: não pausou`);
      ctx.navigator.onLine = false; T.CHAMADAS.length = 0; r(`A.disponivel()`); await espera();
      ok(!chamou('declarar_disponivel').length && r('fila().length') === 0 && ctx.document.querySelector('#toast').innerHTML.includes('Precisa de internet para entrar na fila.'), `${who}: sem internet a declaração não pode ficar guardada`);
      ctx.navigator.onLine = true;
    }
    if (who === 'jessica' || who === 'suellen') {
      r(`S.filaAtend = [{posicao:1, pessoa_id:'daniel', nome:'Daniel'}, {posicao:2, pessoa_id:'breno', nome:'Breno'}]`); abrir(who === 'jessica' ? 'agora' : 'hoje');
      const b = bloco('fila-atend'); ok(b.includes('Fila de atendimento') && b.indexOf('Daniel') < b.indexOf('Breno'), `${who}: faltou a fila na ordem`);
      ok(!/\d\d:\d\d|data-act/.test(b), `${who}: a fila mostra hora ou botão de mover`);
      r(`S.filaAtend = null`);
    }
    const chave = r('CACHE_KEY'); r(`salvarCache([[], {segredo:'na-fila'}])`);
    r(`DIA_GARANTIDO = null`); await r('carregar()'); ok(!/"posicao"|"filaAtend"/.test(ls[chave] || ''), `${who}: a cópia local guardou a fila`);
    if (who === 'breno') {
      r(`S.docs.push({id:50, pessoa_id:'breno', competencia:'2026-12-01', tipo:'das', origem:'gestao', status:'disponivel', arquivo_path:'breno/das/x.pdf'}, {id:51, pessoa_id:'breno', competencia:'2026-09-01', tipo:'das', origem:'gestao', status:'retirada', arquivo_path:'breno/das/y.pdf'})`);
      const h = abrir('notas'), d = h.slice(h.indexOf('Comprovantes do DAS'));
      ok(d.includes('dezembro de 2026') && d.includes('>Abrir<') && !d.includes('setembro de 2026') && !/data-form="das-gestao"|vence|pendente/i.test(d.split('Suas últimas')[0]), 'breno/perfil: comprovante do DAS errado, retirado visível ou com envio');
    }
  }
  async function das_gestao(){
    r(`S.ui.view='notas'; S.ui.tab='equipe'; S.ui.open=null; S.ui.pop=null; render()`); let h = html();
    ok(h.includes('Publicar comprovante do DAS') && /data-form="das-gestao" data-p="breno"/.test(h), `${who}/notas: faltou publicar o DAS`);
    T.CHAMADAS.length = 0; r(`$('#dg-mes-breno').value='2026-12'; $('#dg-arq-breno').files=[{name:'das.pdf', size:100, type:'application/pdf'}]`);
    await enviarForm('das-gestao', {p:'breno'});
    ok(!chamou('upload').length && ctx.document.querySelector('#toast').innerHTML.includes('Este comprovante vai para Breno Teste, 12/2026'), `${who}: publicou o DAS sem confirmar o destinatário`);
    await enviarForm('das-gestao', {p:'breno'}); await espera();
    ok(/^breno\/das\/2026-12-[0-9a-f-]+\.pdf$/.test(chamou('upload')[0]?.[1] || '') && chamou('publicar_das')[0]?.[1].pessoa === 'breno', `${who}: publicação do DAS errada`);
    r(`S.docs.push({id:60, pessoa_id:'breno', competencia:'2026-11-01', tipo:'das', origem:'gestao', status:'disponivel', arquivo_path:'breno/das/z.pdf'}); render()`);
    T.CHAMADAS.length = 0; r(`A.retirarDas({id:'60'})`); await espera(); ok(!chamou('retirar_das').length, `${who}: retirou sem motivo`);
    r(`$('#rt-60').value='Pessoa errada'; A.retirarDas({id:'60'})`); await espera(); ok(chamou('retirar_das')[0]?.[1].motivo === 'Pessoa errada', `${who}: retirada do DAS errada`);
  }

  /* E-mail fictício que entra sem código: só no site de teste */
  async function loginDeTeste(){
    const pedidos = []; ctx.__p = pedidos;
    r(`sb.auth.signInWithOtp = async a => { __p.push(['codigo', a.email]); return {}; }; sb.auth.signInWithPassword = async a => { __p.push(['senha', a.email, a.password]); return {}; }`);
    const entrar = async email => { pedidos.length = 0; r(`$('#email').value = '${email}'`);
      (ouvintes.submit || []).forEach(f => f({target:{dataset:{form:'login'}, querySelector:() => ({})}, preventDefault(){}})); await espera(); return pedidos.map(x => x[0]).join(); };
    ok(r(`HYPE_CONFIG.ambiente`) === 'producao' && await entrar('socio@teste.hype') === 'codigo', 'produção: o e-mail fictício não pode pular o código');
    r(`HYPE_CONFIG.senhaTeste = 'x'`);
    ok(await entrar('socio@teste.hype') === 'codigo', 'produção: nem com senha configurada o código pode ser pulado');
    r(`HYPE_CONFIG.ambiente = 'teste'`);
    ok(await entrar('Socio@Teste.Hype ') === 'senha' && pedidos[0][1] === 'socio@teste.hype' && pedidos[0][2] === 'x', 'teste: o e-mail fictício deveria entrar direto');
    ok(await entrar('alguem@exemplo.invalid') === 'codigo', 'teste: os outros e-mails continuam recebendo o código');
    r(`HYPE_CONFIG.ambiente = 'producao'; HYPE_CONFIG.senhaTeste = ''`);
  }

  /* Profissional de SPA: só os próprios padrões, a foto da sala, os registros e a nota fiscal */
  async function profissionalSpa(){
    const VEDADO = /Abertura da barbearia|Barbeiros: posturas gerais|comanda|Falta material|Um problema na casa|Cliente elogiou/i;
    T.DB.ocorrencias.push({id:90, data:r('TODAY_ISO'), em:new Date().toISOString(), pessoa_id:'spa1', origem:'Cliente · reclamação', titulo:'Reclamação de cliente', descricao:'Sala fria', criado_por:'jessica', status:'aberta'});
    await r('recarregar(true)');
    for (const t of ['hoje', 'pops', 'hist', 'notas', 'perfil']) { r(`S.ui.tab='${t}'; S.ui.open=null; S.ui.pop=null; render()`); telas.push(`${t}:${html().length}`);
      ok(html().length > 200, `spa1/${t}: tela vazia`);
      ok(!PROIBIDO.test(html()) && !VEDADO.test(html()), `spa1/${t}: apareceu o que é de outra função (${(PROIBIDO.exec(html()) || VEDADO.exec(html()))?.[0]})`); }
    ver('spa-hoje', `S.ui.tab='hoje'`, 'Foto da sala');
    ok(html().includes('fotografe a sala, sem clientes') && !html().includes('bancada'), 'spa1/hoje: faltou a orientação da foto da sala ou falou em bancada');
    ver('spa-pops', `S.ui.tab='pops'`, 'Padrões do SPA');
    ver('spa-pop', `S.ui.pop='POP-12'`, 'Passo a passo');
    ok(!/ciência|Assinar|Checklists ligados|ronda/i.test(html()), 'spa1/POP-12: o POP pede ciência ou mostra checklist');
    ver('spa-registros', `S.ui.pop=null; S.ui.tab='hist'`, 'Responder');
    T.CHAMADAS.length = 0; ctx.createImageBitmap = async () => ({width:4000, height:3000}); await r(`enviarFotoEstacao(tipoFoto(me()), {})`);
    ok(chamou('registrar_foto_estacao')[0]?.[1].tipo === 'sala', 'spa1: a foto não foi registrada como sala');
    // Texto fiscal: nunca o de barbearia; sem texto aprovado, não há envio
    const per = r('periodos(4)[0]');
    r(`S.nfValores.push({pessoa_id:'spa1', periodo:'${per}', valor:100}); S.ui.tab='notas'; render()`);
    ok(r(`descricaoNF(person('spa1'), '${per}')`) === null, 'spa1: descrição fiscal deveria ser nula sem texto aprovado');
    ok(html().includes('O texto da nota para serviços de SPA ainda não foi aprovado. Fale com os sócios antes de emitir.') && !/barbearia prestados|data-tipo="nfse"/.test(html()), 'spa1/perfil: faltou o aviso do texto fiscal, ou sobrou o texto de barbearia ou o envio');
    r(`S.rules.nfDescSpa = 'Texto SPA {periodo}'; render()`);
    ok(html().includes('Texto SPA ' + r(`perLabel('${per}')`)) && html().includes('data-tipo="nfse"'), 'spa1/perfil: o texto aprovado do SPA não apareceu');
    r(`S.rules.nfDesc = 'Serviços de barbearia {periodo}'`);
    ok(r(`descricaoNF({role:'barbeiro'}, '${per}')`).includes('Serviços de barbearia'), 'barbeiro: a descrição fiscal mudou');
  }

  /* O app do parceiro: sem controle de rotina, com foto da estação e direito de resposta */
  async function parceiro(){
    ctx.navigator.userAgent = 'iPhone'; // com o convite das notificações na tela
    for (const t of ['hoje', 'pops', 'hist']) {
      r(`S.ui.tab='${t}'; S.ui.open=null; S.ui.pop=null; render()`);
      ok(!PROIBIDO.test(html()), `breno/${t}: apareceu controle vedado (${PROIBIDO.exec(html())?.[0]})`);
    }
    for (const t of ['hoje', 'pops', 'hist', 'perfil']) { r(`S.ui.tab='${t}'; render()`); ok(!/v[íi]nculo</i.test(html()) && !/[Vv]ínculo/.test(html()), `breno/${t}: parceiro PJ não deve ler "vínculo"`); }
    ver('parceiro-hoje', `S.ui.tab='hoje'`, 'Foto da estação');
    ok(html().includes('Receba os avisos'), 'breno/hoje: faltou o convite das notificações');
    ctx.navigator.standalone = true; r('render()'); ok(html().includes('Os avisos da sua nota fiscal chegam como notificação.'), 'breno/hoje: o convite promete aviso que o app não envia'); ctx.navigator.standalone = false;
    ok(html().includes('Quando terminar o último atendimento, fotografe só a bancada, sem clientes.') && !/checklist|treino|POPs? para assinar|class="segs"/i.test(html()), 'breno/hoje: faltou a orientação da foto ou sobrou checklist');
    ok(html().includes('Não registra chegada, saída, presença nem desempenho.'), 'breno/hoje: faltou o aviso de privacidade novo');
    ok(!/<option value="(breno|daniel)"/.test(sem(html(), REG_CLIENTE)), 'breno/hoje: um parceiro pode ser apontado numa ocorrência');
    ver('parceiro-registros', `S.ui.tab='hist'`, 'Registros de clientes');
    ok(html().includes('Responder') && html().includes('Esperou além do combinado') && html().includes('Melhor corte que já fiz') && !html().includes('não feito'), 'breno/hist: faltou registro ou resposta, ou apareceu ocorrência de checklist');
    ok(!/\d\d:\d\d/.test(html().split('<main')[1]), 'breno/hist: apareceu horário');
    // A nota fiscal e o DAS têm aba própria; o Perfil fica só com os dados da pessoa
    const barra = () => (html().split('class="tabbar2"')[1] || '');
    ver('parceiro-notas', `S.ui.tab='notas'`, 'Nota fiscal · Salão-Parceiro');
    ok(/Hoje[\s\S]*POPs[\s\S]*Registros[\s\S]*Notas[\s\S]*Perfil/.test(barra()), 'breno: faltou a aba Notas, na ordem certa');
    r(`S.ui.tab='perfil'; render()`); ok(!html().includes('Nota fiscal · Salão-Parceiro') && !html().includes('Comprovantes do DAS'), 'breno/perfil: as notas continuaram no Perfil');
    ver('parceiro-perfil', `S.ui.tab='perfil'`, 'Disponibilidade acordada');
    ok(!/Turno|Folga|Enviar comprovante|Termo de ciência|Ausência/.test(html()) , 'breno/perfil: sobrou turno, folga, termo ou envio do DAS');
    r(`S.ui.tab='notas'; render()`); ok(html().includes('Comprovantes do DAS') && !/Enviar comprovante/.test(html()), 'breno/notas: faltou o comprovante do DAS ou sobrou o envio'); r(`S.ui.tab='perfil'; render()`);
    for (const id of ['POP-00', 'POP-05']) { ver('parceiro-' + id, `S.ui.pop='${id}'`, 'Passo a passo');
      ok(!/ciência|Assinar|assinou|Checklists ligados|ronda/i.test(html()), `breno/${id}: o POP pede ciência ou mostra checklist`); }
    r(`S.ui.pop=null; S.ui.tab='hoje'`);
    // Resposta ao registro
    T.CHAMADAS.length = 0; r(`$('#rr-1').value = 'Pedi desculpas ao cliente'; A.responderRegistro({id:'OC-1'})`); await espera();
    ok(JSON.stringify(chamou('responder_registro')[0]?.[1]) === JSON.stringify({oc:1, texto:'Pedi desculpas ao cliente'}), 'breno: a resposta não chamou responder_registro({oc, texto})');
    // Foto: sem recompressão, nada sai do aparelho; com ela, caminho sem data nem hora
    T.CHAMADAS.length = 0; ctx.createImageBitmap = async () => { throw new Error('sem suporte'); };
    const erro = await r(`enviarFotoEstacao('bancada', {name:'IMG_1.heic'}).then(() => '', e => e.message)`);
    ok(erro === 'Não deu para preparar a foto. Tente tirar de novo.' && !chamou('upload').length && !chamou('registrar_foto_estacao').length, 'breno: a foto original, com horário, foi enviada');
    const erroOcc = await r(`enviarFoto('ocorrencias', 'oc', {name:'IMG_1.heic'}).then(() => '', e => e.message)`);
    ok(erroOcc && !chamou('upload').length, 'breno: a foto original de um aviso, com horário, foi enviada');
    ctx.createImageBitmap = async () => ({width:4000, height:3000}); await r(`enviarFotoEstacao('bancada', {})`);
    const [, caminho, arquivo] = chamou('upload')[0] || [];
    ok(/^estacao\/breno\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/.test(caminho) && arquivo?.limpa, `breno: caminho ou arquivo da foto errado (${caminho})`);
    ok(JSON.stringify(chamou('registrar_foto_estacao')[0]?.[1]) === JSON.stringify({tipo:'bancada', foto:caminho}), 'breno: a foto não chamou registrar_foto_estacao({tipo, foto})');
    T.DB.fotos_estacao.push({id:'f2', pessoa_id:'breno', tipo:'bancada', data:r('TODAY_ISO'), foto_path:caminho}); await r('recarregar(true)');
    ver('parceiro-foto-enviada', ``, 'Trocar foto');
    ok(!/\d\d:\d\d/.test(html().slice(html().indexOf('Foto da estação')).split('</section>')[0]), 'breno/hoje: a foto enviada apareceu com hora');
    ctx.navigator.userAgent = 'node';
  }

  /* Fila guardada sem internet com marcações que saíram do app */
  async function fila(){
    const item = (fn, args) => ({fn, args, em:1}), tres = [item('marcar_item', {e:'x', item:'BFE.i1', feito:true}), item('concluir', {e:'x'}), item('marcar_item', {e:'e6', item:'ABR.i1', feito:true})];
    const guardar = () => { ls[r('FILA_KEY')] = JSON.stringify(tres); T.CHAMADAS.length = 0; };
    T.FALHA = (f, a) => a?.e === 'x' ? {code:'HP001', message:'Esta ação saiu do app e não foi registrada.'} : null;
    guardar(); let res = await r('esvaziarFila()');
    ok(res.enviadas === 1 && res.descartadas === 2 && r('fila().length') === 0, `fila: esperava 1 enviada e 2 descartadas, veio ${JSON.stringify(res)}`);
    ok(chamou('marcar_item').length === 2 && chamou('concluir').length === 1, 'fila: uma marcação foi reenviada');
    ok(!chamou('registrar_erro').length, 'fila: a ação descontinuada foi para o registro de erros');
    ok(r(`avisoFila({enviadas:1, descartadas:2})`) === '1 marcação enviada. 2 marcações antigas saíram do app e não foram registradas.', 'fila: aviso errado: ' + r(`avisoFila({enviadas:1, descartadas:2})`));
    guardar(); await r('iniciar_()'); await espera(); ok(ctx.document.querySelector('#toast').innerHTML.includes('não foram registradas'), 'fila: ao abrir o app, faltou avisar o que não foi registrado');
    T.FALHA = () => ({message:'TypeError: Failed to fetch'}); guardar(); res = await r('esvaziarFila()');
    ok(res.enviadas === 0 && res.descartadas === 0 && r('fila().length') === 3, 'fila: erro de rede perdeu marcação');
    ls[r('FILA_KEY')] = '[]';
    // Uma ação recusada na hora também não aciona o alerta de saúde
    T.FALHA = f => f === 'marcar_item' ? {code:'HP001', message:'Esta ação saiu do app e não foi registrada.'} : null; T.CHAMADAS.length = 0;
    await r(`run(() => rpc('marcar_item', {e:'x', item:'BFE.i1', feito:true}), 'Marcado.')`);
    ok(ctx.document.querySelector('#toast').innerHTML.includes('não foi registrada') && !chamou('registrar_erro').length && r('fila().length') === 0, 'fila: a recusa apareceu como sucesso, erro do app ou fila');
    // Sem internet: a cópia antiga não abre o app; a nova abre
    T.FALHA = null; await r('carregar()'); const nova = ls[r('CACHE_KEY')];
    ok(r('CACHE_KEY').startsWith('hype-pop-cache-v2') && nova, 'cópia local: a chave não mudou');
    delete ls[r('CACHE_KEY')]; ls['hype-pop-cache'] = nova; r('DIA_GARANTIDO = null'); ctx.navigator.onLine = false;
    const from = r('sb.from'); ctx.__semRede = () => { throw new Error('Failed to fetch'); }; r('sb.from = __semRede');
    await r('iniciar_()'); ok(ls['hype-pop-cache'] === undefined && ctx.document.querySelector('#app').innerHTML.includes('Não foi possível carregar'), 'cópia local: a cópia antiga foi usada sem internet');
    ls[r('CACHE_KEY')] = nova; await r('iniciar_()'); ok(r('OFFLINE') != null && ctx.document.querySelector('#app').innerHTML.includes('Sem internet'), 'cópia local: a cópia nova não abriu sem internet');
    ctx.__from = from; r('sb.from = __from'); ctx.navigator.onLine = true; await r('iniciar_()');
  }
  if (who === 'victor') await loginDeTeste();
  console.log(`${falhas ? '✗' : '✓'} ${who}: ${r('S.inst.length')} checklists · ${telas.join(' ')}`);
}

(async () => {
  for (const who of PERFIS) await testar(who);
  if (falhas) { console.log(`\n${falhas} problema(s).`); process.exit(1); }
  console.log('\nTodas as telas abriram sem erro.');
})().catch(e => { console.error(e); process.exit(1); });
