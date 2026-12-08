# 02 · Atendimento na cadeira e registro no caixa

Fase 1 (caixa). O brief pré-corte entra na fase 4, junto com o app do barbeiro.

## Objetivo

Todo atendimento termina registrado no caixa pela atendente, com o que foi feito, o que foi vendido e como foi pago. Esse registro é a fonte única da receita, da contagem de visitas, do pote de comissão e do estoque.

## Visão geral

```mermaid
sequenceDiagram
    participant R as Recepção
    participant S as Sistema
    participant B as Barbeiro
    participant C as Cliente
    C->>R: Chega
    R->>S: Check-in no agendamento
    S-->>B: Brief 10 min antes (fase 4)
    B->>C: Atendimento e ofertas (plano, Head Spa, produto)
    B->>R: Leva o cliente ao balcão e diz o que foi feito e o que ele quer levar
    R->>S: Abre a comanda do atendimento
    S-->>R: Itens do agendamento já na comanda, com o que o plano cobre
    R->>S: Ajusta serviços, inclui produtos
    R->>C: Cobra o que não é coberto
    C->>R: Paga (cartão, Pix, dinheiro)
    R->>S: Registra o pagamento e fecha a comanda
    S->>S: Visita, receita, estoque, pote, linha do tempo
```

## Passos

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Recepção | Faz o check-in quando o cliente chega (processo 01) |
| 2 | Sistema | Na fase 4, envia o brief ao barbeiro 10 minutos antes do horário |
| 3 | Barbeiro | Atende. Pode ofertar plano, Head Spa e produtos, consultando as ofertas no app (fase 4) |
| 4 | Barbeiro | Ao terminar, acompanha o cliente ao balcão e informa à atendente o que foi feito e o que o cliente quer levar |
| 5 | Recepção | Abre a comanda daquele atendimento. Os serviços do agendamento já vêm preenchidos |
| 6 | Sistema | Marca o que o plano cobre (assinante ativo) e o que é cobrado à parte |
| 7 | Recepção | Ajusta serviços se mudou algo, inclui produtos e aplica desconto ou cupom do catálogo |
| 8 | Recepção | Recebe o pagamento e registra o meio: cartão na maquininha, Pix, dinheiro (P-26) |
| 9 | Recepção | Se o cliente quer assinar, segue o processo 03 no mesmo balcão |
| 10 | Sistema | Fecha a comanda e grava os eventos |

## Regras

- **Toda venda é registrada no caixa pela atendente** (questionário 6.3 e 6.9). O barbeiro não registra venda.
- **Todo atendimento passa pelo caixa, mesmo o de assinante sem nada a pagar** `[HIPÓTESE H-10]`. Sem isso, o sistema não sabe que a visita aconteceu, e frequência, healthscore e pote ficam errados. A comanda do assinante pode fechar com valor zero.
- Preços, descontos e o que o plano cobre vêm do catálogo. A recepção não digita preço. `[HIPÓTESE H-11]`: só a gerente pode dar desconto fora do catálogo, com motivo.
- Produto vendido baixa o estoque na hora.
- O barbeiro que fez cada serviço fica registrado no item da comanda, porque é isso que alimenta o pote.
- Gorjeta: fora do escopo até decisão (P-33).

## Exceções

| Situação | O que fazer |
|---|---|
| Cliente sai sem passar no balcão | A comanda fica aberta e aparece no fechamento do caixa como pendência |
| Cliente avulso pede para pagar depois | `[HIPÓTESE H-12]`: não existe fiado; a recepção registra como pendência com responsável e a gerente decide |
| Serviço feito diferente do agendado | A recepção troca o serviço na comanda; o agendamento guarda o original |
| Venda só de produto, sem atendimento | Comanda avulsa, sem agendamento |
| Estorno ou devolução | Só gerente, com motivo; gera lançamento negativo no caixa do dia |
| Sistema fora do ar | A recepção anota em papel e lança depois, com a data e hora reais `[HIPÓTESE H-13]` |

## O que o sistema registra

| Evento | Dados |
|---|---|
| Check-in | hora, quem |
| Atendimento concluído | serviços, barbeiro de cada serviço, coberto pelo plano ou cobrado |
| Compra | produtos, quantidade, preço, desconto, cupom |
| Pagamento no balcão | valor, meio, quem recebeu |
| Movimento de estoque | produto, quantidade, comanda (não vai para a linha do tempo do cliente) |
| Lançamento no caixa | entra no caixa do dia (processo 04) |

## Brief pré-corte (fase 4, resumo)

O brief é lido da linha do tempo: nome, assinante ativo ou avulso, tempo de cliente, número de visitas, último serviço e barbeiro, preferências, profissão, produtos comprados com aviso de recompra e oferta sugerida. Não mostra telefone nem status de pagamento (6.8). Se mostra healthscore é P-12. O detalhe entra no processo próprio na fase 4.
