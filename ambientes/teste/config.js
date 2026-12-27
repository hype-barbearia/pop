/* Hype POP · HOMOLOGAÇÃO (teste.pop.hypebarbearia.com)
   Na publicação da branch dev, este arquivo substitui js/config.js. */
const HYPE_CONFIG = {
  url: 'https://dqnvftaagtmnqmtzqdcx.supabase.co',
  key: 'sb_publishable_9ONaViyPg0V4gAcgm5yCDw_udPYrTK0',
  vapid: '',  // notificações desativadas na homologação
  ambiente: 'teste',
};

if (HYPE_CONFIG.ambiente === 'teste' && typeof document !== 'undefined' && document.documentElement) {
  document.documentElement.classList.add('amb-teste');
  document.title = 'HOMOLOGAÇÃO · ' + document.title;
}
