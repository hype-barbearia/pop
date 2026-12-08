# 03 · Assinatura, cobrança recorrente e régua de falha

Fase 1. Gateway: Celcoin (D-06). Os detalhes técnicos dependem da API da Celcoin, já lidos na documentação pública ([celcoin-api](../referencias/levantamentos/celcoin-api.md)); faltam a P-20 e o que só o sandbox confirma (P-27).

## Objetivo

Assinar é simples no balcão e por link; a cobrança acontece sozinha na data de adesão; uma falha nunca passa despercebida; e cancelar ou trocar de plano sempre passa pela gerente, com motivo registrado.

## Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> Pendente: link aberto
    [*] --> Ativa: assinou no balcão (dados de cobrança vinculados)
    Pendente --> Ativa: dados de cobrança vinculados pelo link
    Pendente --> Expirada: link não concluído no prazo
    Expirada --> [*]
    Ativa --> Ativa: cobrança mensal aprovada
    Ativa --> EmFalha: cobrança falhou
    EmFalha --> Ativa: pagamento regularizado
    EmFalha --> Suspensa: 3ª falha
    Suspensa --> Ativa: pagamento regularizado (reativação)
    Ativa --> Cancelada: pedido confirmado pela gerente
    Suspensa --> Cancelada: pedido ou 30 dias sem pagamento (D-27)
    Ativa --> Pausada: ajuste manual da gerente
    Pausada --> Ativa: fim da pausa
    Cancelada --> [*]
```

A máquina de estados completa fica na etapa 5. Aqui está o processo.

## 1. Assinar no balcão

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Recepção | Na ficha do cliente (ou na comanda), escolhe "Assinar" e o plano |
| 2 | Recepção | Confere nome, telefone, CPF e e-mail (a Celcoin exige CPF e e-mail) |
| 3 | Cliente | Vincula os dados de cobrança no link da Celcoin, aberto no próprio celular ou num tablet do balcão `[HIPÓTESE H-89]`: cartão de crédito para recorrência, ou Pix `[HIPÓTESE H-14]` (renovação mensal por Pix depende da Celcoin) |
| 4 | Sistema | Dados vinculados: assinatura **ativa** e conversão registrada (D-11); cria a assinatura na Celcoin com cobrança todo mês na data de hoje |
| 5 | Sistema | Consentimento perguntado (texto aprovado, D-42); boas-vindas (C11, fase 2). O resultado da 1ª cobrança segue a régua normal |

## 2. Assinar por link

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Recepção ou IA (fase 2) | Gera o link de assinatura do plano para o cliente |
| 2 | Cliente | Abre o link, preenche os dados e o cartão na página de pagamento |
| 3 | Sistema | Link aberto e não concluído: lembra depois de 1 hora e de 24 horas (C10, fase 2) |
| 4 | Celcoin | Avisa o resultado da 1ª tentativa de cobrança pelo link. A Celcoin não manda um aviso separado de cartão vinculado: esse aviso, aprovado ou não, marca a vinculação e a conversão (D-11) |
| 5 | Sistema | Assinatura ativa e conversão registrada (D-11); recepção avisada; boas-vindas. A 1ª cobrança segue a régua normal |

## 3. Cobrança mensal

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Celcoin | Cobra o cartão na data de adesão de cada mês |
| 2 | Celcoin | Avisa o resultado por webhook |
| 3 | Sistema | Aprovado: lança a receita, alimenta o pote, envia o comprovante (F1) |
| 4 | Sistema | Falhou: inicia a régua |

Se a data de adesão é dia 29, 30 ou 31, a cobrança dos meses mais curtos cai no último dia do mês `[HIPÓTESE H-15]`, conforme a Celcoin permitir.

## 4. Régua de falha

```mermaid
flowchart LR
    F1[1ª falha] --> A1[Alerta à gerente<br/>mensagem ao cliente com link para atualizar o cartão ou pagar por Pix]
    A1 --> F2[2ª falha]
    F2 --> A2[Novo aviso ao cliente<br/>tarefa para a recepção ligar]
    A2 --> F3[3ª falha]
    F3 --> A3[Suspende o plano<br/>cliente agenda como avulso<br/>entra na fila da gerente]
    A1 -. pagou .-> OK[Ativa]
    A2 -. pagou .-> OK
    A3 -. pagou .-> RE[Reativada]
