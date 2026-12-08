# Hype — Questionário de escopo do ecossistema e roadmap

2026-12-07 · @Luis Siqueira

Este questionário define o escopo completo do ecossistema da Hype (CRM, WhatsApp integrado, agendamento, financeiro, brief do barbeiro, CS e App Hype) e a ordem de produção. Preencha a coluna Resposta junto com o dono; a coluna Quem responde indica de quem é a palavra final. O último bloco transforma as respostas em roadmap.

## 1. Negócio, metas e operação atual

Este bloco define o tamanho do sistema e o que ele precisa provar primeiro: as metas viram os indicadores do painel, e o volume define custos e infraestrutura.

### Metas

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 1.1 | Qual é o principal resultado que o sistema precisa gerar: mais assinantes, menos cancelamentos, mais cross-sell ou menos faltas? Ordene os quatro. | Dono | O sistema precisa ser uma máquina de processos redondos, que permita a gestão completa da gestão do cliente, da venda a retenção e melhoria de experiências |
| 1.2 | Quantos assinantes ativos a Hype tem hoje, e quantos quer ter? | Dono | Não sei exatamamente. Mas mais de 200 atualmente. |
| 1.3 | Qual é o faturamento mensal atual, e quanto vem de assinatura, avulso, Head Spa e produtos? | Dono | Ainda não temos dados precisos |
| 1.4 | Qual faturamento mensal paga a reforma e a operação (ponto de equilíbrio)? | Dono | Ainda não temos dados precisos |
| 1.5 | O que precisa acontecer para o dono considerar o sistema um sucesso? | Dono | Ter os processos todos contemplados e sendo operados de forma clara e de baixa manutenção |

### Equipe e funcionamento

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 1.6 | Quantos barbeiros, atendentes e gerentes trabalham hoje? Algum tem mais de uma função? | Dono | 5 barbeiros, 2 atendentes, 1 gerente/recepcionista |
| 1.7 | Quais são os dias e horários de funcionamento? | Dono | Segunda a sábado |
| 1.8 | Quantos atendimentos por dia cada barbeiro faz, em média e no pico? | Dono | 10 por dia no pico, 6 na média |
| 1.9 | Há planos de abrir outra unidade? Se sim, o sistema precisa suportar várias unidades desde o início? | Dono | Por enquanto não |

### Serviços e planos

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 1.10 | Qual é a lista completa de serviços, com duração e preço (corte, barba, Head Spa, combos)? | Dono | Quero definir isso dentro do sistema de forma personalizável |
| 1.11 | Quais planos de assinatura existem, o que cada um inclui e quanto custa? | Dono | Quero definir isso dentro do sistema de forma personalizável |
| 1.12 | O assinante tem limite de visitas, de serviços ou de horários? | Dono | Quero definir isso dentro do sistema de forma personalizável |
| 1.13 | Existem descontos ou condições especiais (parceiros, Mackenzie, Jiu-Jitsu, indicação)? | Dono | Quero definir isso dentro do sistema de forma personalizável |

## 2. Sistemas e contas atuais

Este bloco decide se o ecossistema integra os sistemas que a Hype já usa ou substitui cada um. Sistema sem API ou exportação tende a ser substituído, para não obrigar a equipe a registrar tudo duas vezes.

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 2.1 | Qual sistema a Hype usa hoje para agendamento? Quanto custa por mês? | Dono | Atualmente utilizamos o Cashbarber mas queremos desenvolver posteriormente nesse sistema |
| 2.2 | Esse sistema de agenda tem API, webhooks ou exportação de dados? | Luis (verificar) | Não tenho certeza |
| 2.3 | Como é cobrada a assinatura hoje (cartão recorrente, Pix, boleto, manual)? Por qual plataforma ou gateway? | Dono | Via cashbarber com Celcoin |
| 2.4 | O gateway de cobrança tem API e avisa por webhook pagamentos, falhas e cancelamentos? | Luis (verificar) | O Cashbarber utiliza o celcoin https://www.celcoin.com.br/  |
| 2.5 | Como são registradas as vendas no balcão (caixa, maquininha, sistema de PDV)? | Dono | maquininha + Cashbarber para registrar |
| 2.6 | Onde ficam o controle financeiro e o contas a pagar (planilha, sistema, contador)? | Dono | Cashbarber + Planilhas + Contador |
| 2.7 | A Hype emite nota fiscal de serviço e de produto? Por qual sistema? | Dono | Atualmente não, pois o cashbarber não está funcionando |
| 2.8 | Existe hoje alguma base de clientes (planilha, sistema de agenda, contatos do celular)? Quantos registros e com quais campos? | Dono | Sim. Dentro do cashbarber, mais de 400 |
| 2.9 | Algum sistema atual tem contrato de fidelidade ou multa de cancelamento? | Dono | Não |
| 2.10 | Em nome de quem estão as contas: Meta Business (Facebook e Instagram), Google Ads, Google Meu Negócio, domínio e e-mail? | Dono | Tudo da Hype |
| 2.11 | A conta Meta Business da Hype já é verificada? Quem são os administradores? | Dono | Sim. Hype |
| 2.12 | A Hype tem site ou landing page? Em qual plataforma e domínio? | Dono | Ainda não. Vamos desenvolver |

