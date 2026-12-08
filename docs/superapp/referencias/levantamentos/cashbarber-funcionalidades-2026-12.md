# Estudo das funcionalidades do Cashbarber (08/12/2026)

O que o Cashbarber oferece, o que a Hype usa de fato e onde cada coisa fica no SuperApp. Feito a partir da leitura do painel (versão 2026.12.08), do PUMP e das telas públicas do app do cliente. Os dados da Hype estão no [levantamento](cashbarber-levantamento-2026-12.md).

Plano contratado: **Cashbarber Essential** (R$ 5.000 por ano). Módulos marcados com cadeado são do plano **Full** e aparecem só como demonstração.

## 1. Mapa do sistema

```mermaid
flowchart LR
    subgraph OP[Operação]
        AG[Agenda] --- AS[Assinaturas e CashPag]
        AS --- CX[Caixa e comandas]
        CX --- BAR[Bar / Cozinha]
        FI[Financeiro] --- GE[Gestão: clientes, estoque,<br/>comissões, auditorias]
        GE --- MK[Marketing: banners, clube,<br/>WhatsApp, promoções]
    end
    subgraph IN[Inteligência]
        DA[Dashboard] --- PR[Profit]
        PR --- RE[Relatórios]
        RE --- SO[Sonar]
    end
    subgraph SU[Subs]
        PRI[Price] --- POT[Pote]
        POT --- PUL[Pulse 🔒]
        PUL --- REP[Reprice 🔒]
    end
    subgraph PE[Performance]
        PA[Pace] --- PU[PUMP]
        PU --- RA[Radar 🔒]
    end
    subgraph AD[Extras]
        IA[Cash.IA 🔒] --- ME[Conexão com a Meta 🔒]
    end
    APP[App do cliente] --> AG
    APB[App do profissional] --> AG
    OP --> IN
```

Legenda da coluna "Hype usa": **Sim** (uso diário), **Pouco** (configurado mas parado, ou dados ruins), **Não** (vazio ou bloqueado).

## 2. Operação

### Agenda

| Funcionalidade | Hype usa | No SuperApp |
|---|---|---|
| Agenda do dia em colunas por profissional, grade de 10 minutos, ocupação % por profissional | Sim | Agenda do dia (1.2.1), grade de 15 minutos (D-43) |
| Contadores do dia: agendamentos, com clube, sem clube, chegaram, faltaram, comandas abertas | Sim | Agenda do dia e resumo do dia (1.6.4) |
| Filtros: quem trabalha hoje, todos, com agenda cheia; visão detalhada ou resumo | Sim | Agenda do dia |
| Novo agendamento: cliente, data, início e término, filial, profissional ou "sem preferência", serviços | Sim | Agendar (1.2.2). O desenho exige escolher o barbeiro (processo 01) |
| Bloqueio de horário como tipo de agendamento | Sim | Ausência e grade (1.1.1, 1.2.6) |
| No agendamento: aviso de plano ativo, itens para recompra, últimos 3 agendamentos, histórico de alterações | Sim | Brief e linha do tempo do cliente (0.4.3) |
| Ações: marcar chegou, marcar faltou, enviar confirmação por WhatsApp, confirmar, abrir comanda, finalizar, excluir | Sim | Agenda (1.2.4, 1.2.5) e comanda (1.3.1) |
| Horários de feriado | Não (vazio) | Grade da semana publicada pela gerente (1.1.1) e dias fechados do POP |
| Tolerância de cancelamento (1 hora) e **penalidade** (cliente fica 2 dias sem agendar) | Sim | Tolerância e penalidade iguais (1.2.3, D-59) |

### Assinaturas (CashPag)

| Funcionalidade | Hype usa | No SuperApp |
|---|---|---|
| Cadastro do plano: valor, "valor cheio", cor, cashback, quantidade disponível, bloqueio após assinar, serviços simultâneos, periodicidade, contrato, descontos por categoria e por serviço, usos no mês, profissionais, dias de gratuidade, descontos em produtos | Sim | Cadastro de planos (0.6.2), com o modelo de dias da semana (D-44) |
| Exibição de planos no app, com marca "mais vendido" | Sim | App do cliente (fase 5) e link de assinatura (1.5.3) |
| Cliente pré-aprovado: a equipe cadastra e o cliente recebe link para o cartão | Sim, com 32 erros parados | Link de assinatura (1.5.3, D-40) e fila de tarefas (1.4.1) |
| Cliente pré-cancelado | Pouco | Pedido de cancelamento com a gerente (1.4.2, D-25) |
| Alterar assinaturas em lote: novo valor (todas ou só a próxima fatura) e novo dia de cobrança | Sim (reajuste) | Só a gerente, um a um (D-58) |
| Calendário de assinaturas (cobranças previstas por dia) e calendário de recebíveis | Sim | Fluxo de caixa previsto (1.8.2) |
| Contratos ativos, inadimplentes com "forçar recobrança" | Sim | Régua de cobrança (1.5.5) e retentativa pela API (P-27) |
| Dashboard CashPag, saldo, saque por Pix, transações | Sim | Não precisa: com conta Celcoin direta, o dinheiro cai na conta da Hype |

