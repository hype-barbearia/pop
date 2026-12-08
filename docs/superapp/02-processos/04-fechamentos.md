# 04 · Fechamento de caixa, conciliação e comissões

Fase 1, inteiro: pote, metas e ranking entram junto com a virada (D-16), porque o Cashbarber sai, os barbeiros continuam recebendo e emitindo nota, e o time precisa ver comissão e metas o quanto antes (D-05, D-08, D-22).

## 1. Fechamento do caixa do dia

```mermaid
flowchart TD
    A[Fim do expediente] --> B[Sistema lista comandas abertas]
    B --> C{Alguma aberta?}
    C -- sim --> D[Recepção resolve: fecha ou registra pendência]
    D --> B
    C -- não --> E[Sistema mostra o esperado por meio de pagamento]
    E --> F[Atendente informa o contado:<br/>dinheiro na gaveta, total da maquininha, Pix recebidos]
    F --> G{Bate?}
    G -- sim --> H[Caixa fechado]
    G -- não --> I[Diferença com justificativa obrigatória]
    I --> H
    H --> J[Gerente confere]
    J --> K[Resumo para dono e gerente F9]
```

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Atendente | No fim do dia, abre o fechamento |
| 2 | Sistema | Lista comandas abertas e pendências; não deixa fechar com comanda aberta sem destino |
| 3 | Sistema | Mostra o total esperado por meio: dinheiro, cartão (maquininha), Pix, mensalidades da Celcoin |
| 4 | Atendente | Informa o contado em cada meio |
| 5 | Sistema | Calcula a diferença; diferença exige justificativa |
| 6 | Gerente | Confere: aprova ou devolve para a atendente |
| 7 | Sistema | Envia o resumo ao dono e à gerente: faturamento por tipo, assinaturas novas, falhas, cancelamentos (F9) |

Regras:
- O POP já tem o checklist de fechamento da loja. O fechamento do caixa vira um item desse checklist, que só fica marcado quando o caixa está fechado no sistema `[HIPÓTESE H-22]`. Assim a gerente confere num lugar só.
- `[HIPÓTESE H-23]`: existe fundo de troco fixo na gaveta, configurável, que não entra no faturamento.
- Caixa fechado não aceita lançamento novo. Correção depois do fechamento é feita pela gerente, como ajuste com motivo.
- Sábado fecha às 18h (já configurado no POP).

## 2. Conciliação

Dois lados, rodando todo dia às 6h (F10):

| Fonte | O que compara |
|---|---|
| Celcoin × sistema | Cada cobrança aprovada, falha ou estorno na Celcoin tem o mesmo registro no sistema, e vice-versa |
| Maquininha e Pix × caixa | Total de cartão e Pix do caixa fechado × extrato da maquininha Rede e do banco (D-30, H-80) |

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Sistema | Busca as transações do dia anterior na Celcoin (e na maquininha, se houver integração) |
| 2 | Sistema | Casa cada transação com um lançamento |
| 3 | Sistema | O que não casou vai para uma lista de divergências |
| 4 | Gerente | Recebe o alerta, trata cada item: lança o que faltou, corrige ou marca como explicado |

## 3. Contas a pagar e a receber

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Gerente ou dono | Lança a despesa com categoria, valor, vencimento e anexo |
| 2 | Sistema | Avisa vencimentos próximos |
| 3 | Gerente ou dono | Marca como paga, com data e meio |

Contas a receber nascem sozinhas: mensalidades previstas na Celcoin e pendências do caixa. As categorias formam o plano de contas que vai para o DRE e para o contador (fase 4). `[HIPÓTESE H-24]`: quem lança despesa é a gerente e o dono; a atendente não.

## 4. Fechamento das comissões (pote, avulsos e produtos)