## 3. Aquisição e tráfego

Este bloco define quais integrações de mídia entram no sistema e como a origem de cada cliente será capturada. Sem ele, o custo por assinatura por canal não pode ser calculado.

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 3.1 | De onde vêm os clientes hoje? Estime a proporção: Instagram, Google, indicação, fachada, parcerias, eventos. | Dono | Todos esses pontos |
| 3.2 | Quanto da verba de R$ 2.000 por mês vai para Meta e quanto para Google? Essa verba pode mudar? | Dono | Vai mudar com tempo |
| 3.3 | Quem cria e gerencia as campanhas hoje (dono, agência, freelancer)? Essa pessoa terá acesso ao sistema? | Dono | Dono e agência |
| 3.4 | As campanhas da Meta levam para WhatsApp, para o Instagram (DM) ou para um formulário? | Dono | Vai depender da campanha. Precisamo prever todos os sentidos |
| 3.5 | O Pixel da Meta e a tag do Google estão instalados em algum site? | Luis (verificar) | Sim, vão estar |
| 3.6 | O que conta como conversão para as campanhas: conversa iniciada, agendamento, comparecimento ou assinatura? | Dono + Luis | assinatura ou compra avulsa |
| 3.7 | Quais parcerias ativas ou planejadas precisam de rastreio próprio (cupom, link, lista)? | Dono | Todas as que forem lançadas, de todos os tipos |
| 3.8 | Existe programa de indicação? Qual benefício para quem indica e para quem chega? | Dono | Sim. Quero que eu possa adicionar e alterar manualmente |
| 3.9 | O Instagram da Hype recebe pedidos de agendamento pela DM? Quantos por semana? | Dono | São redirecionados |
| 3.10 | O perfil no Google Meu Negócio está ativo, com botão de WhatsApp e avaliações? | Dono | Sim. |

## 4. Atendimento e WhatsApp

O número da Hype vai funcionar só na API oficial, com todo o atendimento dentro do CRM. Este bloco prepara a migração e define as regras da caixa de entrada.

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 4.1 | Qual número será migrado para a API? Ele está no WhatsApp Business ou no WhatsApp comum? Em nome de quem está o chip? | Dono | Business |
| 4.2 | Existem outros números usados com clientes (celular pessoal do dono, de barbeiros)? Eles serão desativados para atendimento? | Dono | Serão desativados |
| 4.3 | O histórico de conversas do app precisa ser guardado antes da migração? Quem faz o backup? | Dono | Sim. Eu vou fazer |
| 4.4 | Quantas conversas novas chegam por dia, em média e no pico? | Dono | Muitas. Não sei ainda |
| 4.5 | Quem atende o WhatsApp hoje e em quais horários? Quantas pessoas vão usar a caixa de entrada ao mesmo tempo? | Dono | Recepcionista |
| 4.6 | Qual é o tempo máximo aceitável para responder um lead? | Dono | 2 horas |
| 4.7 | O que acontece fora do horário: mensagem automática, agendamento automático ou resposta no dia seguinte? | Dono | Automação |
| 4.8 | A IA pode sugerir respostas para o atendente aprovar? Em algum caso ela pode responder sozinha (ex.: horário de funcionamento, endereço)? | Dono | O padrão é atendimento por IA, quando precisar, ela passa para a recepcionista |
| 4.9 | Quais mensagens automáticas são obrigatórias na primeira versão: confirmação, lembrete, pós-visita, retomada de lead? | Dono + Luis | Vou mandar uma lista completa |
| 4.10 | Como será pedido o consentimento para mensagens de relacionamento e ofertas (opt-in)? | Dono + Luis | Não sei |
| 4.11 | Os barbeiros podem conversar com clientes pelo sistema ou só atendentes e gerente? | Dono | Só o atendimento |
| 4.12 | O Instagram (DM) também deve entrar na mesma caixa de entrada? | Dono | Sim |

