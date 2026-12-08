# Glossário e atores (etapa 2)

7/12/2026. Os termos abaixo são os que o sistema, as telas e as mensagens usam. Quando um termo do POP já existe no banco, ele é mantido.

## 1. Glossário

### Cliente e jornada

| Termo | Definição |
|---|---|
| **Cliente** | Qualquer pessoa que já falou com a Hype ou foi atendida. Identificada pelo **telefone**, que é único. É sempre o mesmo registro, seja lead, avulso ou assinante `[HIPÓTESE H-01]` |
| **Lead** | Cliente que ainda não comprou nada: chegou por anúncio, DM, formulário, landing page, parceria ou indicação |
| **Avulso** | Cliente que paga cada atendimento, sem plano. Em risco após 1 mês sem visita; inativo após 2 meses |
| **Assinante** | Cliente com assinatura **ativa**. Em risco após 15 dias sem visita. Para o barbeiro, só aparece "assinante ativo" ou "avulso" |
| **Linha do tempo** | Lista, em ordem, de tudo o que aconteceu com o cliente. Cada item é um **evento** |
| **Evento** | Um fato registrado uma vez e lido por todos os módulos: anúncio, mensagem, agendamento, visita, pagamento, compra, nota, cancelamento, envio automático |
| **Origem** | De onde o cliente veio: canal, campanha, criativo, parceria, cupom ou indicador. Gravada na primeira entrada e nunca sobrescrita |
| **Ficha do cliente** | Tela com dados, origem, preferências, consentimento, linha do tempo e situação. Aparece ao lado do chat |
| **Preferências** | O que o barbeiro precisa saber: máquina, acabamento, produto, assunto de conversa, time de futebol, profissão e campos livres que o dono criar |
| **Campos editáveis** | Campos da ficha criados pelo dono, sem mudar o sistema |

### Catálogo

| Termo | Definição |
|---|---|
| **Catálogo** | Tudo o que a Hype vende e as regras de venda, editado pelo dono: serviços, planos, produtos, descontos, ofertas, indicação |
| **Serviço** | O que o barbeiro faz na cadeira, com duração e preço (corte, barba, combos) |
| **Head Spa** | Serviço exclusivo da Hype; entra no catálogo como serviço, com regras próprias de inclusão nos planos `[HIPÓTESE H-03]` |
| **Produto** | Item vendido no caixa, com preço, estoque e **duração média de uso** (base do aviso de recompra) |
| **Plano** | Assinatura mensal com preço e **limites** (dias da semana cobertos e serviços incluídos, D-21; sem teto de visitas, D-44) |
| **Desconto** | Redução de preço com regra (parceria, cupom, indicação) |
| **Oferta** | Condição configurada para uma situação: retenção, reativação, aniversário, marco, indicação, oferta na cadeira |
| **Parceria** | Acordo com uma organização (Mackenzie, Jiu-Jitsu) com cupom ou link próprio e condição especial |
| **Cupom** | Código que identifica a parceria ou campanha e aplica a condição |
| **Indicação** | Cliente traz outro pelo link pessoal. **Indicador** é quem indica; **indicado** é quem chega. O benefício vale quando o indicado assina |

### Vendas e marketing

| Termo | Definição |
|---|---|
| **Funil** | Sequência de etapas até a conversão. Há dois: **assinantes** e **avulsos** |
| **Oportunidade** | A entrada de um cliente num funil, com etapa, responsável e motivo de perda |
| **Etapa** | Ponto do funil (ex.: novo, em conversa, agendou, compareceu, converteu, perdido). Lista final na etapa 3 |
| **Motivo de perda** | Por que a oportunidade não converteu (ex.: sem resposta, preço) |
| **Conversão** | Assinatura, contada quando o cliente vincula os dados de cobrança (D-11), ou compra avulsa paga |
| **Custo por assinante** | Gasto de mídia de um canal ou campanha ÷ assinantes que ele trouxe |
| **Público** | Grupo da base filtrado para uma campanha (ex.: assinantes que nunca fizeram Head Spa) |
| **Campanha segmentada** | Envio de um modelo para um público, só para quem deu consentimento |

### Agenda e atendimento