### Caixa, comandas e bar

| Funcionalidade | Hype usa | No SuperApp |
|---|---|---|
| Caixas com abertura, entrada, saída e fechamento | Sim, com um caixa novo criado para cada dia | Fechamento do caixa do dia (1.6.1, 1.6.2), sem criar caixa à mão |
| Comanda: agendamentos, serviços com profissional e desconto, produtos, totais, forma de pagamento | Sim | Comanda (1.3.1 a 1.3.6) |
| Formas de pagamento: dinheiro, Pix, cartões, cortesia, convênio, vale-presente, "outros", GalaxPay, CashPag | Sim | Rede, Pix e dinheiro (D-30). Cortesia: H-112 |
| Bar / Cozinha: o profissional pede bebida para o cliente e a recepção marca "entregue" | Pouco (pedidos de setembro sem baixa) | Produto na comanda, lançado pelo barbeiro (1.3.7) |

### Financeiro

| Funcionalidade | Hype usa | No SuperApp |
|---|---|---|
| Contas a pagar e a receber, despesas e receitas, balanço, categorias, contas bancárias, formas de pagamento de despesa | Não (tudo zerado) | Despesas e fluxo de caixa (1.8.1, 1.8.2), exportação ao contador (1.8.3) |

### Gestão

| Funcionalidade | Hype usa | No SuperApp |
|---|---|---|
| Clientes: cadastro, "como conheceu", notas, **"lembrar ao agendar"**, foto, exportar todos | Sim | Ficha do cliente (0.4.2, 0.4.3, 0.4.5). "Lembrar ao agendar": H-111 |
| Estoque: entradas e saídas, estoque atual, mínimo, valor e potencial de venda | Pouco (saldos negativos) | Produtos, ajuste e contagem (0.6.3, 1.3.8, 1.3.9) |
| Gerar comissões: período, rascunho, conferência, envio ao app do profissional, pagamento; ranking; parametrização de dias de pagamento e da conta que paga | Sim | Fechamento (1.9.1 a 1.9.3, D-38). Ranking depende da P-43 |
| Auditorias: agendamentos, bloqueios e assinaturas | Pouco | Relatório de ações sensíveis (05-permissoes) |

### Marketing

| Funcionalidade | Hype usa | No SuperApp |
|---|---|---|
| Banners do app do cliente | Não | App do cliente (fase 5) |
| Clube do assinante: banners, empresas parceiras, cupons e uso dos cupons | Não | Parcerias do Infinity (processo 09) |
| Configurações de WhatsApp: confirmação, link de plano, aniversário, com campos variáveis | Sim | Mensagens (processo 07; D-41 antes da fase 2) |
| Promoções de serviço com período | Não | Descontos e ofertas (0.6.4) |

## 3. Inteligência e indicadores

| Módulo | O que faz | Hype usa | No SuperApp |
|---|---|---|---|
| Dashboard | Faturamento do mês, mês passado e ano; ocupação contra meta; planos ativos, vendidos e cancelados; ticket médio; "precisa de ação hoje" (erros de pré-aprovação, inadimplentes, estoque mínimo, contratos de profissionais); origem dos agendamentos; clientes que mais compram; recompra prevista; presentes vencidos; aniversariantes com botão de WhatsApp | Sim | Painel do dono (D-42) e fila de tarefas (1.4.1) |
| Profit | Margem de contribuição por serviço e produto, ponto de equilíbrio, premissas de comissão, impostos e taxa de cartão | Pouco | Fase 4 (DRE completo) |
| Relatórios | 29 relatórios com CSV (lista no levantamento) | Sim | Relatórios por processo; exportação na 1.8.3 |
| Sonar | Compara a barbearia com 45 pares, a cidade, o estado e o Brasil, com base em todos os clientes do Cashbarber | Leitura | **Não tem equivalente**: depende de uma base de outras barbearias |
| Price | Simulador de preço de planos | Não | Fora do escopo |
| Pote | Distribuição guardada por período e filial, com histórico, reabertura e valor de 100 fichas | Sim | Pote (1.9.2, D-45) |
| Pulse 🔒 | Frequência dos assinantes no mês: quem pagou e não veio, quem usa além da conta | Não | Ponto ótimo de uso no healthscore (D-44, H-87) |
| Reprice 🔒 | Régua de desconto e simulação de reajuste | Não | Não precisa (D-58) |
| Pace | Meta do mês por unidade, em duas quinzenas, com ritmo diário nos últimos 5 dias, "modo palco" e imagem para o grupo | Não (sem meta configurada) | Metas mensais (D-35, 1.9.4) |
| PUMP | Painel de rede com faturamento consolidado, clientes atendidos, avaliações, ticket por profissional e unidade, presentes por tempo de assinatura | Leitura | Painel do dono; uma unidade só (D-48) |
| Radar 🔒 | Operação ao vivo por unidade | Não | — |
| Cash.IA 🔒 e Conexão com a Meta 🔒 | IA no WhatsApp oficial e integração com a Meta | Não | Processo 07 (IA e humano) e processo 06 (leads) |