## 5. Agendamento, assinaturas e financeiro

Este bloco define as regras de negócio do motor do sistema. Se a Hype trocar de agenda ou de cobrança, estas respostas viram as regras do módulo próprio.

### Agendamento

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 5.1 | O cliente escolhe o barbeiro ou pega o primeiro horário livre? | Dono | Cliente escolhe |
| 5.2 | O cliente pode agendar sozinho (link, app) ou só pelo atendente? | Dono | Sim |
| 5.3 | Com quanta antecedência pode agendar, cancelar e remarcar? | Dono | Com máximo 7 dias de antecedencia para agendamento, mímino de 1 hora de remarcar ou cancelar  |
| 5.4 | Existe regra para falta (no-show)? O assinante perde a visita? Há bloqueio depois de faltas repetidas? | Dono | Se houver no-show contabiliza no healthscore |
| 5.5 | Encaixes e atendimento sem hora marcada são aceitos? Como são registrados? | Dono | Sim. Hoje são registrados manualmente no Cashbarber |
| 5.6 | Cada barbeiro tem agenda e horários próprios, folgas e intervalos? | Dono | Sim. É editável e alterável. Toda semana tem mudanças |

### Assinaturas

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 5.7 | Como o cliente assina hoje: no balcão, por link ou pelo atendente? | Dono | No balcão. Mas quero que também possa por link |
| 5.8 | Qual é o dia de cobrança: data da adesão ou dia fixo do mês? | Dono | Data da adesão |
| 5.9 | O que acontece quando a cobrança falha: quantas tentativas, em quanto tempo o plano é suspenso? | Dono | Na primeira tentaiva falha a barbearia deve ser notificada, na terceira já deve ser suspenso |
| 5.10 | Como o cliente cancela? Existe fidelidade, multa ou aviso prévio? | Dono | Não existe nenhuma fidelidade ou multa |
| 5.11 | O assinante pode pausar o plano (viagem, por exemplo)? | Dono | Teoricamente não, mas pode ser ajustado |
| 5.12 | O motivo do cancelamento é perguntado e registrado hoje? | Dono | Hoje não. Mas deve. |

### Financeiro e comissões

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 5.13 | Como é calculada a comissão de barbeiros e atendentes: por serviço, por produto, por assinatura vendida? | Dono | Existe uma tabela com muitas variáveis |
| 5.14 | Como a comissão do assinante é dividida entre os barbeiros que o atenderam? | Dono | Através de um sistema de pote, que tem muitas variáveis |
| 5.15 | Com que frequência a comissão é fechada e paga? O barbeiro deve ver o valor acumulado no sistema? | Dono | Por quinzena. O barbeiro precisa ver por um ranking e ter a visão de metas e possibilidades |
| 5.16 | Quais relatórios financeiros o dono precisa: faturamento por tipo, receita recorrente, inadimplência, comissões? | Dono | Todos possíveis |
| 5.17 | O sistema precisa se integrar ao contador ou exportar dados para ele? | Dono | Pode ser apenas exportação |

## 6. Produtos, barbeiros e brief pré-corte

Este bloco define o que o barbeiro vê antes de cada corte e o que registra depois. É onde o cross-sell e a conversão para assinatura acontecem.

### Produtos

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 6.1 | Quais produtos são vendidos, com preço e duração média de uso (para o aviso de recompra)? | Dono | Posso te especificar depois |
| 6.2 | O sistema precisa controlar estoque, ou só registrar as vendas? | Dono | Ambos |
| 6.3 | Quem registra a venda de produto: barbeiro, atendente ou caixa? | Dono | Caixa |