| Termo | Definição |
|---|---|
| **Agenda** | Horários de cada barbeiro: grade semanal, folgas, intervalos e agendamentos |
| **Grade semanal** | Horário de trabalho de cada barbeiro na semana; muda toda semana |
| **Agendamento** | Horário marcado de um cliente com um barbeiro para um ou mais serviços. Até 7 dias de antecedência |
| **Remarcação** | Troca de horário de um agendamento; permitida até 1 hora antes |
| **Cancelamento de agendamento** | Desmarcar; permitido até 1 hora antes. Diferente de cancelar a assinatura |
| **Encaixe** | Atendimento sem hora marcada, registrado pela recepção |
| **Falta** | Cliente agendado que não veio. Entra no healthscore |
| **Atendimento** (ou visita) | O serviço feito na cadeira. Concluído quando registrado no caixa |
| **Brief pré-corte** | Resumo do cliente no celular do barbeiro, 10 minutos antes do horário |

### WhatsApp e automações

| Termo | Definição |
|---|---|
| **Caixa de entrada** | Tela única com as conversas do WhatsApp (API oficial) e do Instagram DM |
| **Conversa** | Troca de mensagens com um cliente num canal, com status e responsável |
| **IA de atendimento** | Atende por padrão, com a Claude API, e passa a conversa para o plantão quando precisa |
| **Plantão da caixa de entrada** | Quem recebe as conversas da IA naquele momento: a gerente, ou uma atendente quando ela não está (D-04). É um papel, não uma função |
| **Passagem para humano** | A IA entrega a conversa ao plantão, com resumo e motivo |
| **Janela de 24 horas** | Regra da Meta: até 24 h depois da última mensagem do cliente vale texto livre; depois, só modelo aprovado |
| **Modelo aprovado** | Texto pré-aprovado pela Meta, nas categorias **utilidade** ou **marketing** |
| **Mensagem de utilidade** | Confirmação, lembrete, cobrança, comprovante. Não exige opt-in de marketing |
| **Mensagem de marketing** | Oferta, campanha, convite, reativação. Exige consentimento; no máximo 1 por semana por cliente |
| **Consentimento** (opt-in) | Aceite do cliente para receber relacionamento e ofertas, com data, canal e texto aceito |
| **SAIR** | Palavra que o cliente envia para retirar o consentimento de marketing |
| **Fluxo** | Automação no n8n com gatilho, condição e ação (códigos M, C, F, S) |
| **Enviar WhatsApp** | O único subfluxo que envia mensagens, aplicando deduplicação, consentimento, silêncio, limite e janela |
| **Varredura** | Passagem agendada pela base que dispara vários fluxos (a cada 15 min, de hora em hora, diária) |
| **Horário de silêncio** | Fora da janela de envio (sugestão: 9h às 20h, segunda a sábado), marketing e CS esperam |

### Cobrança e financeiro

| Termo | Definição |
|---|---|
| **Gateway** | Celcoin (D-06): cobra a assinatura recorrente, Pix, cartão e link de pagamento |
| **Assinatura** | Vínculo do cliente a um plano, cobrado na **data de adesão** todo mês. Estados: ativa, suspensa, cancelada |
| **Régua de cobrança** | Sequência após falha: 1ª falha avisa a gerente e o cliente; 2ª cria tarefa; 3ª suspende |
| **Suspensão** | Plano parado após a 3ª falha; o cliente passa a agendar como avulso |
| **Reativação** | Volta da assinatura suspensa (pagamento regularizado) ou do cliente cancelado/inativo |
| **Pausa** | Parada temporária pedida pelo cliente; só por ajuste manual |
| **Caixa** | Registro de toda venda do dia, feito pela atendente: serviço, produto, mensalidade |
| **Fechamento de caixa** | Conferência do dia: o que foi registrado × o que entrou por meio de pagamento |
| **Conciliação** | Comparação diária entre o que a Celcoin diz que entrou e os lançamentos do sistema |
| **Contas a pagar e a receber** | Despesas e entradas futuras, com vencimento |
| **DRE** | Demonstrativo de resultado do mês |
| **Quinzena** | Período de comissão: dia 1 a 15 e dia 16 ao fim do mês |
| **Pote** | Regra de divisão da receita entre barbeiros na quinzena, com várias variáveis (a detalhar). Inclui a receita das assinaturas |
| **Comissão** | O que cada barbeiro recebe na quinzena, calculado pelo pote |
| **Salão-Parceiro** | Regime da Lei 13.352/2016: o barbeiro é parceiro MEI, não empregado, e recebe a **cota-parte** |
| **Nota do parceiro** | NFS-e quinzenal que o barbeiro emite para a Hype com o valor da comissão; o valor sai do fechamento (D-08) |
| **Ranking e metas** | O que o barbeiro vê do próprio desempenho e do dos colegas |

