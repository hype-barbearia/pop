# Hype — CRM, Tráfego e CS: Plano de Implementação

2026-12-04 · @Luis Siqueira

## Visão e princípio

A versão final rastreia cada cliente da Hype desde a campanha que o trouxe até o healthscore de retenção. Para ter resultado imediato, o sistema é construído em quatro camadas, e cada uma reaproveita os dados da anterior:

1. Processo: canais definidos, código de origem em toda conversa, funis e mensagens padrão.
2. App CRM simples feito no Claude: registro de leads, pipeline e painel num app leve, já com o banco do sistema final, alimentado por n8n com os dados de mídia.
3. CRM de vendas próprio: pipeline, integração com Meta e Google, automações de WhatsApp.
4. App Hype + CRM de CS: jornada do cliente no app e healthscore automático.

Regra de ouro: nenhuma conversa nova fica sem origem. Com R$ 2.000/mês de verba, a métrica que decide onde investir é o custo por assinatura por canal, e ela só existe se a origem for registrada no primeiro contato.

Segunda regra: o app da camada 2 já nasce com o banco e o modelo de dados completos (seção Modelo de dados). As camadas seguintes só acrescentam telas e integrações ao mesmo app, sem migração.

## Jornada do cliente

A jornada tem oito etapas, cada uma com uma métrica. A Fase 1 já mede da etapa Lead até Assinou; a Fase 3 completa Ativo e Retido com o healthscore.

A linha de cima é responsabilidade do marketing (campanhas e conteúdo); a de baixo, do atendimento, dos barbeiros e do gerente. O destaque em Assinou marca a métrica que decide onde investir a verba.

## Fase 1 — Curto prazo

A Fase 1 mostra quantos leads, agendamentos e assinaturas cada canal gera, e quanto custou cada um. Roda com WhatsApp Business, um app CRM simples feito no Claude e n8n.

### Passo 1 — Definir os canais de aquisição e como identificar cada um

| Canal | Tipo | Como a origem é capturada |
|---|---|---|
| Instagram Ads (Meta) | Pago | Mensagem pré-preenchida no WhatsApp com código: [IG-HS] Head Spa, [IG-CB] Corte e Barba |
| Google Ads | Pago | Link wa.me exclusivo com código [GG] + UTM na landing page |
| Instagram orgânico (bio, posts, stories) | Orgânico | Link da bio com código [IG-ORG]; DM marcada pelo atendente |
| Perfil da empresa no Google (Maps) | Orgânico | Botão de WhatsApp com código [MAPS] |
| Indicação de cliente | Relacionamento | Pergunta “quem te indicou?” + nome do indicador no registro |
| Parcerias (Mackenzie, Jiu-Jitsu Rilion Grace) | Parceria | Cupom por parceria (ex.: MACK, RGE) |
| Fachada / passante | Orgânico | Registro manual no balcão: “passou na frente” |
| Eventos na Hype (FIFA, jogos) | Relacionamento | Lista de presença com telefone |

Quando a mensagem chega sem código, o atendente pergunta “Como você conheceu a Hype?” antes de qualquer outra coisa.

### Passo 2 — Montar o App CRM Hype

- O que é: um app web simples feito no Claude, com login para a equipe, que abre no celular do atendente e no computador do balcão. Os dados ficam num banco Supabase, para o n8n gravar a mídia e para o mesmo app crescer até o CRM completo.
- Telas: Novo lead (telefone, nome, origem e serviço de interesse, preenchidos em segundos), Pipeline em colunas por etapa, Ficha do cliente, Registrar visita ou assinatura e Painel.
- Etapas do pipeline: Novo lead · Em conversa · Agendado · Compareceu · Assinante · Avulso · Perdido (com motivo). As etiquetas do WhatsApp Business espelham as mesmas etapas, para o atendente se orientar na conversa.
- Tabelas: Contatos, Oportunidades, Visitas, Assinaturas e Mídia diária (campos na seção Modelo de dados). O telefone é a chave única de cada cliente.
- Origem obrigatória: o app não salva lead sem canal de origem; os códigos (ex.: IG-HS) aparecem como lista de escolha.
- Regra operacional: lead registrado no app no primeiro contato. Sem origem, não conta.

### Passo 3 — Automação do tráfego para o CRM (n8n)

