# Hype SuperApp — Blueprint e roadmap

Dec 7, 2026 · @Luis Siqueira

O SuperApp da Hype é o sistema que opera a barbearia inteira: marketing, vendas, agendamento, WhatsApp com IA, automações, POPs, financeiro e cobrança, todos sobre um único núcleo de dados. Ele substitui o Cashbarber e é construído só para a Hype. Este blueprint consolida o [questionário de escopo](https://claude.ai/artifact/JNrKiQFmLQjG9ymjJDaiXg) e o [plano de CRM, tráfego e CS](https://claude.ai/artifact/EJ284GULH7aBwfnKxL8hbK), que continua valendo para funis e mensagens padrão.

## Arquitetura

&#91;embedded content: arquitetura do SuperApp · 8 módulos, 1 núcleo\]

Os módulos de cima geram e convertem clientes; os de baixo operam a barbearia. Todos leem e gravam no mesmo núcleo, por isso um dado registrado num módulo aparece em todos os outros sem retrabalho.

## Decisões de base

Estas decisões valem para todos os módulos e não precisam ser rediscutidas a cada fase.

| Tema | Decisão |
| --- | --- |
| Para quem | Só a Hype, uma unidade. Sem estrutura para várias empresas por enquanto |
| Sistema atual | O SuperApp substitui o Cashbarber: agenda, cobrança e caixa |
| Propriedade | Código, dados e contas técnicas em nome da Hype |
| Regras comerciais | Serviços, planos, limites do assinante, descontos, indicação e ofertas são configuráveis pelo dono no sistema |
| WhatsApp | Número atual migra para a API oficial; outros números com clientes são desativados; Instagram DM na mesma caixa de entrada |
| Atendimento | A IA atende por padrão e passa para a recepcionista quando precisa; troca de plano e cancelamento vão para a gerente |
| Stack | Supabase como fonte única de dados, publicação na Cloudflare, n8n para automações e Claude API para a IA |
| Testes | Luis testa cada versão antes de entrar no dia a dia |
| Custo de infraestrutura | Sem teto definido por enquanto |

## Núcleo de dados

Nenhum módulo tem dados próprios isolados. Um corte agendado é gravado uma vez e aparece como evento na jornada, receita no financeiro, comissão do barbeiro, gatilho de lembrete e conversão para a campanha. O telefone é a chave de cada cliente.

| Entidade | O que guarda | Usada por |
| --- | --- | --- |
| Clientes | Dados, origem (canal, campanha, criativo, parceria, indicador), consentimento, preferências, campos editáveis, profissão | Todos |
| Eventos da jornada | Cada contato em ordem: anúncio, mensagem, agendamento, visita, pagamento, compra, avaliação, cancelamento | Vendas, CS, marketing, brief |
| Catálogo | Serviços, planos, produtos, descontos, ofertas e regras de indicação | Agenda, vendas, gateway, financeiro |
| Agenda | Barbeiros, horários semanais, folgas, agendamentos, encaixes, faltas | Agendamento, brief, automações |
| Oportunidades | Entrada do cliente nos funis de assinantes ou de avulsos, com etapa e motivo de perda | Vendas, marketing |
| Assinaturas | Plano, data de adesão, status, tentativas de cobrança, suspensão, motivo de cancelamento | Gateway, financeiro, CS |
| Transações | Toda entrada e saída: serviço, produto, mensalidade, despesa, comissão | Financeiro |
| Conversas | Mensagens do WhatsApp e do Instagram, status e responsável | WhatsApp, automações |
| Equipe | Pessoas, função, permissões, metas, comissões | Todos |
| POPs | Procedimentos, checklists e execuções | POP |

## Módulos

Cada módulo abaixo traz o que faz e as regras que o questionário já definiu.

### Marketing

- Gasto, cliques e resultado de cada campanha da Meta e do Google, atualizados diariamente.
- Custo por assinante e por compra avulsa, por canal, campanha e criativo.
- Parcerias com cupom ou link próprio; programa de indicação configurável pelo dono.
- Públicos para campanhas segmentadas (ex.: avulsos em risco, assinantes que nunca fizeram Head Spa).
- Landing page própria com Pixel da Meta e tag do Google.

### Vendas

- Dois funis: **assinantes** e **avulsos**, com etapas, responsável e motivo de perda.
- Leads de todos os caminhos de campanha: WhatsApp, Instagram DM, formulário e landing page.
- Conversão = assinatura (contada no ato de assinar) ou compra avulsa.
- Assinatura no balcão e por link.

### Agendamento

- O cliente escolhe o barbeiro e pode agendar sozinho.
- Agendamento com até 7 dias de antecedência; cancelar ou remarcar até 1 hora antes.
- Horários dos barbeiros editáveis toda semana, com folgas e intervalos.
- Encaixes registrados pela recepção; faltas entram no healthscore.

### WhatsApp

- Caixa de entrada única para WhatsApp (API oficial) e Instagram DM, com a ficha do cliente ao lado do chat.
- A IA atende primeiro e passa para a recepcionista quando precisa. Tempo máximo de resposta humana: 2 horas.
- Origem automática de quem chega por anúncio de clique para WhatsApp.
- Só a equipe de atendimento conversa com clientes; barbeiros não.

### Automações

- **Vendas:** retomada de lead sem resposta, oferta de assinatura para avulsos recorrentes.
- **Cobrança:** aviso à barbearia na 1ª falha de pagamento, link para atualizar o cartão, suspensão na 3ª falha, reativação.
- **Lembretes:** confirmação de agendamento e lembrete antes do horário.
- **Relacionamento e CS:** nota pós-atendimento, convite para avaliar no Google, contato com assinante em risco (15 dias sem visita) e avulso em risco (1 mês) ou inativo (2 meses).
- **Marketing:** campanhas para públicos segmentados, só para quem deu consentimento.
- Atendimento automático fora do horário. A lista completa de mensagens vem do dono.

### POP

- Procedimentos por função: abertura, fechamento, atendimento, caixa, higienização e outros que o dono definir.
- Checklists marcados no celular, com registro de quem executou e quando.
- Usados no treinamento de novos funcionários.

### Financeiro

- Caixa diário: toda venda é registrada no caixa pela atendente.
- Contas a pagar e a receber, fluxo de caixa e DRE.
- Comissões quinzenais com o sistema de pote; o barbeiro vê ranking, metas e possibilidades.
- Produtos com controle de estoque e de vendas, e aviso de recompra.
- Conciliação automática com o gateway; exportação para o contador.

### Gateway

- Assinatura recorrente cobrada na data de adesão; Pix e cartão; link de pagamento.
- Avisos por webhook de pagamento aprovado, falha e cancelamento, que alimentam financeiro, automações e CS.
- Sem fidelidade nem multa; pausa só por ajuste manual.

## Interfaces e permissões

Três interfaces leem o mesmo núcleo, cada uma mostrando só o que a função precisa.

| Interface | Para quem | O que oferece |
| --- | --- | --- |
| Painel de gestão (web) | Dono, gerente, consultor, atendentes | Todos os módulos, conforme a permissão de cada função |
| App do barbeiro | Barbeiros | Agenda do dia, brief pré-corte 10 minutos antes de cada cliente, ofertas para consulta, ranking, metas, comissão e POPs da função |
| App Hype (app web instalável) | Clientes | Agendar, remarcar, assinar, pagar, histórico, benefícios do plano, indicação, eventos e catálogo de produtos; troca de plano e cancelamento levam ao WhatsApp da gerente |

| Função | Vê e faz |
| --- | --- |
| Dono | Tudo, incluindo catálogo, regras e permissões |
| Gerente | Operação, financeiro, CS, painel e casos de troca de plano e cancelamento |
| Consultor | Painel e relatórios, para acompanhar a operação |
| Atendente | WhatsApp, vendas, agenda e caixa |
| Barbeiro | Só o app do barbeiro. Não vê telefone do cliente nem status de pagamento, apenas "assinante ativo" ou "avulso"; não exporta contatos |

Quando um funcionário sai, a Hype corta o acesso e guarda os dados dele por um prazo ainda a definir. O dono responde pelos dados dos clientes (LGPD); pedidos de acesso ou exclusão chegam pelo WhatsApp ou pelo balcão, e dados sensíveis ou muito pessoais não são registrados.

## Integrações externas

As conversas e a cobrança chegam por webhook direto no Supabase, porque precisam de resposta imediata. O n8n fica com as rotinas agendadas e as automações.

| Serviço | Para quê | Como |
| --- | --- | --- |
| WhatsApp Cloud API (Meta) | Conversas, automações e origem dos anúncios de clique para WhatsApp | Webhook no Supabase; envio pela API; modelos aprovados fora da janela de 24 horas |
| Instagram (mensagens) | DMs na mesma caixa de entrada | Webhook no Supabase |
| Meta Ads | Gasto por campanha e envio de conversões (assinatura e compra avulsa) | API de Marketing diária via n8n; API de Conversões |
| Google Ads | Gasto por campanha e conversões offline | API do Google Ads via n8n; `gclid` salvo pela landing page |
| Gateway de cobrança | Assinatura recorrente, Pix, cartão, link de pagamento | API e webhooks de pago, falhou e cancelado (gateway a escolher) |
| Claude API | IA de atendimento, resumo de conversas e oferta sugerida no brief | Chamadas do backend, com passagem para humano nas regras definidas |
| Google (perfil da empresa) | Convite para avaliação depois de nota alta | Link de avaliação nas automações |
| Contador | Fechamento contábil | Exportação de arquivos |
| Cashbarber | Migração única da base de clientes e do histórico | Exportação ou API, se houver; depois é desligado |

Emissão de nota fiscal não está no escopo hoje: o Cashbarber não está emitindo, e isso precisa de uma decisão à parte.

## Roadmap de produção

Seis fases, sem prazos fixos: cada uma começa quando a anterior já está em uso pela equipe. A ordem segue as prioridades do questionário, ajustadas pelas dependências entre módulos.

| Fase | Módulos e entregas | Pronto quando |
| --- | --- | --- |
| 0. Fundação | Núcleo de dados e contas em nome da Hype; cinco funções e permissões; catálogo configurável; importação da base do Cashbarber; **POPs e checklists**; landing page com Pixel e tag do Google; **escolha do gateway** | Clientes importados, catálogo cadastrado pelo dono e equipe usando os checklists |
| 1. Marketing e vendas | Captura de leads de todos os canais e parcerias; funis de assinantes e avulsos; gasto da Meta e do Google; painel do dono com custo por assinante e conversão do funil | Todo lead novo entra com origem, e o dono vê o custo por assinante de cada canal |
| 2. WhatsApp e automações | Caixa de entrada com WhatsApp e Instagram; IA atendendo com passagem para a recepcionista; atendimento fora do horário; automações de vendas e lembretes; consentimento | Número antigo desligado e nenhuma conversa com cliente fora do sistema |
| 3. Operação (substitui o Cashbarber) | Agenda própria; assinaturas e cobrança no gateway; automações de cobrança; caixa, contas a pagar e a receber, fluxo de caixa e DRE; conciliação; conversões para Meta e Google; exportação para o contador | Cashbarber desligado e assinantes migrados para o novo gateway |
| 4. Equipe e relacionamento | Comissões com o sistema de pote, ranking e metas; app do barbeiro com brief pré-corte; healthscore, fila de risco e automações de retenção; nota pós-atendimento e avaliação no Google; produtos, estoque e recompra; campanhas segmentadas | Comissão quinzenal fechada pelo sistema e brief chegando 10 minutos antes de cada corte |
| 5. App Hype | App web instalável para o cliente: agendar, remarcar, assinar, pagar, histórico, indicação e eventos | Clientes agendando e assinando sem passar pela recepção |

A fase 3 é a mais sensível: agenda, cobrança e financeiro precisam entrar juntos, porque o Cashbarber só pode ser desligado quando os três estiverem funcionando. A migração dos mais de 200 assinantes deve ser planejada como uma campanha, com link de reassinatura, já que cartões salvos normalmente não passam de um gateway para outro.

## Decisões e pendências em aberto

### Decisões

- [ ] Escolher o gateway de cobrança recorrente (fase 0).
- [ ] Definir como a nota fiscal será emitida, já que hoje não está sendo.
- [ ] Confirmar quem cuida de suporte e manutenção depois da consultoria, e como é cobrado.
- [ ] Definir por quanto tempo a Hype guarda dados de ex-funcionários.
- [ ] Confirmar os 5 números do painel propostos no questionário (7.7) e o texto de consentimento (4.10).

### O que o dono precisa enviar

- [ ] Lista completa de mensagens automáticas.
- [ ] Tabela de comissões e regras do sistema de pote.
- [ ] Serviços, planos, limites, descontos e regras de indicação atuais, para o primeiro cadastro do catálogo.
- [ ] Produtos com preço e duração média de uso.
- [ ] Metas dos funis de assinantes e de avulsos.
- [ ] Lista dos POPs que a Hype já tem ou quer ter.
- [ ] Exportação da base de clientes do Cashbarber.

### O que Luis precisa verificar

- [ ] Se Cashbarber e Celcoin têm API ou exportação de clientes, assinaturas e histórico.
- [ ] Opções de gateway com assinatura recorrente, Pix, link de pagamento e webhooks.
