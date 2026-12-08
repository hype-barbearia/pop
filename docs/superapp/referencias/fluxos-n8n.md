# Hype SuperApp — Fluxos de automação no n8n

Dec 7, 2026 · @Luis Siqueira

Todo contato automático da Hype com o cliente nasce de um evento no núcleo de dados, passa por um roteador no n8n e sai por um único subfluxo de envio que aplica as regras de consentimento, horário e frequência. A conversa ao vivo com a IA não passa pelo n8n: ela roda no Supabase com a Claude API. O n8n cuida do que a Hype inicia ou agenda.

## Arquitetura

&#91;embedded content: caminho de um evento até o cliente · 3 gatilhos, 4 áreas, 1 saída\]

Três tipos de gatilho chegam a um roteador, que entrega o caso ao fluxo da área. Cada fluxo termina numa mensagem, que passa pelo subfluxo Enviar WhatsApp, ou numa tarefa para a equipe no painel.

## Regras de envio

Nenhum fluxo chama a API do WhatsApp direto. Todos usam o subfluxo **Enviar WhatsApp**, que aplica as regras abaixo na ordem. Assim uma regra muda num lugar só, e nenhum cliente recebe mensagem duplicada, fora de hora ou sem consentimento.

1. **Deduplicação:** cada envio tem uma chave única (fluxo + cliente + referência, como o ID do agendamento). Chave repetida não envia.
2. **Consentimento:** mensagem de marketing só vai para quem aceitou. Quem respondeu "SAIR" não recebe mais marketing; mensagens de utilidade (confirmação, lembrete, cobrança) continuam.
3. **Conversa humana aberta:** se o cliente está conversando com a recepcionista, envios automáticos de marketing e CS ficam em espera até a conversa fechar.
4. **Horário de silêncio:** marketing e CS só saem dentro de uma janela configurável (sugestão: 9h às 20h, segunda a sábado). O que cai fora espera o próximo horário permitido. Lembretes e cobrança seguem o horário do próprio evento.
5. **Limite de frequência:** no máximo uma mensagem de marketing por cliente por semana (configurável). Se dois fluxos disputarem o mesmo cliente, vale a prioridade: cobrança, comercial, CS, marketing.
6. **Situação do cliente:** assinante suspenso não recebe campanhas, só a régua de cobrança; cliente cancelado só recebe reativação.
7. **Janela de 24 horas:** se o cliente escreveu nas últimas 24 horas, vai texto livre; se não, vai o modelo aprovado correspondente.
8. **Envio e registro:** a mensagem sai pela API, e o envio entra na linha do tempo do cliente com o fluxo de origem, o modelo, a categoria (utilidade ou marketing) e o custo estimado.
9. **Falha:** até três novas tentativas; depois, o envio vai para uma fila de erros e a gerente recebe um alerta no painel.

Toda resposta do cliente a uma mensagem automática cai na caixa de entrada, onde a IA continua a conversa e passa para a recepcionista quando precisa.

## Fluxos de marketing

O marketing tem dois papéis: alimentar Meta e Google com dados reais de venda, para as campanhas otimizarem por assinante, e falar com segmentos da base no momento certo.

| # | Gatilho | Condição | Ação | Categoria |
| --- | --- | --- | --- | --- |
| M1 | Lead novo entra no núcleo | Veio de anúncio ou parceria | Grava canal, campanha, criativo ou cupom; envia evento de lead para a API de Conversões da Meta ou para o Google | Interno |
| M2 | Agendou, compareceu, assinou ou comprou avulso | Cliente tem origem de campanha | Envia a conversão correspondente para Meta e Google, com valor | Interno |
| M3 | Varredura diária às 6h | — | Busca gasto, cliques e resultados do dia anterior na Meta e no Google e grava no módulo de marketing | Interno |
| M4 | Campanha segmentada criada no painel | Público definido (ex.: assinantes que nunca fizeram Head Spa) | Envia o modelo da campanha, respeitando consentimento e limite semanal; marca quem respondeu e quem converteu | Marketing |
| M5 | Data comercial ou evento da casa cadastrado (Dia dos Pais, jogo, campeonato) | Cliente aceitou marketing | Convite com oferta ou confirmação de presença | Marketing |
| M6 | Cliente com healthscore saudável há 30 dias | Nunca recebeu convite de indicação, ou recebeu há mais de 90 dias | Convite para indicar com link pessoal e o benefício vigente | Marketing |
| M7 | Indicado assina | Veio pelo link de um cliente | Agradece o indicador, libera o benefício e avisa a recepção | Utilidade |
| M8 | Lead chega com cupom de parceria | Parceria ativa | Mensagem de boas-vindas da parceria (ex.: Mackenzie, Jiu-Jitsu) com a condição especial | Utilidade |