### Saúde do cliente (CS)

| Termo | Definição |
|---|---|
| **Healthscore** | Nota de 0 a 100 do cliente (frequência, recência, pagamento, cross-sell, satisfação, engajamento) |
| **Situação do cliente** | Saudável, atenção, risco, inativo ou cancelado. Qual regra define cada uma está em aberto (P-07) |
| **Em risco** | Assinante 15 dias sem visita; avulso 1 mês sem visita |
| **Inativo** | Avulso 2 meses sem visita |
| **Fila de risco** | Lista de clientes em risco para a gerente contatar (D-07) |
| **Playbook** | O que fazer em cada situação |
| **Nota pós-atendimento** | Nota de 0 a 10, pedida 2 horas depois. 9 e 10 recebem convite para avaliar no Google; 0 a 6 geram tarefa para a gerente |
| **Marco** | Data comemorada (6 meses de assinatura, 10ª visita) com agradecimento e benefício |
| **Recompra** | Aviso quando o produto comprado chega ao fim da duração média |

### Operação (POP, já existente)

| Termo | Definição |
|---|---|
| **POP** | Procedimento escrito, com versão e termo de ciência |
| **Rotina e checklist** | A parte do POP que precisa de prova, com janela de horário, responsável e itens |
| **Execução** | O registro do checklist no dia |
| **Conferência** | A gerente aprova, ressalva ou pede para refazer |
| **Ronda** | Avaliação surpresa da gerente, conforme ou não conforme |
| **Ocorrência** | Tudo o que saiu do padrão, com responsável e prazo |
| **Regras** | Parâmetros que o dono edita no painel sem mexer no código (prazos, textos, liga/desliga). Já existe no POP (`regras`, `config_textos`) e passa a valer para todo o SuperApp |

## 2. Atores

### Pessoas

| Ator | Quem é hoje | Interface | Papel no sistema |
|---|---|---|---|
| **Dono** | Victor (CEO) | Painel | Responde pela gestão inteira (D-19). Edita tudo: catálogo, regras, ofertas, permissões, equipe. Responde pela LGPD. Recebe resumos e alertas |
| **Sócio** | Robson | App do barbeiro + painel | Não é uma função, é uma marca: Robson é sócio na participação nos lucros e trabalha como barbeiro (D-19). Como barbeiro, segue as regras dos colegas (D-32), mas recebe como pró-labore da ME, sem NFS-e (D-62); a marca dá leitura de tudo pelo painel, sem alterar (D-03, D-13) |
| **Consultor** | Luis (o antigo acesso DEV, D-12) | Painel | Lê tudo, inclusive conversas; ferramentas técnicas (ver como, diagnóstico); testa cada versão; não opera |
| **Gerente** | Jessica (hoje também recepcionista) | Painel + celular | Plantão principal da caixa de entrada; troca de plano e cancelamento; fila de risco e notas baixas; alertas de cobrança e conciliação; POP (conferência, rondas, ocorrências) |
| **Atendente** | 2 pessoas | Painel (balcão) + celular | Caixa (toda venda), agenda e encaixes, vendas e funis; plantão da caixa de entrada na ausência da gerente; faz Head Spa e lavagem de cabelo quando a massagista não pode (D-54, [processo 12](02-processos/12-venda-do-spa.md)); tarefas de cobrança; checklists do POP. Vê o financeiro do cliente `[HIPÓTESE H-02]` |
| **Massagista** | 1 pessoa, PJ | App do barbeiro | Faz Head Spa e massagens, com prioridade em tudo do SPA; lava cabelo; registra o que fez, como o barbeiro (D-54, [processo 12](02-processos/12-venda-do-spa.md)) |
| **Barbeiro** | 5 parceiros MEI (um deles é o Robson) | App do barbeiro | Agenda do dia, registro do que fez e do que o cliente quer levar (D-18), brief, ofertas para consulta, ranking, metas, comissão, nota do parceiro, POPs. Não conversa com clientes, não vê telefone nem status de pagamento, não exporta |
| **Cliente** | 780 na base do Cashbarber, 139 assinantes ativos (dez/2026) | WhatsApp, Instagram, App Hype, landing page | Conversa, agenda, assina, paga, avalia, indica, confirma presença em eventos |
| **Indicador** | Cliente que indica | App Hype + WhatsApp | Compartilha o link pessoal e recebe o benefício |
| **Agência de tráfego** | Externa | Nenhuma: recebe relatórios do dono `[HIPÓTESE H-05]` | Cria campanhas na Meta e no Google |
| **Contador** | Externo | Nenhuma: recebe exportações | Fechamento contábil |
| **Parceiro comercial** | Mackenzie, Jiu-Jitsu e outros | Nenhuma | Divulga o cupom ou link |