1. Mídia diária: um fluxo agendado busca às 7h o gasto, as impressões, os cliques e as conversas iniciadas de cada campanha na API de Marketing da Meta e na API do Google Ads, e grava uma linha por campanha na tabela Mídia diária do app.
2. Leads de formulário: se alguma campanha usar formulário instantâneo da Meta, um webhook grava o lead direto no app, já com campanha e criativo.
3. Painel semanal: a tela de Painel do app cruza Mídia diária com Contatos e Assinaturas pelo código de origem e calcula custo por lead, custo por agendamento e custo por assinatura de cada canal.

As conversas que entram pelo WhatsApp (clique no anúncio) não chegam por API nesta fase. Elas dependem do código na mensagem pré-preenchida e do registro feito pelo atendente; a captura automática vem na Fase 2, com a API oficial do WhatsApp.

### Passo 4 — Rotina de leitura

Reunião de 15 minutos toda segunda com o dono: leads por canal, taxa de agendamento, comparecimento, conversões e custo por assinatura. As metas de cada etapa são definidas depois de um primeiro ciclo de dados reais (linha de base).

## Funis e mensagens padrão

São três funis com a mesma espinha (contato → agendamento → visita → conversão) e mensagens prontas para cada etapa. Os campos entre colchetes são preenchidos pelo atendente; ofertas e preços seguem a tabela definida na frente de precificação.

Padrão de atendimento para os três: responder em até 5 minutos no horário de funcionamento, sempre oferecer dois horários concretos em vez de perguntar "qual horário fica bom?", e registrar a etapa na etiqueta e na planilha.

### Funil 1 — Tráfego pago

1. Anúncio (Head Spa "Quarta, 15h" ou Corte e Barba "No caminho do seu dia") → clique para WhatsApp com mensagem pré-preenchida e código.
2. Primeira resposta → qualificação (serviço e melhor dia).
3. Oferta de dois horários → agendamento confirmado.
4. Lembrete no dia anterior.
5. Visita: o barbeiro apresenta a assinatura no fim do atendimento.
6. Pós-visita no dia seguinte, com a oferta de assinatura.
7. Sem resposta: retomada no dia 1 e no dia 3; depois, "Perdido" com motivo.

Mensagem pré-preenchida (no anúncio):

Oi! Vi o anúncio do Head Spa da Hype e quero saber mais. [IG-HS]

Primeira resposta — Head Spa:

Fala, [nome]! Aqui é [atendente], da Hype. O Head Spa é a nossa pausa de até 30 minutos: limpeza, massagem e toalha quente, pra sair leve no meio da semana. Tenho [dia] às [hora] ou [dia] às [hora]. Qual fica melhor pra você?

Primeira resposta — Corte e Barba:

Fala, [nome]! Aqui é [atendente], da Hype, nas Graças. A gente encaixa seu corte no caminho do seu dia, sem espera. Tenho [dia] às [hora] ou [dia] às [hora]. Qual prefere?

Confirmação:

Fechado, [nome]! [Serviço] confirmado pra [dia] às [hora] com o [barbeiro]. Endereço: [endereço]. Chega uns minutinhos antes que o café tá esperando.

Lembrete (dia anterior):

Oi, [nome]! Passando pra lembrar: amanhã às [hora] você tem [serviço] aqui na Hype. Confirma pra mim com um OK?

Pós-visita (dia seguinte):

[Nome], valeu pela visita ontem! Como ficou o [serviço]? Se curtiu, o plano de assinatura da Hype te dá [benefício principal] por [valor]/mês. Quer que eu te explique como funciona?

Retomada sem resposta (dia 1 e dia 3):

Oi, [nome]! Ainda tenho [dia] às [hora] livre pro [serviço]. Quer que eu segure pra você?

### Funil 2 — Tráfego orgânico

1. Post, story, reels ou perfil no Google → chamada para ação "manda HYPE na DM" ou botão de WhatsApp com código.
2. Primeira resposta → mesma qualificação do funil pago, em tom de conversa.
3. Agendamento, lembrete, visita e pós-visita iguais ao funil pago.
4. Diferença: quem chega pelo orgânico costuma já conhecer a marca, então a oferta de assinatura pode vir já na primeira conversa.

Primeira resposta — DM ou WhatsApp orgânico:

Fala, [nome]! Que bom te ver por aqui. Aqui na Hype é corte, barba, Head Spa e resenha boa, com futebol na TV. Quer agendar um horário ou conhecer o plano de assinatura?