## Fluxos comerciais

Os fluxos comerciais cobrem do lead que esfriou até a boas-vindas do novo assinante. Os lembretes são de utilidade e não contam no limite semanal de marketing.

| # | Gatilho | Condição | Ação | Categoria |
| --- | --- | --- | --- | --- |
| C1 | Lead sem resposta | 1 dia depois da última mensagem da Hype | Retomada com dois horários livres do dia seguinte | Marketing |
| C2 | Lead sem resposta | 3 dias depois | Última retomada; sem resposta, o lead vai para Perdido com motivo "sem resposta" | Marketing |
| C3 | Conversa qualificada sem agendamento | 24 horas sem marcar | Envia dois horários do barbeiro escolhido ou do primeiro livre | Utilidade |
| C4 | Agendamento criado | — | Confirmação com barbeiro, serviço, data, endereço e botões Confirmar e Remarcar | Utilidade |
| C5 | 24 horas antes do horário | Agendamento ativo | Lembrete com botões Confirmar e Remarcar | Utilidade |
| C6 | 3 horas antes do horário | Não confirmou o lembrete | Tarefa para a recepcionista ligar ou escrever; o horário pode ser liberado para encaixe | Interno |
| C7 | Falta registrada | — | Mensagem para remarcar; a falta entra no healthscore | Utilidade |
| C8 | Primeira visita de avulso concluída | Dia seguinte, no horário permitido | Agradecimento e apresentação do plano de assinatura | Marketing |
| C9 | Avulso com 2 ou mais visitas em 60 dias | Não recebeu oferta de plano nos últimos 30 dias | Oferta de assinatura mostrando quanto ele teria pago no plano | Marketing |
| C10 | Link de assinatura aberto e não concluído | 1 hora e 24 horas depois | Retomada com o link e oferta de ajuda da recepcionista | Utilidade |
| C11 | Assinatura confirmada | — | Boas-vindas: benefícios do plano, como agendar, App Hype e consentimento para novidades | Utilidade |

## Fluxos financeiros

Os fluxos financeiros seguem a régua definida no questionário: a barbearia é avisada na primeira falha e o plano é suspenso na terceira. Os gatilhos vêm dos webhooks do gateway.

| # | Gatilho | Condição | Ação | Categoria |
| --- | --- | --- | --- | --- |
| F1 | Pagamento aprovado | — | Lança a receita, alimenta o pote de comissão e envia o comprovante ao cliente | Utilidade |
| F2 | 1ª falha de cobrança | Assinatura ativa | Alerta para a gerente no painel; mensagem ao cliente com link para atualizar o cartão ou pagar por Pix | Utilidade |
| F3 | 2ª falha de cobrança | Ainda não pago | Novo aviso ao cliente e tarefa para a recepcionista entrar em contato | Utilidade |
| F4 | 3ª falha de cobrança | Ainda não pago | Suspende o plano; avisa o cliente com o link de pagamento; o cliente passa a agendar como avulso; o caso entra na fila de CS | Utilidade |
| F5 | Pagamento regularizado | Plano suspenso | Reativa o plano e confirma ao cliente | Utilidade |
| F6 | Cartão perto de vencer | Gateway informa a validade | Pede atualização do cartão antes da próxima cobrança | Utilidade |
| F7 | Cliente pede cancelamento ou troca de plano | Pelo App Hype ou pela conversa | Encaminha para a gerente, registra o motivo obrigatório e sugere a oferta de retenção configurada | Interno |
| F8 | Cancelamento confirmado | — | Encerra a cobrança, confirma ao cliente e agenda a reativação para 60 dias depois | Utilidade |
| F9 | Fechamento do caixa do dia | — | Resumo para o dono e a gerente: faturamento por tipo, assinaturas novas, falhas e cancelamentos | Interno |
| F10 | Conciliação diária | Divergência entre gateway e lançamentos | Alerta para a gerente com os itens que não bateram | Interno |
| F11 | Fechamento quinzenal | — | Calcula comissões pelo sistema de pote e publica no app do barbeiro e no painel | Interno |

## Fluxos de CS e relacionamento

Os fluxos de CS usam os prazos de risco do questionário e a nota pós-atendimento. Cada um termina numa ação automática ou numa tarefa para a atendente.

