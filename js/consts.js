/* =========================================================
   Textos fixos do POP
   POPs, equipe, escala, rodízios e reuniões vêm do documento
   "HYPE Cultura e POP" v1.0 (outubro de 2026).
   Os registros da operação ficam no Supabase.
   ========================================================= */
const ROLE = {socio:'Sócio', gerente:'Gerente', barbeiro:'Barbeiro', atendente:'Atendente', spa:'Profissional de SPA', dev:'Desenvolvedor'};
const AREAS = {
  cultura:'Inegociáveis', abertura:'Abertura', recepcao:'Recepção', agenda:'Agenda', atendimento:'Atendimento',
  barbeiros:'Barbeiros', vendas:'Preços e indicações', jornada:'Jornada do cliente', fechamento:'Fechamento', gestao:'Reuniões',
};

/* Cultura HYPE (complemento do POP) */
const CULTURA = {
  missao:'Oferecer a cada cliente uma experiência de cuidado, relaxamento e renovação, com atenção a cada detalhe, domínio técnico e soluções reais para o seu cabelo, barba e pele.',
  visao:'Ser a barbearia referência em qualidade e satisfação dos clientes na Zona Norte do Recife.',
  valores:[
    ['Cooperação', 'Jogamos juntos e cobrimos uns aos outros.', 'Sem cliente na cadeira? Olhe ao redor.'],
    ['Posicionamento', 'Somos autoridade no que fazemos.', 'Quem domina o assunto não precisa convencer: o cliente confia.'],
    ['Atenção', 'Fazemos o cliente se sentir cuidado.', 'Lembrar o nome de todos os clientes atendidos.'],
    ['Intenção', 'Todo atendimento resolve algo.', 'Não vendemos serviços. Resolvemos problemas.'],
  ],
};

/* Funcionamento e reuniões da equipe CLT (POP-10). O que estiver salvo em Informações da casa vale mais.
   Turnos e folgas ficam em cada pessoa; disponibilidade de parceiro é combinada e aparece só na ficha. */
const ESCALA = {
  horario:'Segunda a sexta, 09h às 20h. Sábado, 09h às 18h.',
  posicoes:'Posição padrão: Magda no balcão do Lounge, Suellen no sofá da recepção.',
  reunioes:[['Segunda','14:00 às 15:00','Gestão','Semanal'], ['Segunda','19:00 às 19:30','Alinhamento semanal','Semanal'],
    ['A combinar','Agendado no app','Encontro de técnicas com o Robson','Convite: a participação é facultativa'],
    ['Terça','09:30 às 11:30','One-on-ones de 30 min: Magda 09:30, Suellen 11:00','Semanal'],
    ['Quarta','09:30 às 10:00','One-on-one de 30 min: Jessica 09:30','Semanal']],
};