### Brief pré-corte

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 6.4 | Os barbeiros usam celular próprio no trabalho? Aceitam instalar um app ou abrir uma página? | Dono | Sim |
| 6.5 | Com quanta antecedência o brief deve chegar ao barbeiro? Por notificação ou só na agenda do dia? | Dono + barbeiros | 10min antes do cliente chegar |
| 6.6 | O que o barbeiro mais gostaria de saber antes de atender? (Pergunte a pelo menos dois barbeiros.) | Barbeiros | Informações de compra do cliente, profissão, tempo de cliente e campos editáveis de informações interessantes |
| 6.7 | Quais preferências do cliente vale registrar: número da máquina, acabamento, produto, assunto de conversa, time de futebol? | Barbeiros | Sim. Tudo isso |
| 6.8 | O barbeiro pode ver o status de pagamento do cliente, ou só "assinante ativo" e "avulso"? | Dono | Só ativo e avulso |
| 6.9 | Quanto tempo o barbeiro tem depois do corte para registrar venda e preferências? Um toque basta ou precisa ser feito pelo atendente? | Dono + barbeiros | Tudo de venda precisa ser feito no caixa pela atendente |
| 6.10 | O barbeiro deve ver o próprio desempenho (atendimentos, vendas, comissão, ranking)? A competição entre barbeiros é desejada? | Dono | Sim. Muito. |
| 6.11 | Quais ofertas o barbeiro pode fazer na cadeira (plano, Head Spa, produto) e com quais condições? | Dono | Pode fazer todas as ofertas e elas devem estar no app para a consulta |

## 7. CS, retenção e métricas

Este bloco calibra o healthscore e define o painel do dono. As definições precisam ser fechadas antes do código, porque mudam como cada número é calculado.

### Retenção

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 7.1 | Quantos assinantes cancelam por mês hoje, aproximadamente? Quais são os motivos mais comuns? | Dono | Não sabemos, precisamos do app para registrar |
| 7.2 | Depois de quantos dias sem visita um assinante deve ser considerado em risco? E um avulso, inativo? | Dono | Assinante 15 dias. Avulso 1mês em risco, 2 meses inativo |
| 7.3 | Quem faz o contato com clientes em risco: gerente, atendente ou o dono? | Dono | Atendente ou IA por fluxo de automação |
| 7.4 | Que ofertas podem ser usadas para reter ou reativar (desconto, serviço extra, Head Spa)? Com qual limite? | Dono | Deve ser alinhada e personalizada nos fluxos |
| 7.5 | A Hype quer medir satisfação depois de cada visita (nota de 0 a 10)? Em que momento enviar? | Dono | Sim. Pós atendimento.  |
| 7.6 | Clientes satisfeitos devem ser convidados a avaliar no Google? | Dono | Sim |

### Painel e indicadores

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 7.7 | Quais 5 números o dono quer ver toda segunda-feira? | Dono | Pense o que você acha interessante e estratégico |
| 7.8 | O que conta como "assinante" para as métricas: pagou a primeira mensalidade ou só assinou? | Dono + Luis | Só assinou |
| 7.9 | Quais metas existem por etapa do funil (leads, agendamentos, comparecimento, conversão)? Se não existem, quem as define? | Dono | Tem o funil de assinantes e de avulsos. Falta pensar melhor |
| 7.10 | O desempenho individual dos barbeiros deve aparecer no painel do dono? Com quais indicadores? | Dono | Sim. Todos os possíveis |
| 7.11 | Quem além do dono pode ver o painel (gerente, sócio, consultor)? | Dono | Gerente, Sócio e Consultor |

## 8. App Hype, acessos e LGPD

Este bloco define o que o cliente faz sozinho no App Hype e quem enxerga o quê dentro do sistema.