| # | Gatilho | Condição | Ação | Categoria |
| --- | --- | --- | --- | --- |
| S1 | 2 horas depois do atendimento | — | Pede uma nota de 0 a 10 | Utilidade |
| S2 | Nota 9 ou 10 | — | Agradece e convida para avaliar no Google | Utilidade |
| S3 | Nota de 0 a 6 | — | Agradece, avisa que a gerente vai entrar em contato e cria a tarefa para ela | Utilidade |
| S4 | Assinante sem visita há 15 dias | Sem agendamento futuro | Mensagem com dois horários do barbeiro preferido | Marketing |
| S5 | Assinante sem visita há 22 dias | S4 sem resposta | Tarefa para a atendente falar com o cliente | Interno |
| S6 | Avulso sem visita há 1 mês | — | Mensagem de retorno com horários livres | Marketing |
| S7 | Avulso sem visita há 2 meses | Passa a inativo | Oferta de reativação configurada pelo dono | Marketing |
| S8 | Healthscore cai de faixa | Saudável para atenção, ou atenção para risco | Aplica o playbook da faixa: gatilho automático em atenção, tarefa para a atendente em risco | Interno |
| S9 | Produto comprado chega ao fim da duração média | — | Aviso de recompra; o produto também aparece no brief do barbeiro | Marketing |
| S10 | Aniversário do cliente | Data cadastrada | Parabéns com o mimo configurado | Marketing |
| S11 | Marco do cliente | 6 meses de assinatura, 10ª visita ou outro marco configurado | Agradecimento e benefício | Marketing |
| S12 | Cliente escreve "SAIR" | — | Remove o consentimento de marketing e confirma | Utilidade |
| S13 | Pedido de acesso ou exclusão de dados | Pela conversa ou no balcão | Tarefa para o dono, que responde pela LGPD | Interno |

## Varreduras agendadas

Alguns fluxos não nascem de um evento, e sim de uma passagem pela base em horário fixo. São poucas varreduras, cada uma alimentando vários fluxos.

| Quando | Varredura | Fluxos que alimenta |
| --- | --- | --- |
| A cada 15 minutos | Agendamentos nas próximas 24 horas e 3 horas; links de assinatura abertos | C5, C6, C10 |
| A cada hora | Atendimentos concluídos há 2 horas; leads sem resposta | S1, C1, C2, C3 |
| Todo dia, 6h | Gasto e resultados de Meta e Google; conciliação com o gateway | M3, F10 |
| Todo dia, 8h | Recência de visitas, healthscore, aniversários, recompra, marcos, avulsos recorrentes, convites de indicação, cartões perto de vencer | S4 a S11, C8, C9, M6, F6 |
| Todo dia, no fechamento | Caixa do dia | F9 |
| Dias 15 e último do mês | Comissões da quinzena | F11 |

As mensagens geradas pela varredura das 8h não saem todas de uma vez: entram numa fila e são distribuídas ao longo da janela permitida, para não lotar a caixa de entrada da recepcionista com respostas no mesmo minuto.

## Configurações e decisões em aberto

Prazos, textos e ofertas ficam numa tabela de regras que o dono edita no painel, sem mexer no n8n. Cada fluxo lê a regra no momento em que roda.

| Configuração | Valor inicial sugerido |
| --- | --- |
| Liga ou desliga cada fluxo | Todos ligados, exceto campanhas (M4, M5) até haver consentimento coletado |
| Janela de envio de marketing e CS | 9h às 20h, segunda a sábado |
| Limite de marketing por cliente | 1 mensagem por semana |
| Prazos de risco | Assinante: 15 dias; avulso: 1 mês em risco, 2 meses inativo |
| Retomada de lead | 1 dia e 3 dias |
| Lembretes | 24 horas e 3 horas antes |
| Nota pós-atendimento | 2 horas depois; Google para 9 e 10; gerente para 0 a 6 |
| Ofertas | Retenção, reativação, aniversário, marcos e indicação: definidas pelo dono |
| Textos | Um modelo aprovado pela Meta por mensagem, com versão de texto livre para dentro da janela de 24 horas |

### Decisões em aberto

- [ ] Dono: aprovar ou ajustar os valores iniciais acima.
- [ ] Dono: enviar a lista completa de mensagens automáticas, para cruzar com este catálogo.
- [ ] Dono: definir as ofertas de retenção, reativação, aniversário e marcos.
- [ ] Luis: submeter os modelos à aprovação da Meta antes de ligar cada fluxo.
- [ ] Luis: definir se o envio de eventos do Supabase para o n8n será por webhook do banco ou por tabela de saída lida a cada minuto.
