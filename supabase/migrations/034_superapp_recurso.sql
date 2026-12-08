/* =========================================================
   Hype SuperApp · liga/desliga das telas (D-66)
   As telas do SuperApp ficam dentro do app do POP. Este recurso permite
   esconder tudo (ou deixar só para o acesso DEV) sem mexer no código.
   ========================================================= */
insert into recursos (chave, nome, descricao, estado) values
  ('superapp', 'SuperApp (balcão, clientes, caixa, assinaturas e gestão)',
   'Abas Balcão (gerente e atendentes), Agenda e Sua evolução (barbeiros) e as páginas Balcão e Negócio dos sócios.', 'todos')
on conflict (chave) do nothing;