```

Regras:
- A barbearia é avisada já na 1ª falha; o plano é suspenso na 3ª (5.9).
- O intervalo entre as tentativas fica com o SuperApp, que pede a nova tentativa pela API da Celcoin; confirmar no sandbox se ela também tenta sozinha, para não cobrar em dobro (P-27). `[HIPÓTESE H-16]`: tentativas a cada 3 dias, suspensão no 7º dia após a 1ª falha.
- Durante a falha o assinante continua atendido como assinante, até a suspensão `[HIPÓTESE H-17]`.
- Suspenso: agendamentos futuros continuam, mas passam a ser cobrados como avulso; a recepção vê o aviso na comanda.
- Na fase 1, sem WhatsApp API, as mensagens ao cliente saem pela recepção com um botão que abre o WhatsApp com o texto pronto (D-41).

## 5. Reativação

Pagamento regularizado (pelo link, por Pix ou cartão novo) → assinatura ativa de novo, cliente avisado (F5). `[HIPÓTESE H-18]`: a data de cobrança passa a ser a data da regularização.

## 6. Troca de plano e cancelamento

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Cliente | Pede no balcão, na conversa ou pelo App Hype (que leva ao WhatsApp da gerente) |
| 2 | Atendente | Se a gerente não está, só registra o pedido; não resolve (D-28) |
| 3 | Sistema | Cria a tarefa para a gerente, com prazo |
| 4 | Gerente | Fala com o cliente, registra o **motivo** (obrigatório, lista configurável) e apresenta a oferta de retenção configurada |
| 5a | Gerente | Cliente aceita a oferta: registra a retenção |
| 5b | Gerente | Troca de plano: altera o plano; vale a partir da próxima cobrança (D-26) |
| 5c | Gerente | Cancelamento: confirma; o sistema encerra a cobrança na Celcoin |
| 6 | Sistema | Confirma ao cliente; agenda o contato de reativação para 60 dias depois (F8) |

Regras:
- Sem fidelidade, multa ou aviso prévio (5.10).
- O motivo do cancelamento é obrigatório (5.12).
- O cancelado usa o plano até o fim do mês já pago (D-25): o cancelamento na Celcoin é agendado para a data da próxima cobrança.

Reajuste de preço para quem já é assinante: no Cashbarber, 23 dos 79 cancelamentos de 2026 tiveram esse motivo. No SuperApp, o reajuste de quem já é assinante só é feito pela gerente, assinante por assinante; o preço novo do plano vale para quem assina depois (D-58). Ela fala antes com o assinante e o novo valor vale na cobrança seguinte `[HIPÓTESE H-113]`. A lista inicial de motivos de cancelamento é a do Cashbarber `[HIPÓTESE H-106]`.

## 7. Pausa

Só por ajuste manual da gerente (5.11), com motivo e data de retorno. Durante a pausa não há cobrança nem uso do plano. `[HIPÓTESE H-20]`: a cobrança volta na data de retorno.

## Exceções

| Situação | O que fazer |
|---|---|
| Webhook da Celcoin não chega | A conciliação diária (processo 04) encontra a diferença e alerta a gerente |
| Cliente paga em duplicidade | Gerente estorna pela Celcoin; o sistema registra o estorno |
| Cartão perto de vencer | Pedido de atualização antes da próxima cobrança (F6), se a Celcoin informar a validade |
| Cliente quer pagar a mensalidade no balcão | `[HIPÓTESE H-21]`: permitido; a recepção registra o pagamento e o sistema marca o mês como pago na Celcoin (a API permite: status `payExternal`) |
| Chargeback | Gerente trata caso a caso; assinatura vai para falha |

## O que o sistema registra

| Evento | Dados |
|---|---|
| Assinatura criada | plano, canal (balcão ou link), quem, data de adesão, id na Celcoin |
| Cobrança | mês de referência, valor, tentativa, resultado, motivo da falha |
| Falha, suspensão, reativação | tentativa, data, quem foi avisado |
| Troca de plano | plano anterior, novo, motivo, vigência |
| Pedido de cancelamento | canal, quem registrou, motivo |
| Retenção ou cancelamento | oferta apresentada, resultado, quem |
| Pausa | início, fim, motivo, quem |
| Consentimento | data, canal, texto aceito |