```mermaid
flowchart TD
    Q1[Dia 15] --> A1[Comissão dos avulsos<br/>da 1ª quinzena]
    Q2[Último dia do mês] --> A2[Comissão dos avulsos<br/>da 2ª quinzena]
    Q2 --> P[Pote do mês:<br/>faturamento das assinaturas × 35%<br/>÷ fichas do mês]
    A1 --> G[Prévia para a gerente]
    A2 --> G
    P --> G
    G --> C{Confere?}
    C -- ajuste --> AJ[Ajuste manual com motivo] --> G
    C -- ok --> D[Dono aprova]
    D --> PUB[Publica no app do barbeiro e no painel]
    PUB --> NF[Valor de cada barbeiro vira o valor da nota do parceiro]
    NF --> E[Barbeiro emite a NFS-e e envia<br/>fluxo que já existe no POP]
```

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Sistema | Fecha o período (D-38). No dia 15: só a comissão dos avulsos da 1ª quinzena. No último dia do mês: o pote do mês mais os avulsos da 2ª quinzena. A nota do parceiro continua quinzenal |
| 2 | Sistema | Calcula o pote com as regras configuradas |
| 3 | Gerente | Confere a prévia; pode lançar ajuste com motivo |
| 4 | Dono | Aprova |
| 5 | Sistema | Publica para cada barbeiro o valor e o detalhe; grava o valor da nota em `nf_valores` (D-08) |
| 6 | Barbeiro | Recebe o aviso, emite a NFS-e e envia número e arquivo (processo que já existe). O sócio não emite: o valor dele sai como pró-labore (D-62, `[HIPÓTESE H-116]`) |
| 7 | Gerente | Confere a nota e aceita ou recusa com motivo (já existe) |
| 8 | Dono ou gerente | Paga e registra o pagamento em contas a pagar |

Regras:
- **O pote segue a regra de hoje** (D-22, [como o Cashbarber calcula](../referencias/levantamentos/pote-cashbarber-2026-11.md)):
  - pote = tudo o que foi efetivamente faturado no mês com assinaturas × percentual do pote (35%) (D-45). A base é a de hoje no Cashbarber, "bruto − estornos" `[HIPÓTESE H-100]`: saem cashback, chargeback, estorno e tarifa de chargeback; taxas e antecipação não saem. Ajuste de receita com motivo `[HIPÓTESE H-85]`;
  - só os atendimentos enquadrados no plano, feitos para assinantes, geram fichas (acabamento 15, barba 30, cabelo 40, cabelo e barba 60);
  - cada barbeiro recebe a parte do pote igual à parte das fichas que fez;
  - a comissão diferenciada de um barbeiro (hoje, +5 pontos no pote e 45% nos avulsos, `[HIPÓTESE H-101]`) é paga pela barbearia, fora do pote;
  - durante o mês o barbeiro vê o pote em fichas; o valor em reais só sai no fechamento `[HIPÓTESE H-99]`.
- Percentual, fichas por serviço, comissão diferenciada e período são **parâmetros versionados**; o fechamento guarda a versão usada.
- **Avulsos e produtos** (D-49): 35% para o barbeiro nos serviços avulsos que ele faz (`[HIPÓTESE H-96]`: corte, barba e tratamentos) e 15% nos produtos. Na virada fica a regra de hoje. O bônus por meta entra depois como pontos percentuais extras no mês, como a comissão diferenciada, quando a revisão trabalhista liberar (P-43). No SPA (D-55): o Head Spa paga 25% para quem faz (atendente CLT ou massagista PJ) e as massagens pagam 35% à massagista.
- O cálculo da fase 1 tem de bater, centavo a centavo, com o relatório de novembro do Cashbarber, refeito no ambiente de teste.
- O barbeiro vê valor acumulado, ranking, metas e possibilidades (5.15), todos na fase 1 (D-16). "Possibilidades" é uma simulação: quanto ele recebe se fizer mais atendimentos, vendas ou Head Spa até o fim da quinzena `[HIPÓTESE H-71]`.
- Metas são personalizadas todo mês por barbeiro, a partir de um norte básico (D-35, H-77).
- Quinzena publicada não muda. Correção entra como ajuste na quinzena seguinte `[HIPÓTESE H-25]`.
- Contestação do barbeiro: P-30.

## O que o sistema registra

| Registro | Dados |
|---|---|
| Fechamento de caixa | dia, esperado e contado por meio, diferença, justificativa, quem fechou, quem conferiu |
| Divergência de conciliação | fonte, transação, valor, tratamento, quem |
| Conta a pagar | categoria, valor, vencimento, pagamento, anexo |
| Fechamento quinzenal | quinzena, regra do pote usada (versão), valor por barbeiro, ajustes, quem aprovou |

Nada disso vai para a linha do tempo do cliente, exceto o que já foi registrado no atendimento.
