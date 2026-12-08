# Perguntas em aberto

Cada pergunta tem um código (P-xx), quem responde e, quando há, a minha recomendação. Respondida, ela sai daqui e vira uma linha em [decisoes.md](decisoes.md). Já respondidas: P-01 a P-06, P-09, P-19, P-22 e P-40 (D-01 a D-06, D-09 a D-11). Hipótese H-57 descartada (D-13); H-67 confirmada (D-20).

## O que precisa de resposta antes de desenvolver

| Quando | Perguntas | Quem |
|---|---|---|
| Antes da fase 0 | P-20, P-27 (Celcoin), P-38 (n8n), P-44 (endereço), exportação do Cashbarber | Luis |
| Durante a fase 0 | **Tabela do pote** e P-31, P-10 (limites do plano), catálogo atual, P-35 (saldos no Cashbarber), P-41 e P-42 (dados de saúde, menores) | Dono |
| Antes da fase 1 | P-18 (texto de consentimento), P-21, P-24, P-25, P-26, P-28, P-29, P-32, P-34, P-39, P-17 (suporte) | Dono e Luis |
| Antes da fase 1 também | P-43 (revisão trabalhista do Salão-Parceiro), P-45 (metas), P-46 (Robson como barbeiro) | Dono |

As 73 hipóteses em aberto (H-01 a H-76, menos as descartadas) valem até alguém dizer o contrário. Vale uma leitura rápida da lista pelo dono antes da fase 1.

## Lote 2 — bloqueia a fase 1 (operação)

| # | Pergunta | Quem | Recomendação |
|---|---|---|---|
| P-20 | As assinaturas e os cartões atuais na Celcoin estão na conta da Hype ou numa conta do Cashbarber? O SuperApp consegue assumir essas assinaturas pela API, sem recadastro? | Luis (com a Celcoin) | Primeira coisa a perguntar; define se a migração é técnica ou uma campanha de reassinatura |
| P-27 | O que a API da Celcoin oferece: assinatura recorrente, nova tentativa automática (e com que intervalo), Pix recorrente, link de pagamento, webhooks, validade do cartão, dados exigidos (CPF, e-mail)? | Luis (com a Celcoin) | — |
| P-31 | O que o Cashbarber faz hoje para a comissão? Calcula o pote, ou só fornece os números para uma planilha? | Dono | O pote entra na fase 1 de qualquer forma (D-16); a resposta mostra de onde partir para configurar |
| P-10 | Formato dos limites do plano: visitas por mês, serviços incluídos, dias ou horários restritos, outro? | Dono | — |
| P-24 | Na fase 1 ainda não há WhatsApp API. Confirmação de agendamento e avisos de cobrança saem pela recepção, com um botão que abre o WhatsApp com o texto pronto? | Luis | Sim. Nenhuma integração nova; a fase 2 automatiza |
| P-26 | Como o caixa recebe hoje: qual maquininha, Pix em que conta, aceita dinheiro? A maquininha tem extrato exportável ou API para a conciliação? | Dono | — |
| P-28 | O cliente que cancela usa o plano até o fim do mês já pago, ou o cancelamento vale na hora? | Dono | Até o fim do mês pago |
| P-29 | Troca de plano vale na hora (com diferença proporcional) ou na próxima cobrança? | Dono | Na próxima cobrança |
| P-21 | Quando a gerente não está, a atendente também resolve troca de plano, cancelamento e clientes em risco, ou só registra e espera a gerente? | Dono | Só registra, e a gerente tem prazo |
| P-25 | Tolerância de atraso antes de marcar falta? Cancelamento com menos de 1 hora conta como falta? | Dono | 15 minutos; cancelamento fora do prazo conta como falta no healthscore |
| P-46 | Robson trabalha como barbeiro (D-19). Ele recebe comissão pelo pote, entra no ranking e emite nota como os demais parceiros? E, com a marca de sócio, deve ver a comissão dos colegas e as conversas (D-03, D-13), que os outros barbeiros não veem? | Dono | Sim às duas: como barbeiro, segue as regras dos colegas (H-73); como sócio, lê tudo pelo painel, e cada leitura de conversa fica registrada |
| P-32 | A agenda trabalha em intervalos fixos (ex.: de 30 em 30 minutos) ou encaixa pela duração exata dos serviços? | Dono | Intervalos de 15 minutos com a duração do serviço |
| P-34 | Assinatura suspensa vira cancelada depois de quanto tempo sem pagamento? | Dono | 30 dias depois da suspensão, com aviso |
| P-35 | Existem pacotes, créditos, vales ou saldos de clientes no Cashbarber que precisam migrar? | Dono | — |

