/* =========================================================
   Hype POP · "Estou disponível"
   Quem atende declara que está livre; a recepção vê a ordem. Só a ordem de agora: sem hora, sem
   duração e sem histórico, e ninguém reordena. Vale só com internet e não vai para a cópia local.
   ========================================================= */
const SEM_REDE_FILA = 'Precisa de internet para entrar na fila.';

function cartaoDisponivel(p){
  if (!atende(p) || OFFLINE != null) return '';
  return `<section class="card stack gap8 disp">${S.disponivel
    ? '<h2 class="sec-h">Você está na fila</h2><p class="muted small">A recepção vê a sua vez pela ordem de quem se declarou.</p><button class="btn big" data-act="pausar">Pausar</button>'
    : '<h2 class="sec-h">Atendimento</h2><p class="muted small">Livre para atender? Entre na fila da recepção.</p><button class="btn primary big" data-act="disponivel">Estou disponível</button>'}</section>`;
}
function blocoFila(){
  const p = me(), l = S.filaAtend;
  if (!Array.isArray(l) || OFFLINE != null || !(ehCLT(p) && !ehSpa(p) || socioView())) return '';
  return `<section class="card stack gap8 fila-atend"><h2 class="sec-h">Fila de atendimento</h2>
    ${l.map((x, k) => `<div class="rem"><span class="num"><b>${k + 1}º</b></span><span class="grow">${esc(x.nome)}</span></div>`).join('') || '<p class="small muted">Ninguém disponível agora.</p>'}</section>`;
}
const naFila = (f, msg) => {
  if (!navigator.onLine) { toast(SEM_REDE_FILA); return; }
  run(() => rpc(f, {}).catch(e => { throw semRede(e) ? new Error(SEM_REDE_FILA) : e; }), msg);
};
Object.assign(A, {
  disponivel(){ naFila('declarar_disponivel', 'Você entrou na fila.'); },
  pausar(){ naFila('pausar_disponibilidade', 'Você saiu da fila.'); },
});
