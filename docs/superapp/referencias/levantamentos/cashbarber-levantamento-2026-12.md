# Levantamento no painel do Cashbarber (08/12/2026)

Leitura feita por Luis com o Claude no painel do Cashbarber, com o login do dono, **sem alterar, salvar nem baixar nada**. Também foram lidos o PUMP (painel de rede) e as telas públicas do app do cliente, sem criar conta. Nomes de clientes e profissionais foram omitidos.

O estudo de **funcionalidades** (o que cada módulo faz, o que a Hype usa e o que o SuperApp cobre) está em [cashbarber-funcionalidades-2026-12.md](cashbarber-funcionalidades-2026-12.md). Este documento guarda os **dados**.

## 1. Números da operação

| Indicador | Valor | Onde |
|---|---|---|
| Faturamento de novembro de 2026 | R$ 50.284,31 | Dashboard |
| Faturamento de dezembro até 07/12 | R$ 14.103,22 (comandas R$ 6.737, assinaturas R$ 5.187, assinaturas novas R$ 2.179) | Dashboard e Pace |
| Faturamento acumulado de 2026 | R$ 201.563,06 | Dashboard |
| Origem do faturamento (novembro) | Assinatura 50,0% · avulsos 37,2% · extras 9,0% · produtos 3,8% | Sonar |
| Ticket médio geral (assinatura + avulso) | R$ 89,26 | Dashboard |
| Ocupação da agenda | 30,0% (meta padrão do Cashbarber: 65%) | Dashboard |
| Agendamentos no último mês | 882: 74,3% pela recepção, 25,7% pelo app | Dashboard |
| Assinantes ativos | 139 (122 em dia, 17 atrasados; 116 cobrados pelo CashPag) | Dashboard CashPag e Meu Plano |
| Planos vendidos e cancelados em dezembro, até dia 7 | 10 vendidos, 5 cancelados | Dashboard |
| Clientes cadastrados | 780 | Gestão > Clientes |
| Comandas registradas desde a implantação | 2.155 | Caixa > Comandas |
| Clientes com recompra vencida | 155 | Dashboard |
| Posição no Sonar (novembro) | 27º de 45 pares (6 a 10 profissionais, loja única, Nordeste); 13º de 55 em Recife; Nota Sonar 48 | Sonar |
| Comissão total de novembro | R$ 18.222,04 para 8 profissionais, metade vinda da assinatura | Comissões > Ranking |

O Cashbarber da Hype começou a operar em **março de 2026**. Os cadastros de serviços e produtos são de setembro de 2025, quando a conta foi aberta.

## 2. Onde estão as assinaturas (P-20)

| O que o painel mostra | O que significa |
|---|---|
| Menu "Assinaturas" com **Dashboard CashPag**, **Calendário de recebíveis**, **Solicitar saque** e **Transações financeiras** | As mensalidades não caem direto na conta da Hype. Caem num saldo dentro do Cashbarber (o **CashPag**), e a Hype pede saque por Pix para o CNPJ dela (dias úteis, das 8h às 16h30) |
| O painel carrega o checkout do **Galax Pay** (`js.galaxpay.com.br`); as formas de pagamento incluem "GalaxPay" e "CashPag" | O CashPag roda sobre o Galax Pay, a plataforma de cobrança da **Celcoin** |
| Aba "Pagamentos": "Gateway de pagamento… só para consulta" | A Hype não tem acesso direto à conta de cobrança |
| Meu Plano: "Conta: CashPag, Cel Cash e pagamento manual"; 116 assinantes CashPag de 139 | Há assinaturas fora do CashPag (manuais ou de outro tipo). O filtro "Tipo de assinatura" tem Manual e CashPag |

**Conclusão:** as assinaturas e os cartões estão na Celcoin, mas dentro da operação do Cashbarber, não numa conta da Hype. Continua aberto se a Celcoin consegue passar isso para uma conta da Hype (P-20).

### Custos de hoje

| Item | Valor |
|---|---|
| Plano do Cashbarber (Essential) | R$ 5.000,00 por ano (R$ 416,67 por mês); limite de 500 assinantes e 2 unidades |
| Taxa por cobrança no crédito | **3,99% + R$ 2,69**, mais **2,49% de antecipação**: 6,48% + R$ 2,69, conferido nas 107 cobranças de novembro (R$ 1.602,00 sobre R$ 20.279,50, ou 7,9%; D-57). A tabela de faixas do Meu Plano mostra R$ 1,99 de fixo, mas não é o valor aplicado |
| Faixas seguintes do CashPag | Até 300: 3,69% + R$ 1,69 · até 500: 3,49% + R$ 1,49 · até 700: 3,29% + R$ 1,29 · até 850: 2,99% + R$ 1,19 · até 1.000: 2,69% + R$ 1,09 · acima: 2,49% + R$ 0,99 |
| Taxa de cashback | R$ 5,00 (configurada em cada plano) |
| Antecipação | 2,49% por transação (habilitada) |
| Saque por Pix | R$ 3,49 por saque; em dezembro houve 3 saques em 4 dias |

