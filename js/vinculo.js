/* =========================================================
   Vínculo de cada pessoa com a casa
   Cargo (role), vínculo e autorização de gestão são coisas separadas: o vínculo é gravado em
   pessoas.vinculo e nunca é deduzido do cargo. Só a equipe CLT tem rotina, prazo e indicador.
   Parceiro não entra em checklist, atraso, cobrança, cultura, presença nem comparação.
   O banco aplica as mesmas regras; os filtros daqui valem para dados antigos e para o simulador.
   ========================================================= */
// Na tela se chama "Tipo de contrato": parceiro é PJ e não tem vínculo empregatício
const VINCULO = {clt:'CLT', parceiro:'Parceiro (PJ)', socio:'Sócio', tecnico:'Acesso técnico', a_confirmar:'A confirmar'};
const ehCLT = p => p?.vinculo === 'clt';
const ehParceiro = p => p?.vinculo === 'parceiro';
const atende = p => p?.role === 'barbeiro' && ['parceiro', 'socio'].includes(p.vinculo);   // barbeiro parceiro ou sócio que atende
const ehSpa = p => p?.role === 'spa';   // cargo próprio: não entra em rotina nem em lista de barbeiros, qualquer que seja o vínculo
const temFoto = p => atende(p) || (ehSpa(p) && p.vinculo !== 'a_confirmar');
const tipoFoto = p => ehSpa(p) ? 'sala' : 'bancada';
const equipeCLT = () => team().filter(p => ehCLT(p) && !ehSpa(p));
const naoParceiros = () => team().filter(p => !ehParceiro(p));

/* Quem pode receber um checklist: a equipe CLT; reunião aceita também os sócios */
const podeReceber = (p, t) => !!p && p.active !== false && !ehSpa(p) && (ehCLT(p) || (p.vinculo === 'socio' && t?.kind === 'reuniao'));
const elegiveis = t => S.people.filter(p => podeReceber(p, t));

/* Execução que o app acompanha: o banco decide (acompanha) e parceiro fica sempre de fora */
const acompanhada = (x, people = S.people) => x.acompanha !== false && !ehParceiro(people.find(p => p.id === x.pessoa_id));
/* Linhas de histórico e relatório, sem as do parceiro */
const semParceiros = (rows, people = S.people) => (rows || []).filter(r => !ehParceiro(people.find(p => p.id === r.pessoa_id)));
const rotDescontinuada = id => !!S.allTpls.find(t => t.id === id)?.descontinuada;

/* Registro de cliente (elogio ou reclamação): a única ocorrência que pode citar um parceiro */
const ehRegCliente = o => /^Cliente ·/.test(o.src || '');

/* O substituto do horário pode assumir um checklist aberto ou atrasado da titular */
const podeAssumir = (i, pid) => i.who !== pid && ['aberto', 'atrasado'].includes(status(i)) && ehCLT(person(pid)) &&
  tpl(i.tpl).slots.some(s => s[3] === i.janela && s[5] === pid);

/* No celular, só a gerente e a equipe CLT têm tela de rotina; os demais usam js/parceiro.js */
const semControle = p => !!p && !socioView() && p.role !== 'gerente' && (!ehCLT(p) || ehSpa(p));