Atendentes não são parceiros MEI; se tiverem comissão, ela é folha e fica fora da nota do Salão-Parceiro `[HIPÓTESE H-04]`.

### Sistemas

| Ator | Papel |
|---|---|
| **Supabase** | Banco único, login, regras de acesso, funções, Edge Functions, arquivos. Recebe os webhooks que precisam de resposta imediata (WhatsApp, Instagram, Celcoin) |
| **IA de atendimento** (Claude API) | Conversa ao vivo, resumo da conversa, oferta sugerida no brief. Roda no Supabase |
| **n8n** | Fluxos que a Hype inicia ou agenda, varreduras, integração diária com Meta e Google |
| **Celcoin** | Cobrança recorrente, Pix, cartão, link; avisa pagamento, falha e cancelamento |
| **WhatsApp Cloud API e Instagram** | Mensagens de entrada e saída; origem dos anúncios de clique para WhatsApp |
| **Meta Ads e Google Ads** | Gasto por campanha; recebem as conversões |
| **Google (perfil da empresa)** | Destino do convite de avaliação |
| **Web Push** | Notificações no celular da equipe (já usado pelo POP) |

## 3. Quem faz o quê

R = executa · A = aprova ou responde pelo resultado · I = é informado · S = sistema faz sozinho

| Atividade | Dono | Sócio | Gerente | Atendente | Barbeiro | IA / n8n |
|---|---|---|---|---|---|---|
| Configurar catálogo, ofertas e regras | R A | I | | | | |
| Atender conversa nova | | | R (plantão) | R (plantão) | | S primeiro |
| Agendar, remarcar, encaixar | | | R | R | | S (quando permitido) |
| Registrar no app o que fez e o que o cliente quer levar | | | I | I | R | |
| Registrar venda no caixa | | | R | R | | |
| Assinar no balcão | | | R | R | | |
| Fechar o caixa do dia | I | I | A | R | | S resumo |
| Régua de cobrança | I | | A (alertas) | R (2ª falha) | | S envios |
| Troca de plano e cancelamento | I | | R A | registra o pedido (D-28) | | S encaminha |
| Contato com cliente em risco | I | | R | | | S fila |
| Nota baixa (0 a 6) | I | | R | | | S tarefa |
| Atender na cadeira e ler o brief | | | | | R | S brief |
| Ofertar plano, Head Spa, produto | | | | R (venda) | R (oferta) | S sugestão |
| Fechamento quinzenal de comissão | A | I | R (confere) | | I | S cálculo |
| Nota fiscal do parceiro | | | R (confere) | | R (emite) | S valor |
| Conciliação com a Celcoin | I | | R | | | S diária |
| Campanhas segmentadas | R A | I | | | | S envio |
| Pedido LGPD | R A | | | registra | | S tarefa |
| Checklists e POPs | A (edita POP) | I | R (confere) | R | R | S lembretes |
| Entrada e saída de funcionário | R A | I | R | | | |