## Lote 3 — regras das fases seguintes

| # | Pergunta | Quem | Recomendação |
|---|---|---|---|
| P-07 | O estado do cliente (saudável, atenção, risco, inativo) vem dos dias sem visita ou do healthscore? | Dono + Luis | Dias sem visita definem risco e inativo; healthscore só ordena a fila da gerente |
| P-08 | Retomada de lead e oferta pós-visita exigem opt-in de marketing? | Luis | Retomada até 3 dias de um lead que escreveu é comercial; oferta para a base e campanhas exigem opt-in |
| P-30 | O barbeiro pode contestar o fechamento da quinzena no app? Quem responde e em quanto tempo? | Dono | — |
| P-33 | Gorjeta passa pelo sistema? | Dono | — |
| P-12 | O brief mostra o healthscore (número ou faixa) ao barbeiro? | Dono | — |
| P-13 | O barbeiro registra preferências do cliente no app, ou só a atendente? | Dono | — |
| P-14 | Fora do horário, a IA pode agendar sozinha ou só qualifica e deixa para a manhã? | Dono | — |
| P-15 | Por quanto tempo guardar dados de ex-funcionários e conversas? | Dono | — |
| P-16 | Como a nota fiscal da Hype será emitida? Entra no escopo do SuperApp? | Dono + contador | — |
| P-17 | Quem faz suporte e manutenção depois da consultoria? | Dono + Luis | — |
| P-18 | Os 5 números do painel e o texto de consentimento propostos no questionário estão aprovados? | Dono | — |
| P-23 | O sócio (Robson) recebe os mesmos alertas e resumos do dono, ou só consulta? | Dono | — |
| P-36 | Quem monta a escala do plantão da caixa de entrada, e a IA pode atender sozinha quando ninguém está de plantão? | Dono | A gerente monta junto com a grade semanal; a IA atende sempre e a fila espera o próximo plantão |
| P-37 | Qual é a lista de benefícios da indicação e das parcerias ativas hoje? | Dono | — |
| P-38 | O n8n roda na nuvem do n8n ou num servidor próprio, em nome da Hype? | Luis | Nuvem do n8n, se o plano comportar as execuções com o envio em lotes (ADR-003); senão, servidor próprio |
| P-45 | Quais são as metas dos barbeiros (atendimentos, assinaturas vendidas, Head Spa, produtos, nota) e o que acontece ao bater cada uma? | Dono | — |
| P-44 | Endereço do app único: manter pop.hypebarbearia.com (ninguém reinstala) ou mudar uma vez para um endereço neutro, como app.hypebarbearia.com (equipe reinstala e reativa as notificações)? | Luis + dono | Mudar uma vez, na fase 0, enquanto a equipe é pequena e o POP é o único módulo em uso |
| P-39 | Em que formato o contador quer receber o fechamento do mês? | Dono + contador | — |
| P-41 | Alergia ou sensibilidade a produto (dado de saúde) pode ser registrada, por segurança no Head Spa? | Dono + advogado | Sim, num campo próprio, com consentimento específico e fora do brief geral |
| P-42 | A Hype atende menores de idade? Dados de crianças e adolescentes têm regras próprias | Dono | — |
| P-43 | Revisar com advogado trabalhista o que o sistema mostra e controla dos barbeiros parceiros (metas, ranking, checklists, agenda), para não caracterizar vínculo (risco L01) | Dono | Antes da fase 1, porque metas e ranking entram nela (D-16) |

## Hipóteses usadas