## 4. Apps

| App | O que se viu | No SuperApp |
|---|---|---|
| App do cliente (`cashbarber.com.br/hypebarbeariaofc`) | 3 telas de abertura, cadastro obrigatório antes de qualquer coisa (nome, e-mail, telefone, nascimento, "como conheceu", senha), menu com Início, Agenda, Clube, Plano e Perfil; na tela inicial, plano ativo, destaque do clube e próximos agendamentos. Responde por 25,7% dos agendamentos e por quase nenhuma venda de plano | App Hype (fase 5). Até lá, agendamento pela recepção e link de assinatura |
| App do profissional | Usa o "nome no app" do cadastro; recebe o fechamento de comissão; permissões finas (agendar, editar, comanda, bloquear horário, folga, notas) | App do barbeiro (1.2.7, 1.3.7, 1.9.3) |

## 5. O que o Cashbarber tem e o desenho ainda não tem

| Funcionalidade | Por que importa para a Hype | Encaminhamento |
|---|---|---|
| Reajuste de preço das assinaturas ativas, em lote | 23 dos 79 cancelamentos de 2026 foram por reajuste | Só a gerente, um a um (D-58) |
| Penalidade por cancelamento tardio (2 dias sem agendar) | Está ligada hoje | Mantida (D-59) |
| Prazo de recompra por serviço (barba 7 dias, sobrancelha 7, pigmentação 20...) | Alimenta a lista de 155 clientes com recompra vencida | H-110 |
| "Lembrar ao agendar" na ficha do cliente | Aviso que aparece para a recepção ao marcar | H-111 |
| Cortesia, convênio e vale-presente como forma de pagamento | Existem no cadastro; o desenho só tem Rede, Pix e dinheiro | H-112 |
| Contatos de emergência e contratos no cadastro do profissional | Nenhum contrato cadastrado hoje | Contrato no cadastro do parceiro (0.9.1) e P-43 |
| Comparação com outras barbearias (Sonar) | Referência externa de desempenho | Sem equivalente; só se a Hype assinar algum serviço de benchmark |

## 6. O que a Hype não usa e não precisa levar

- Financeiro do Cashbarber (zerado), Bar / Cozinha, banners e clube, promoções, presentes, Price, Cash Indica e Skills (cursos).
- Módulos do plano Full (Pulse, Reprice, Radar) e extras não contratados (Cash.IA, Meta).
- Caixa aberto e fechado à mão a cada dia: o SuperApp fecha o caixa por data.

## 7. Lições para o desenho

1. **Venda de plano é presencial.** Pelo app saíram 3 vendas em quatro meses. O link de assinatura (D-40) e o balcão são o caminho principal; o app do cliente pode esperar a fase 5.
2. **O link de cartão falha em silêncio.** 32 pré-aprovações com erro técnico, sem ninguém tratar. No SuperApp, link não pago vira tarefa com prazo (1.4.1).
3. **Cobrança recusada e reajuste derrubam a base.** Outubro teve 32 cancelamentos. A régua de cobrança (1.5.5) e o reajuste feito só pela gerente (D-58) pesam mais que qualquer outra tela.
4. **Dados obrigatórios geram dados falsos.** Campos obrigatórios no cadastro levaram a e-mail e telefone da barbearia e nascimento 01/01/0001. No SuperApp, só o telefone é obrigatório (0.4.2), e a importação limpa esses valores (H-107).
5. **Avaliação sem atrito não mede nada.** Todas as notas são 5. O NPS do SuperApp (processo 08) precisa de pergunta aberta e de envio depois do atendimento.
6. **Configuração diferente da prática.** O Cashbarber está configurado para pagar comissão no dia 5; a Hype paga dia 15 e no fim do mês (D-38). No SuperApp, os parâmetros nascem com a prática real.