Resposta a quem chega pelo Google Maps:

Oi, [nome]! A Hype fica em [endereço], nas Graças. Hoje ainda tenho [hora] e [hora]. Quer garantir um desses?

### Funil 3 — Relacionamento (base de clientes)

Este funil trabalha quem já é cliente e alimenta a retenção e o healthscore. Os gatilhos vêm do app (Visitas e Assinaturas) e, na Fase 2, disparam automaticamente.

| Gatilho | Objetivo | Mensagem |
|---|---|---|
| Cliente avulso com 2ª visita no mês | Converter em assinante | "[Nome], você já veio [n] vezes esse mês. Com o plano, isso sairia por [valor]. Quer que eu ative pra você?" |
| Assinante que nunca fez Head Spa | Cross-sell | "[Nome], já experimentou o Head Spa? Pra assinante sai por [condição]. Tenho [dia] às [hora]." |
| Assinante sem visita há 21 dias | Evitar cancelamento | "Fala, [nome]! Sentimos sua falta por aqui. Seu plano tá ativo, bora marcar? Tenho [dia] às [hora]." |
| Avulso sem visita há 45 dias | Reativação | "[Nome], faz um tempo! Essa semana tem [hora] livre com o [barbeiro]. Quer voltar?" |
| Aniversário do cliente | Encantamento | "Feliz aniversário, [nome]! Essa semana o [mimo] é por conta da Hype." |
| Healthscore alto (ver modelo) | Indicação | "[Nome], quem você traria pra Hype? Indicando um amigo que assinar, você ganha [benefício]." |
| Jogo ou evento na Hype | Engajamento | "[Nome], [jogo/evento] é aqui na Hype, [dia] às [hora]. Cola com a gente!" |

Os prazos de 21 e 45 dias são o ponto de partida; ajuste depois de ver a frequência média real de assinantes e avulsos.

## Fase 2 — Médio prazo

A Fase 2 troca o registro manual por captura automática e devolve à Meta e ao Google quem de fato assinou, para que as campanhas passem a otimizar por cliente pagante, não por clique.

### CRM de vendas

- Base: o mesmo App CRM Hype e o mesmo banco da Fase 1, que ganham novas telas; o n8n continua nas integrações. Não há migração.
- Pipeline em kanban por funil (Pago, Orgânico, Relacionamento), com etapa, responsável, data de cada mudança e motivo de perda.
- Ficha do cliente com origem completa: canal, campanha, criativo, fbclid / gclid e UTMs.
- Painel comercial: leads, taxa por etapa, custo por assinatura e retorno por canal, campanha e criativo.

### Integrações com Meta e Google

1. WhatsApp Business Platform (API oficial): as conversas entram sozinhas no CRM, com o anúncio de origem nos anúncios de clique para WhatsApp. Substitui as etiquetas manuais.
2. API de Conversões da Meta: o CRM envia de volta os eventos Agendou, Compareceu e Assinou. As campanhas passam a otimizar para assinatura.
3. Conversões offline do Google Ads: o gclid guardado no lead é enviado quando ele assina.
4. Landing page com Pixel e tag do Google, se a decisão for ter LP (ver Decisões em aberto).

### WhatsApp dentro do CRM

Decisão: o número da Hype passa a funcionar só na API oficial (Cloud API da Meta, conexão direta, sem provedor). Todo atendimento acontece dentro do CRM; o app do WhatsApp deixa de ser usado nesse número.

- Tela de atendimento em três colunas: conversas (não lidas primeiro, filtros por etapa, responsável e origem), chat (texto, foto, áudio, documento, respostas rápidas e modelos aprovados) e ficha do cliente com ações de agendar, mover etapa e registrar venda.
- Automático: conversa nova cria ou une o contato pelo telefone; quem chega por anúncio de clique para WhatsApp entra com campanha e criativo; cada mensagem vira evento na linha do tempo, com status de enviada, entregue e lida.
- Automações no mesmo chat: confirmação, lembrete, pós-visita e retomadas saem do mesmo número e ficam visíveis na conversa.
- IA com confirmação: sugere resposta, resume a conversa e propõe a etapa; nada é enviado sem aprovação do atendente.
- Acesso: atendentes e gerente conversam; o barbeiro vê só o resumo da última conversa no brief pré-corte.

Antes da migração: salvar o histórico do app, que não é transferido para a API, e avisar os clientes de que o número continua o mesmo.