| # | Hipótese | Onde |
|---|---|---|
| H-01 | O cliente pode ser lead, avulso e assinante em momentos diferentes, e é sempre o mesmo registro (mesmo telefone) | Glossário |
| H-02 | A atendente vê o financeiro do cliente (status de pagamento, histórico de cobrança) para operar o caixa e a régua | Glossário |
| H-03 | Head Spa é um serviço do catálogo como os outros, com regras próprias de inclusão nos planos | Glossário |
| H-04 | Atendentes não são parceiras MEI; a comissão delas, se houver, é folha e fica fora da nota do Salão-Parceiro | Glossário |
| H-05 | A agência de tráfego não acessa o SuperApp; recebe relatórios do dono | Glossário |
| H-06 | A grade da semana seguinte é publicada até a segunda-feira da semana atual, para cobrir os 7 dias de antecedência; o sistema lembra a gerente no sábado | Processo 01 |
| H-07 | O cliente pode ter mais de um agendamento futuro, em dias diferentes | Processo 01 |
| H-08 | Fora do prazo de 1 hora, só a recepção remarca ou cancela, registrando o motivo | Processo 01 |
| H-09 | Assinante que falta não perde a visita do limite do plano | Processo 01 |
| H-10 | Todo atendimento passa pelo caixa, mesmo o de assinante sem nada a pagar | Processo 02 |
| H-11 | Só a gerente dá desconto fora do catálogo, com motivo | Processo 02 |
| H-12 | Não existe fiado; pagamento pendente vira pendência decidida pela gerente | Processo 02 |
| H-13 | Com o sistema fora do ar, a recepção anota em papel e lança depois com data e hora reais | Processo 02 |
| H-14 | A 1ª mensalidade pode ser paga por cartão ou Pix; a renovação por Pix depende da Celcoin | Processo 03 |
| H-15 | Adesão nos dias 29 a 31 cobra no último dia dos meses mais curtos | Processo 03 |
| H-16 | Tentativas a cada 3 dias; suspensão no 7º dia depois da 1ª falha | Processo 03 |
| H-17 | Em falha de pagamento, o cliente segue atendido como assinante até a suspensão | Processo 03 |
| H-18 | Na reativação, a data de cobrança passa a ser a da regularização | Processo 03 |
| H-19 | Troca de plano vale a partir da próxima cobrança | Processo 03 |
| H-20 | Ao fim da pausa, a cobrança volta na data de retorno | Processo 03 |
| H-21 | A mensalidade pode ser paga no balcão, se a API da Celcoin permitir marcar o mês como pago | Processo 03 |
| H-22 | O fechamento do caixa vira item do checklist de fechamento do POP | Processo 04 |
| H-23 | Há fundo de troco fixo e configurável, fora do faturamento | Processo 04 |
| H-24 | Despesas são lançadas pela gerente e pelo dono, não pela atendente | Processo 04 |
| H-25 | Quinzena publicada não muda; correção entra na quinzena seguinte | Processo 04 |
| H-26 | A virada acontece num dia 1 ou 16, de movimento menor | Processo 05 |
| H-27 | A origem é a do primeiro contato e nunca é sobrescrita | Processo 06 |
| H-28 | Funil de assinantes quando o cliente pergunta por plano ou vem de campanha de assinatura; avulsos nos demais casos | Processo 06 |
| H-29 | Uma oportunidade aberta por cliente de cada vez | Processo 06 |
| H-30 | Lista do que a IA faz sozinha e do que passa para humano | Processo 07 |
| H-31 | A escala do plantão é montada pela gerente junto com a grade semanal | Processo 07 |
| H-32 | Resposta humana atrasada alerta a gerente; se ela é o plantão, alerta o dono | Processo 07 |
| H-33 | Conversa sem mensagem por 24 horas é encerrada sozinha | Processo 07 |
| H-34 | Áudio é transcrito para a IA; se não for possível, vai para o plantão | Processo 07 |
| H-35 | Caso fechado pela gerente reabre se o cliente não agendar no prazo de acompanhamento | Processo 08 |
| H-36 | Prazo de 48 horas úteis para a gerente contatar o cliente em risco | Processo 08 |
| H-37 | Nota 7 ou 8 recebe só agradecimento | Processo 08 |
| H-38 | No máximo um pedido de nota por cliente a cada 7 dias | Processo 08 |
| H-39 | Benefício de indicação só depois da 1ª cobrança aprovada do indicado | Processo 09 |
| H-40 | Benefícios de indicação têm validade | Processo 09 |
| H-41 | Cupom de parceria e indicação não se somam; vale o primeiro registrado | Processo 09 |
| H-42 | Nota de 0 a 6 com causa operacional vira ocorrência do POP | Processo 10 |
| H-43 | O contrato de parceria do barbeiro fica anexado no cadastro | Processo 11 |
| H-44 | Cliente cujo barbeiro preferido saiu recebe sugestão de outro barbeiro, feita pela gerente | Processo 11 |
| H-45 | Os parâmetros do SuperApp ficam numa tabela nova de chave e valor (`parametros`), e não em colunas da `regras` do POP | Domínio e dados |
| H-46 | Na exclusão por LGPD, o cliente é anonimizado e os registros financeiros ficam como "cliente removido" | Domínio e dados |
| H-47 | Falta pode ser desfeita no mesmo dia se o cliente chega atrasado e é atendido | Máquinas de estado |
| H-48 | Link de assinatura não concluído expira depois de um prazo configurável | Máquinas de estado |
| H-49 | Assinatura cancelada não volta: quem retorna faz uma assinatura nova | Máquinas de estado |
| H-50 | Para o barbeiro, assinatura em falha ou pausada aparece como "assinante ativo"; suspensa e cancelada como "avulso" | Máquinas de estado |
| H-51 | Cliente que escreve depois de a conversa ser encerrada reabre a mesma conversa | Máquinas de estado |
| H-52 | Conversa com humano não fecha sozinha; fica na lista de conversas paradas | Máquinas de estado |
| H-53 | Cliente entra no App Hype com login próprio, por telefone, separado do login da equipe | Permissões |
| H-54 | Atendente que substitui a gerente ganha os poderes de gerente só no POP, não em assinatura, caixa e financeiro | Permissões |
| H-55 | A gerente edita só as listas operacionais (motivos, categorias); parâmetros, textos e fluxos são do dono | Permissões |
| H-56 | O barbeiro vê o ranking de todos (posição e indicador), mas não a comissão dos colegas | Permissões |
| H-58 | O barbeiro vê as próprias notas de NPS sem o nome do cliente | Permissões |
| H-59 | O brief só abre para agendamentos do próprio barbeiro, no dia, a partir de 10 minutos antes | Permissões |
| H-60 | Só o dono exporta listas com dados pessoais de clientes | Permissões |
| H-61 | As 9 regras de envio moram numa função do Supabase, chamada tanto pela IA quanto pelo subfluxo do n8n | Integrações |
| H-62 | O painel mostra a qualidade do número do WhatsApp informada pela Meta | Integrações |
| H-63 | Automações de marketing só saem pelo WhatsApp, não pelo Instagram | Integrações |
| H-64 | Conversões são enviadas a Meta e Google para todos os clientes vindos de anúncio, informadas no aviso de privacidade | Integrações |
| H-65 | O banco marca o que deveria ter saído, para detectar falha do n8n | Integrações |
| H-66 | O projeto Supabase de teste passa para um plano que não pausa | Arquitetura |
| H-68 | Cliente sem interação por 5 anos é anonimizado | Riscos e LGPD |
| H-69 | Texto das conversas é guardado por 2 anos e mídias por 90 dias | Riscos e LGPD |
| H-71 | "Possibilidades" é uma simulação de quanto o barbeiro recebe se fizer mais atendimentos, vendas ou Head Spa até o fim da quinzena | Processo 04 |
| H-72 | Horário não confirmado só é liberado depois de tentativa de contato registrada, ou sem resposta até um prazo antes do horário | Processo 01 |
| H-73 | Robson, como barbeiro, recebe comissão pelo pote, entra no ranking e emite nota como os demais parceiros | Permissões |
| H-74 | A contagem do estoque é lançada pela atendente ou pela gerente, a gerente aprova, e o sistema lembra da contagem uma vez por mês (`{inventario_lembrete_dias}`) | Backlog |
| H-75 | A cópia mensal vai para o Google Drive da conta da Hype, num arquivo protegido por senha, e cada cópia é guardada por 12 meses (`{copia_mensal_guarda_meses}`) | Arquitetura |
| H-76 | Se o barbeiro esquecer de registrar no app, a atendente lança pelo que ele contou no balcão, e a comanda fica marcada "sem registro do barbeiro" | Processo 02 |
