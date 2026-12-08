# 04 · Fechamento de caixa, conciliação e comissões

Fase 1, inteiro: pote, metas e ranking entram junto com a virada (D-16), porque o Cashbarber sai, os barbeiros continuam recebendo e emitindo nota, e o time precisa ver comissão e metas o quanto antes (D-05, D-08, P-31).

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
| Maquininha e Pix × caixa | Total de cartão e Pix do caixa fechado × extrato da maquininha e do banco (P-26) |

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

## 4. Fechamento quinzenal de comissões (pote)

```mermaid
flowchart TD
    Q[Dia 15 ou último dia do mês] --> R[Sistema reúne a quinzena:<br/>atendimentos por barbeiro, receita de avulsos,<br/>mensalidades, produtos, Head Spa]
    R --> P[Aplica as regras do pote]
    P --> G[Prévia para a gerente]
    G --> C{Confere?}
    C -- ajuste --> AJ[Ajuste manual com motivo] --> G
    C -- ok --> D[Dono aprova]
    D --> PUB[Publica no app do barbeiro e no painel]
    PUB --> NF[Valor de cada barbeiro vira o valor da nota do parceiro]
    NF --> E[Barbeiro emite a NFS-e e envia<br/>fluxo que já existe no POP]
```

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Sistema | Fecha a quinzena: dia 1 a 15 no dia 15; dia 16 ao fim no último dia (já é o calendário das notas no POP) |
| 2 | Sistema | Calcula o pote com as regras configuradas |
| 3 | Gerente | Confere a prévia; pode lançar ajuste com motivo |
| 4 | Dono | Aprova |
| 5 | Sistema | Publica para cada barbeiro o valor e o detalhe; grava o valor da nota em `nf_valores` (D-08) |
| 6 | Barbeiro | Recebe o aviso, emite a NFS-e e envia número e arquivo (processo que já existe) |
| 7 | Gerente | Confere a nota e aceita ou recusa com motivo (já existe) |
| 8 | Dono ou gerente | Paga e registra o pagamento em contas a pagar |

Regras:
- **O pote não está definido.** O dono vai mandar a tabela com as variáveis (pendência do blueprint). Até lá o desenho só garante que o sistema guarda, para cada item, o que o pote costuma precisar: barbeiro, serviço, valor cobrado ou coberto pelo plano, produto, data, se é assinante.
- Como a receita das assinaturas é dividida entre os barbeiros que atenderam o assinante é a parte central do pote (5.14).
- O barbeiro vê valor acumulado, ranking, metas e possibilidades (5.15), todos na fase 1 (D-16). "Possibilidades" é uma simulação: quanto ele recebe se fizer mais atendimentos, vendas ou Head Spa até o fim da quinzena `[HIPÓTESE H-71]`.
- Metas são definidas pelo dono por barbeiro e por período, num cadastro próprio (P-45).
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