Esses valores são a base para negociar uma conta Celcoin direta em nome da Hype.

## 3. Catálogo de serviços (26 cadastrados)

Os preços batem com a [arte de preços](catalogo-2026-12.md), com uma exceção: o combo de depilação custa R$ 50,00 no Cashbarber e R$ 49,90 na arte. "Fichas" é o valor do serviço no pote; "recompra" é o prazo, em dias, para o cliente ser chamado de volta.

| Serviço | Categoria | Duração (min) | Preço | Fichas | Recompra | Marcações |
|---|---|---|---|---|---|---|
| Corte | Barbearia | 40 | R$ 75,00 | 40 | — | |
| Barba | Barbearia | 30 | R$ 55,00 | 30 | 7 | |
| Combo (cabelo&barba) | Barbearia | 60 | R$ 110,00 | 60 | — | |
| Acabamento | Barbearia | 15 | R$ 30,00 | 15 | — | encaixe |
| Barboterapia | Barbearia | 40 | R$ 79,90 | — | — | encaixe |
| Corte Kids | Barbearia | 40 | R$ 75,00 | 40 | — | |
| Corte Feminino | Barbearia | 40 | R$ 75,00 | 40 | — | **oculto** |
| Penteado | Extras | 15 | R$ 29,90 | — | 10 | encaixe |
| Hidratação Capilar | Extras | 20 | R$ 30,00 | — | 15 | "a partir de", encaixe |
| Hidratação na Barba | Extras | 20 | R$ 30,00 | — | 15 | "a partir de", encaixe |
| Pigmentação na Barba | Extras | 25 | R$ 35,00 | — | 20 | encaixe |
| Camuflagem de fios brancos | Extras | 30 | R$ 50,00 | — | 25 | "a partir de", encaixe |
| Botox Capilar | Extras | 60 | R$ 129,90 | — | 30 | "a partir de" |
| Reflexo Alinhado (luzes) | Extras | 60 | R$ 129,90 | — | 90 | "a partir de" |
| Platinado (Nevou) | Extras | 180 | R$ 199,90 | — | 150 | "a partir de" |
| Depilação de Nariz | Extras | 15 | R$ 30,00 | — | 30 | encaixe |
| Depilação de Orelha | Extras | 15 | R$ 34,90 | — | 30 | encaixe |
| Combo depilação nariz e orelha | Extras | 25 | R$ 50,00 | — | 30 | encaixe |
| Sobrancelha | Extras | 20 | R$ 29,90 | — | 7 | "a partir de", encaixe |
| Head Spa 15 min | Extras | 15 | R$ 39,90 | — | — | encaixe |
| Head Spa 30 min | Extras | 30 | R$ 66,90 | — | — | encaixe |
| Quick Massage 15 min | Barbearia | 15 | R$ 39,90 | — | — | |
| Quick Massage 30 min | Barbearia | 30 | R$ 66,90 | — | — | |
| Massagem relaxante 30 min | Barbearia | 30 | R$ 84,90 | — | — | |
| Massagem relaxante 50 min | Barbearia | 50 | R$ 139,90 | — | — | |
| Liberação miofascial / desportiva | Barbearia | 60 | R$ 180,00 | — | 7 | |

Os 7 primeiros estão marcados como "considerar como avulso no PUMP". As categorias de serviço são três (Barbearia, Serviços Extras, Bar); as de produto, duas (Cosmético, Frízer).

**Para o SuperApp:** as durações de todos os serviços já existem aqui e servem de valor inicial para a P-51. A duração também é configurada por profissional, no cadastro de cada um, o que confirma a D-47.

## 4. Planos (6 cadastrados)