Ordem de construção:

1. Receber e mostrar mensagens de texto.
2. Responder dentro da janela de 24 horas, com status.
3. Fotos, áudios e documentos.
4. Modelos aprovados e regra da janela.
5. Origem automática dos anúncios e ficha ao lado do chat.
6. Automações e sugestões da IA.

### Brief pré-corte do barbeiro

O brief abre no celular do barbeiro antes de cada horário, montado a partir da linha do tempo do cliente:

- Quem é: nome, foto, assinante ou avulso (e qual plano), número de visitas, cliente desde quando.
- Como gosta: último serviço e barbeiro, preferências anotadas e assuntos de conversa, como o time de futebol.
- O que comprou: produtos e datas, com aviso de recompra.
- Como está: healthscore, última avaliação, pagamento em dia ou pendente.
- Como abordar: oportunidade sugerida, como "nunca fez Head Spa" ou "avulso com 3 visitas no mês: ofereça o plano".

Depois do corte, o barbeiro registra em um toque o que vendeu e as preferências novas. Isso alimenta o próximo brief e a comissão.

### Automações de mensagens

As mensagens da seção Funis viram modelos aprovados na API oficial e são disparadas por gatilho:

- Lembrete no dia anterior e confirmação de presença.
- Pós-visita no dia seguinte com oferta de assinatura.
- Retomadas de lead sem resposta (dia 1 e dia 3).
- Gatilhos de relacionamento (inatividade, aniversário, cross-sell de Head Spa).

A conversa de venda continua humana; a automação cuida de lembrar, retomar e registrar. Mensagens de relacionamento só vão para quem autorizou receber (opt-in registrado na ficha), por causa da LGPD e das regras da Meta.

Custo da API oficial num cenário de 5 barbeiros com 10 cortes por dia (cerca de 1.300 atendimentos por mês): por volta de R$ 400 por mês com mensagens operacionais e de relacionamento. A Meta cobra R$ 0,035 por mensagem de utilidade e R$ 0,3217 por mensagem de marketing; as respostas do atendente têm 1.000 grátis por mês e depois custam R$ 0,035 cada (cerca de R$ 147 a mais por mês). Conversas vindas de anúncio de clique para WhatsApp não são cobradas durante a janela do anúncio. Valores da tabela em vigor desde 1º de outubro de 2026 (fonte); confirmar na página oficial da Meta antes do orçamento final.

## Fase 3 — Longo prazo

Na Fase 3 o cliente passa a interagir com a Hype pelo app, e cada interação alimenta o healthscore. O CRM de CS transforma esse score em ações da equipe.

### App Hype (cliente)

- Agendamento, gestão da assinatura e histórico de serviços.
- Link de indicação pessoal rastreado: quem indicou, quem assinou e o benefício liberado.
- Agenda de eventos da casa (jogos, campeonato de FIFA, ações com parceiros) e confirmação de presença.
- Avaliação rápida após cada visita (nota de 0 a 10), que alimenta o NPS.
- Eventos do app (cadastro, assinatura, indicação) enviados à Meta e ao Google pelas mesmas integrações da Fase 2.

O app dos barbeiros (ganhos do mês, competição, cultura de vendas), já previsto na consultoria, usa o mesmo banco: cada venda e cross-sell registrado pelo barbeiro aparece na ficha do cliente.

### CRM de CS

- Visão 360 do cliente: origem, visitas, serviços, pagamentos, avaliações, indicações e healthscore com histórico.
- Fila de tarefas por faixa de score: cada cliente em Risco gera uma tarefa para o gerente; cada cliente em Atenção entra num gatilho automático.
- Playbooks (o que fazer em cada faixa) definidos na seção Healthscore.
- Painel de CS: churn mensal, LTV por canal de origem, NPS, taxa de cross-sell e assinantes por faixa de score.

O indicador que fecha a jornada é o LTV por canal de origem: ele mostra qual canal traz o cliente que fica, não só o que assina mais barato.

## Healthscore

O healthscore vai de 0 a 100 e começa a ser calculado no app assim que houver visitas e assinaturas registradas. Os pesos abaixo são um ponto de partida: quando houver cancelamentos suficientes, compare o score de quem cancelou com o de quem ficou e recalibre.