### App Hype (cliente)

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 8.1 | O que o cliente deve conseguir fazer sozinho: agendar, remarcar, assinar, pagar, trocar de plano, cancelar? | Dono | agendar, remarcar, assinar e pagar. Trocar e plano e cancelar deve redirecionar para o WPP em contato direto com a gerente |
| 8.2 | O app deve mostrar histórico de serviços, produtos comprados e benefícios do plano? | Dono | Sim |
| 8.3 | O programa de indicação deve funcionar pelo app, com link próprio de cada cliente? | Dono | Sim |
| 8.4 | Eventos da casa (jogos, campeonatos, parcerias) devem ter confirmação de presença pelo app? | Dono | Sim |
| 8.5 | O app precisa estar nas lojas (App Store e Google Play) ou pode começar como app web instalável? | Dono + Luis | app web instalável |
| 8.6 | O app deve vender produtos (loja), ou só mostrar o catálogo? | Dono | Só catalogo |

### Acessos e dados

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 8.7 | Quais funções existem no sistema (dono, gerente, atendente, barbeiro) e o que cada uma pode ver e editar? | Dono | Dono. gerente, consultor, babeiro, atendente |
| 8.8 | O barbeiro pode ver o telefone do cliente? Pode exportar contatos? | Dono | Não |
| 8.9 | Quando um funcionário sai, o que acontece com o acesso e com as conversas dele? | Dono | A Hype tira o acesso do funcionário e fica com os dados por um tempo |
| 8.10 | Quem é o responsável pelos dados dos clientes na Hype para fins de LGPD? | Dono | O dono |
| 8.11 | Como o cliente pede para ver, corrigir ou apagar os dados dele? | Dono + Luis | Solicita pelo WPP ou balcão |
| 8.12 | Algum dado não deve ser registrado no sistema (ex.: informações de saúde mencionadas na conversa)? | Dono + Luis | Sim. O que for sensível ou muito pessoal |

## 9. Produto, tecnologia e priorização do roadmap

Este bloco fecha o escopo: quem é dono do quê, quanto o ecossistema pode custar por mês e em que ordem os módulos são produzidos.

### Produto e tecnologia

| # | Pergunta | Quem responde | Resposta |
|---|---|---|---|
| 9.1 | O sistema será só da Hype ou vai virar produto para outras barbearias? Isso define se ele nasce preparado para várias empresas. | Luis | Só Hype |
| 9.2 | Quem é dono do código e quem é dono dos dados dos clientes? Isso está no contrato entre Hype e Unveil? | Luis + Dono | Hype |
| 9.3 | Quanto a Hype aceita pagar por mês em infraestrutura e ferramentas (API do WhatsApp, banco, hospedagem, n8n)? | Dono | Não importa por enquanto |
| 9.4 | Em nome de quem ficam as contas técnicas: Supabase, Cloudflare, app da Meta, n8n? | Luis + Dono | HYPE |
| 9.5 | Quem cuida de suporte e manutenção depois da consultoria? Como isso é cobrado? | Luis + Dono | Dono |
| 9.6 | Quem na Hype testa cada versão antes de ela entrar no dia a dia? | Dono | Luis |
| 9.7 | O que precisa funcionar para a equipe largar o processo atual e usar o sistema? | Dono | Não importa |

### Prioridade dos módulos

Escolha a prioridade de cada módulo na coluna da direita.

| Módulo | O que entrega | Prioridade |
|---|---|---|
| Captura de leads e origem | Lead registrado com canal, campanha e criativo | [opção 0] |
| Pipeline de vendas | Etapas do lead até assinante, com motivo de perda | [opção 0] |
| WhatsApp no CRM | Caixa de entrada, chat e ficha do cliente lado a lado | [opção 1] |
| Integração Meta e Google | Gasto por campanha e conversões enviadas de volta | [opção 0] |
| Agendamento | Agenda por barbeiro, confirmação e faltas | [opção 1] |
| Assinaturas e cobrança | Planos, cobrança recorrente, falhas e cancelamentos | [opção 1] |
| Produtos e estoque | Venda de produtos e aviso de recompra | [opção 2] |
| Brief pré-corte | Informações do cliente no celular do barbeiro | [opção 2] |
| Comissões e desempenho | Comissão acumulada e ranking dos barbeiros | [opção 1] |
| Healthscore e CS | Score por cliente, fila de risco e playbooks | [opção 2] |
| Automações de mensagens | Lembretes, pós-visita, retomadas e relacionamento | [opção 1] |
| Painel do dono | Custo por assinatura, receita recorrente, churn e LTV | [opção 0] |
| IA com confirmação | Sugestão de resposta, resumo e oferta para o barbeiro | [opção 1] |
| App Hype | Agendamento, assinatura e indicação pelo cliente | [opção 1] |