| Plano | Mensalidade | "Valor cheio" mostrado | Dias de gratuidade | Serviços do plano (desconto · usos no mês) | Assinantes ativos |
|---|---|---|---|---|---|
| Infinity Corte&barba | R$ 219,90 | R$ 229,90 | seg a sáb | Combo, Corte, Acabamento: 100% · 100 usos; Barba 100%; Barboterapia 62% | 81 |
| Infinity Corte | R$ 149,90 | R$ 159,90 | **seg a dom** | Corte e Acabamento: 100% · 100 usos | 24 |
| Infinity Barba | R$ 164,90 | R$ 174,90 | seg a sáb | Barba 100%; Barboterapia 62% | 11 |
| Essential Corte+Barba | R$ 189,90 | R$ 199,90 | seg a qua | Barba, Corte, Combo, Acabamento: 50% · 12 usos; Barboterapia 62% | 14 |
| Essential Corte | R$ 129,90 | R$ 139,90 | seg a qua | Corte e Acabamento: 50% · 12 usos | 8 |
| Essential Barba | R$ 149,90 | R$ 159,90 | seg a qua | Barba: 50% · 12 usos; Barboterapia 62% | 1 |

Regras comuns aos seis: 10% de desconto nas categorias de serviço (Barbearia, Extras, Bar) e de produto (Cosmético, Frízer); 1 serviço por vez; sem período de bloqueio; sem intervalo mínimo entre visitas; cashback de R$ 5,00; todos os profissionais atendem o plano.

Como o Cashbarber modela a regra do Essential: nos dias de gratuidade (segunda a quarta), o serviço do plano sai de graça até 12 vezes no mês; fora deles, sai com 50% de desconto. É a mesma regra do catálogo (D-44), com um teto técnico de 12 usos que ninguém atinge.

Pontos que o dono precisa saber:
- **O Infinity Corte está liberado no domingo** e os outros Infinity não. A barbearia não abre no domingo (os expedientes vão de segunda a sábado), então hoje não faz diferença.
- **Barboterapia sai com 62% de desconto** nos planos com barba. Isso não está na arte de preços; no SuperApp ela terá só os 10% dos extras (D-60). Quem usa esse desconto hoje vai pagar mais depois da virada.

Entrada dos assinantes ativos por mês (data de criação do plano): março 3, abril 12, maio 5, junho 16, julho 10, agosto 3, setembro 25, outubro 31, novembro 24, dezembro (até dia 8) 10.

## 5. Cancelamentos de 2026

79 cancelamentos de janeiro a 8 de dezembro, todos registrados por uma pessoa da equipe (nenhum automático). Mediana de 80 dias entre assinar e cancelar.

| Motivo | Quantidade |
|---|---|
| Reajuste | 23 |
| Retentativas de cobrança excedidas | 13 |
| Financeiro | 12 |
| Não quis informar | 8 |
| Mudança de cidade | 7 |
| Frequência | 6 |
| Upgrade / downgrade | 3 |
| Mudança de bairro | 2 |
| Disponibilidade de horário | 2 |
| Insatisfação com o atendimento | 2 |
| Cashback | 1 |

Por mês de cancelamento: junho 5, julho 9, agosto 8, setembro 7, **outubro 32** (10 por reajuste e 9 por cobrança recusada), novembro 13, dezembro 5. Por plano: Infinity Corte&barba 44, Infinity Corte 20, Infinity Barba 7, Essential Corte 4, Essential Corte+Barba 3, Essential Barba 1.

**Para o SuperApp:** a lista de motivos do Cashbarber é a lista inicial de motivos de cancelamento (H-106), para manter a série histórica. O pico de outubro mostra o peso de dois pontos que o desenho já trata: o reajuste de preço e a cobrança recusada (processo 03).

## 6. Venda de planos e pré-aprovação

- **Vendas por origem** (setembro a dezembro): quase todas as vendas são registradas por pessoas da equipe; pelo app do cliente foram 3. Um único usuário do painel concentra mais da metade das vendas.
- **Cliente pré-aprovado** é o link de cartão (D-40): a equipe cadastra o plano, o sistema manda o link por WhatsApp e o cliente preenche o cartão. Status possíveis: sucesso, erro, cartão não cadastrado, aguardando cartão.
- **32 pré-aprovações estão com erro** ("receita travada", segundo o Dashboard). As mensagens são técnicas ("Unleash configuration is missing") ou de cliente que já tem plano ("Você já possui um plano ativo no CashPag"). **Vale o dono conferir agora**, independente do SuperApp.
- **Cliente pré-cancelado**: 2 registros em outubro, ambos com sucesso.

## 7. Pote e comissões

### Configuração do pote (P-52)

Em Minha Empresa > Dados > Pote:

| Item | Valor na Hype | Observação |
|---|---|---|
| Base de cálculo | **Bruto − estornos** | Opções: Bruto; Bruto − estornos; Bruto − estornos e taxas; Líquido |
| O que sai da base | Cashback e taxa de cashback, chargebacks, estornos e tarifas de chargeback | Taxas de transação e antecipação **não** saem |
| Percentual do pote | 35% | |
| Ocultar fichas no relatório do barbeiro | **Desligado** | Se ligado, o barbeiro vê só os reais do mês fechado |
| Mês em andamento | O profissional vê fichas, não reais | O pote só fecha no último dia |
| Estorno de venda de mês já fechado | Não é descontado em mês nenhum | |
| Mudança de configuração | Vale do próximo fechamento em diante | Igual ao princípio 7 do domínio |
| Comissão diferenciada | Pontos percentuais somados aos 35%, pagos pela parte da barbearia | No cadastro do profissional: "comissão adicional" e "comissão diferenciada" |

### Pote de novembro de 2026 (Subs > Pote > Distribuição)

| Item | Valor |
|---|---|
| Receita dos assinantes pagantes no período | R$ 24.862,10 |
| Pote (35%) | R$ 8.701,74 |
| Parte da barbearia | R$ 15.774,74 (63,45%) |
| Profissionais no pote | 5 |
| Fichas no período | 21.260, de 447 serviços de assinante |
| Valor de 100 fichas | R$ 40,93 |

Há um histórico anterior, "sem período", de setembro de 2025 (R$ 7.943,99, 7 profissionais), marcado como alterado.

### Comissão por profissional

- **Por serviço:** cada profissional tem um percentual e uma duração por serviço. O barbeiro lido tem 35% em todos os serviços.
- **Por produto:** percentual por categoria, com valor mínimo de venda (ex.: Cosmético, 15% acima de R$ 30,00).
- **Histórico de comissão:** registra quem mudou a regra de cada profissional e quando.
- **Percentuais aplicados em novembro** (relatório "Comissões de serviços"): 4 barbeiros a 35%; o barbeiro com comissão diferenciada a **45%**; Head Spa a 25% e massagens a 35% (D-55).
- Os serviços feitos para assinantes aparecem como "Com Clube": os do plano saem com R$ 0,00 e entram no pote; os extras saem com desconto e geram comissão.

### Parametrização do fechamento (Gestão > Gerar comissões)

| Item | Configurado no Cashbarber | No desenho do SuperApp |
|---|---|---|
| Período | Mês cheio, a partir do dia 1 | Pote mensal; avulsos em duas quinzenas (D-38) |
| Dia de pagamento | Dia 5 para serviços, pote e produtos | Dia 15 (avulsos) e fim do mês (pote e avulsos), D-38 |
| De onde sai o vale | Serviços de comanda | Configurável (processo 04) |
| Conta que paga | Nenhuma cadastrada | — |

A configuração do Cashbarber não reflete o pagamento que o dono descreveu. Vale a D-38.

O fechamento tem três passos: gerar o rascunho, conferir e "enviar ao app" do profissional. As categorias financeiras de comissão são: pote, produto, padrão, vale e bônus.

## 8. Agenda e regras do app do cliente

| Item | Valor |
|---|---|
| Grade da agenda | 10 em 10 minutos (o SuperApp usa 15, D-43) |
| Expediente dos barbeiros | Segunda a quinta 9h às 19h; sexta 9h às 20h; sábado 9h às 18h; intervalo das 12h às 13h |
| Tolerância de cancelamento pelo cliente | 1 hora antes |
| Penalidade por cancelar depois disso | **2 dias sem poder agendar** (mantido no SuperApp, D-59) |
| Feriados cadastrados | Nenhum |
| Endereço do app do cliente | `cashbarber.com.br/hypebarbeariaofc` |
| Nome do clube no app | "Hype´s Club" |
| Telas de abertura | 3 telas com foto, título e frase; a primeira ainda diz "Mais de 200 homens" |

## 9. Clientes e qualidade dos dados

Cadastro do cliente: nome, e-mail, senha, telefone, data de nascimento, "como conheceu" (cortesia, eventos, Facebook, fachada, Google, indicação, Instagram, panfleto, site, outros), CPF, endereço, notas do cliente, "lembrar ao agendar" e foto. No app, o cadastro exige nome, e-mail, telefone, nascimento, "como conheceu" e senha.

Problemas que a importação precisa tratar (H-107):
- Há clientes cadastrados com **o e-mail e o telefone da própria barbearia** e **nascimento em 01/01/0001**: são preenchimentos para passar pelos campos obrigatórios.
- Há clientes com "kids" no nome: filhos cadastrados como clientes à parte (ver D-34, menores).

## 10. Caixa, financeiro e estoque