| Sinal | Peso | Como pontuar (0 a 100 no sinal) |
|---|---|---|
| Frequência vs. plano | 30% | Visitas no mês ÷ visitas previstas no plano (limite 100) |
| Recência | 25% | 100 até 14 dias sem visita; 50 entre 15 e 30; 0 acima de 30 |
| Pagamento em dia | 15% | 100 em dia; 0 com cobrança pendente |
| Cross-sell | 15% | 100 se usou Head Spa ou comprou produto nos últimos 60 dias |
| Satisfação (nota 0 a 10) | 10% | Última nota × 10 |
| Engajamento | 5% | 100 se indicou alguém ou foi a evento nos últimos 90 dias |

| Faixa | Situação | Playbook |
|---|---|---|
| 80–100 | Saudável | Pedir indicação e avaliação no Google; convite para eventos |
| 50–79 | Atenção | Gatilho automático: convite para Head Spa ou horário com o barbeiro preferido |
| 0–49 | Risco | Contato pessoal do gerente em até 48 horas; entender o motivo e registrar |

Para clientes avulsos, o score usa só Recência, Satisfação, Cross-sell e Engajamento, redistribuindo os pesos. O objetivo do avulso saudável é virar assinante.

## Modelo de dados

Sete tabelas cobrem a jornada inteira, da mídia ao healthscore. Elas são o banco do App CRM Hype desde a Fase 1 e continuam as mesmas nas fases seguintes, que só acrescentam telas e integrações. O telefone do cliente liga tudo.

| Tabela | Uma linha por | Campos essenciais |
|---|---|---|
| Contatos | Pessoa | telefone (chave), nome, data_entrada, canal_origem, campanha, criativo, codigo_origem, indicado_por, utm_*, gclid, fbclid, opt_in |
| Oportunidades | Entrada em um funil | telefone, funil, etapa, data_etapa, responsavel, motivo_perda |
| Visitas | Atendimento | telefone, data, barbeiro, servicos, valor, produtos, nota_0_10 |
| Assinaturas | Plano ativo ou encerrado | telefone, plano, inicio, status, fim, motivo_cancelamento |
| Interações | Mensagem ou contato relevante | telefone, data, canal, tipo, modelo_mensagem |
| Mídia diária | Campanha por dia | data, plataforma, campanha, gasto, impressoes, cliques, conversas, leads |
| Healthscore | Cliente por mês | telefone, mes, score, faixa, acao_tomada |

O campo codigo_origem (ex.: IG-HS) é o que liga Contatos à Mídia diária e permite calcular custo por assinatura por campanha.

## Sequência de implementação e decisões em aberto

A implementação segue esta ordem. Cada etapa termina com um entregável concreto e começa quando a anterior já está em uso pela equipe.

| Etapa | Foco | Entregável |
|---|---|---|
| 1 | Canais e códigos de origem | Tabela de canais, links wa.me por canal, etiquetas no WhatsApp |
| 2 | App CRM Hype | App no ar com Novo lead, Pipeline, Ficha e Registrar visita; equipe com acesso |
| 3 | Funil de tráfego pago | Mensagens padrão salvas como respostas rápidas; atendente treinado |
| 4 | Funis orgânico e relacionamento | Respostas rápidas e gatilhos de relacionamento listados no app |
| 5 | Automação de mídia e painel | Fluxo n8n de mídia diária + tela de Painel no app |
| 6 | Linha de base e metas | Metas por etapa do funil; healthscore v0 calculado no app |
| 7 | CRM de vendas completo | Kanban por funil, origem completa, painel comercial |
| 8 | Integrações e automações | API do WhatsApp, API de Conversões da Meta, conversões offline do Google, gatilhos ativos |
| 9 | CRM de CS | Healthscore automático, fila de tarefas e painel de CS |
| 10 | App Hype | Escopo, protótipo e construção do app do cliente |

### Decisões em aberto

- Qual sistema a Hype usa hoje para agenda e cobrança da assinatura, e se ele tem API ou exportação.
- Quem é o responsável pelo CRM na Hype (atendente, gerente) e quem cobra a rotina.
- Um único número de WhatsApp para toda a entrada ou um por função.
- Ter landing page própria ou mandar todo o tráfego direto para o WhatsApp.
- Orçamento mensal para ferramentas (API do WhatsApp, banco, n8n hospedado).
- Benefício do programa de indicação e condição de Head Spa para assinantes (depende da precificação).
- Texto de consentimento (opt-in) para mensagens de relacionamento.