### Como as respostas viram o roadmap

A ordem de produção combina a prioridade escolhida com as dependências entre módulos, que são fixas:

1. Captura de leads e origem vem antes de tudo, porque todo indicador depende dela.
2. Pipeline e WhatsApp no CRM vêm em seguida: são onde o atendente trabalha.
3. Agendamento e assinaturas (integrados ou próprios, conforme o bloco 2) vêm antes do brief, do healthscore e das comissões, que dependem desses dados.
4. Automações e IA entram quando o WhatsApp e a agenda já estão em uso.
5. App Hype vem por último, sobre a base já pronta.

Com o questionário preenchido, o roadmap final lista cada módulo na ordem de produção, com o critério de pronto da pergunta 9.7.

## 10. Síntese e roadmap

As respostas mudam o escopo em três pontos: o ecossistema vai substituir o Cashbarber (agenda, cobrança e caixa) em vez de integrá-lo; a IA atende o WhatsApp por padrão e passa para a recepcionista quando precisa; e toda regra comercial (serviços, planos, descontos, indicação, ofertas) precisa ser configurável no sistema, não fixa no código.

### O que as respostas definem

- Escala: uma unidade, só Hype (sem multiempresa); 5 barbeiros, 2 atendentes e 1 gerente/recepcionista; segunda a sábado; 6 atendimentos por barbeiro por dia em média e 10 no pico (cerca de 780 a 1.300 por mês). Mais de 200 assinantes e mais de 400 clientes na base do Cashbarber.
- Funções do sistema: dono, gerente, consultor, atendente e barbeiro. O barbeiro não vê telefone nem status de pagamento, só "assinante ativo" ou "avulso".
- Aquisição: todos os caminhos de campanha (WhatsApp, Instagram DM, formulário, landing page) e todas as parcerias com rastreio próprio. Conversão para Meta e Google = assinatura ou compra avulsa.
- Atendimento: o número do WhatsApp Business migra para a API; os outros números são desativados; Instagram DM na mesma caixa; resposta em até 2 horas; fora do horário, automação.
- Agenda: o cliente escolhe o barbeiro e agenda sozinho; até 7 dias de antecedência; cancelar ou remarcar até 1 hora antes; falta entra no healthscore; encaixes aceitos; horários dos barbeiros mudam toda semana.
- Assinatura: assinar no balcão e por link; cobrança na data de adesão; a falha avisa a barbearia na 1ª tentativa e suspende o plano na 3ª; sem fidelidade; pausa só por ajuste manual; motivo de cancelamento obrigatório.
- Comissões: fechamento quinzenal, sistema de pote com várias variáveis, ranking e metas visíveis para o barbeiro.
- Vendas e produtos: toda venda é registrada no caixa pela atendente; controle de estoque e de vendas.
- CS: assinante em risco após 15 dias sem visita; avulso em risco após 1 mês e inativo após 2; contato pela atendente ou por fluxo com IA; nota pós-atendimento e convite para avaliar no Google.
- App Hype: app web instalável; agendar, remarcar, assinar e pagar; trocar de plano e cancelar levam ao WhatsApp da gerente; histórico, indicação, eventos e catálogo (sem loja).
- Propriedade: código, dados e contas técnicas em nome da Hype; Luis testa cada versão.

### Pontos a resolver antes de produzir

- O painel do dono é essencial, mas os dados de receita estão no Cashbarber. Sem acesso a eles, o painel da primeira versão mostra só aquisição e funil. Verificar se Cashbarber e Celcoin têm API ou exportação (2.2 e 2.4 ficaram sem resposta).
- A captura de leads é essencial, mas o WhatsApp está como importante. A maioria dos leads chega pelo WhatsApp, e a origem automática dos anúncios vem justamente dessa integração. Sugestão: subir o WhatsApp para essencial.
- Automações de mensagens ficaram sem prioridade, mas as respostas 4.7 e 4.8 dependem delas. Sugestão: essencial, junto com o WhatsApp.
- A IA só consegue agendar sozinha quando a agenda for própria. Enquanto a agenda estiver no Cashbarber sem API, a IA qualifica o cliente e passa para a recepcionista marcar.
- Trocar o Cashbarber exige migrar a cobrança de mais de 200 assinantes. Cartões salvos normalmente não passam de um gateway para outro, então os assinantes podem precisar cadastrar o cartão de novo. Planejar a troca como uma campanha, com link de reassinatura.
- Suporte e manutenção (9.5): confirmar se o dono vai contratar alguém ou manter com a Unveil, e como isso é cobrado.
- Dados de ex-funcionários (8.9): definir por quanto tempo a Hype guarda.