| Área | O que o painel mostra |
|---|---|
| Caixas | Um "Caixa Graças", um "Pagamento mensal club" e **um caixa novo para cada dia** (nomeado pela data). Todos fechados |
| Formas de pagamento de comanda | Dinheiro, Pix, Cortesia, Convênio, Outros, Vale presente (à vista); Cartão de crédito, Cartão de débito, GalaxPay, CashPag (a prazo) |
| Financeiro | Contas a pagar e a receber, balanço e saldo zerados; uma conta bancária "TESTE"; uma forma de pagamento de despesa (Pix). **O financeiro do Cashbarber não é usado** |
| Estoque | Produtos com entradas lançadas (a última em 24/11/2026), mas com **saldos negativos** (ex.: um energético com −29). O controle de estoque não é confiável |
| Produtos | Bebidas (refrigerantes, cerveja, energéticos) e cosméticos (linha própria Hype e marcas de terceiros) |
| Bar / Cozinha | Pedidos de bebida feitos pelo profissional na comanda, com botão "Entregar"; há pedidos de setembro ainda não marcados como entregues |

**Para o SuperApp:** o estoque inicial vem de contagem física no dia da virada, não do Cashbarber (H-108). O financeiro não tem nada a migrar.

## 11. Equipe e acessos

- **11 usuários:** 8 profissionais (5 barbeiros, 2 atendentes e 1 massagista) e 3 administradores.
- **Grupos de acesso:** Admin, Recepção, Atendente e Barbeiro.
- **Permissões do profissional:** cadastrar e editar agendamento, mexer em produtos e serviços da comanda, bloquear horário, remover folga, editar notas.
- **Cadastro do profissional:** nome no app, CPF e CNPJ, chave Pix, filial, periodicidade, endereço, contatos de emergência, **contratos**, serviços (comissão e duração), horários, intervalos, folgas e férias, comissão de produtos, opções do pote.
- **Contratos:** nenhum dos 8 profissionais tem contrato cadastrado; o Dashboard mostra isso como pendência. Liga com a P-43.

## 12. Avaliação dos clientes

95 avaliações em 2026, **todas com nota 5**, e nenhuma com comentário escrito pelo cliente. A nota não diferencia ninguém e não serve de base para o NPS do SuperApp (H-109).

## 13. Marketing e WhatsApp

| Item | Situação |
|---|---|
| Mensagens de WhatsApp configuradas | Confirmação de agendamento (com link), link de plano pré-aprovado, aniversário. Campos variáveis: nome e primeiro nome do cliente, e-mail, telefone e nome da empresa, profissional, data, hora, plano |
| Banners do app, empresas parceiras e cupons do clube | Vazios: o benefício de parceiros do Infinity não está no Cashbarber |
| Promoções de serviço | Nenhuma |
| Presentes (cortesias por tempo de assinatura, no PUMP) | Nenhum |
| Cash.IA (atendimento por IA no WhatsApp) e Conexão com a Meta | Extras não contratados |

## 14. Relatórios disponíveis (para a importação, história 0.1.2)

Os relatórios filtrados têm botão **CSV**. Clientes e profissionais têm, além disso, **"Exportar todos"**.

| Grupo | Relatórios |
|---|---|
| Assinaturas | Alterações nas assinaturas; Cancelados por período; Histórico de transações; Quantidade de assinantes; Vendas novas por período; Vendas por origem |
| Financeiro | Estornos; Faturamento; Movimentações; Vendas |
| Clientes | Frequência do cliente; Histórico de agendamentos; Histórico de venda de produtos; Serviços; Período e serviço |
| Marketing e experiência | Aniversariantes; Avaliação; Captação de clientes; Clientes ausentes; Clientes sem preferência; Lista de espera de plano; Novos clientes |
| Profissional | Comissão de produtos; Comissões de serviços; Documentos; Ticket médio de clientes distintos; Ticket médio por atendimento |
| Gestão | Auditorias (agendamentos, agendamentos bloqueados, assinaturas) |
| PUMP | Frequência do cliente; Taxa de retorno; Faturamento consolidado; Crescimento de faturamento |

O histórico de agendamentos tem filtro por status, profissional e origem (App ou Recepção), e status do cliente com os passos do WhatsApp (enviado, confirmado, cancelado via WhatsApp).

Arquivos a baixar na história 0.1.2, quando o dono autorizar: lista de clientes ("Exportar todos"), histórico de agendamentos, histórico de transações das assinaturas, quantidade de assinantes (ativos), cancelados por período, histórico de venda de produtos e comissões de serviços do mês da virada.