### Os 5 números do painel (proposta para a 7.7)

1. Novos assinantes e custo por assinante, por canal. Diz onde investir a verba.
2. Assinantes ativos e receita recorrente do mês. Mostra se a reforma está se pagando.
3. Cancelamentos e suspensões da semana, com o motivo. É o alerta de retenção.
4. Conversão do funil: lead → agendou → compareceu → assinou ou comprou avulso, separado nos funis de assinantes e de avulsos.
5. Ocupação da agenda e faltas por barbeiro. Mostra capacidade ociosa e onde cobrar comparecimento.

### Consentimento (proposta para a 4.10)

O cliente aceita receber mensagens de relacionamento e ofertas em três momentos: ao assinar (no balcão ou pelo link), na primeira conversa com a IA e no cadastro do App Hype. O sistema guarda a data, o canal e o texto aceito, e toda mensagem de oferta traz a opção de sair.

### Roadmap de produção

A ordem segue as prioridades escolhidas, ajustadas pelas dependências entre módulos. Cada fase começa quando a anterior já está em uso. Como a 9.7 ficou em aberto, o critério de pronto abaixo é uma proposta.

| Fase | Módulos | Pronto quando |
|---|---|---|
| 0. Fundação | Banco e contas em nome da Hype; cinco funções e permissões; catálogo configurável (serviços, planos, descontos, indicação, ofertas); importação da base do Cashbarber; landing page com Pixel e tag do Google | Clientes importados e catálogo cadastrado pelo dono, sem ajuda técnica |
| 1. Aquisição | Captura de leads de todos os canais e parcerias; pipeline com funis de assinantes e avulsos; gasto da Meta e do Google; painel do dono com os números 1 e 4 | Todo lead novo entra com origem, e o dono vê o custo por assinante de cada canal |
| 2. Atendimento | WhatsApp na API e Instagram na mesma caixa; IA atendendo com passagem para a recepcionista; automações fora do horário e mensagens obrigatórias; consentimento | Número antigo desligado e nenhuma conversa com cliente fora do sistema |
| 3. Operação (substitui o Cashbarber) | Agenda própria com as regras do bloco 5; assinaturas e cobrança recorrente com novo gateway; caixa e registro de vendas; conversões de assinatura e compra avulsa para Meta e Google; exportação para o contador; painel completo | Cashbarber desligado e assinantes migrados |
| 4. Equipe e relacionamento | Comissões com o sistema de pote, ranking e metas; brief pré-corte; healthscore, fila de risco e fluxos de retenção; nota pós-atendimento e avaliação no Google; produtos, estoque e aviso de recompra | Comissão quinzenal fechada pelo sistema e brief chegando 10 minutos antes de cada corte |
| 5. App Hype | App web instalável: agendar, remarcar, assinar, pagar, histórico, indicação, eventos e catálogo | Clientes agendando e assinando sem passar pela recepção |

O App Hype ficou como importante, mas vem por último porque agendar, assinar e pagar pelo app dependem da agenda e da cobrança próprias da fase 3.

### Pendências

- Dono: lista completa de mensagens automáticas (4.9).
- Dono: tabela de comissões e regras do pote (5.13 e 5.14).
- Dono: produtos com preço e duração média de uso (6.1).
- Dono: metas por etapa dos funis de assinantes e avulsos (7.9).
- Dono: serviços, planos e descontos atuais, para o primeiro cadastro do catálogo (1.10 a 1.13).
- Dono: exportação da base de clientes do Cashbarber.
- Luis: verificar API ou exportação do Cashbarber e da Celcoin (2.2 e 2.4).
- Luis: escolher o gateway de cobrança recorrente da fase 3.

