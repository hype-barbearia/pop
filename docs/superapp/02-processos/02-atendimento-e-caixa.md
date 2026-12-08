# 02 · Atendimento na cadeira e registro no caixa

Fase 1 (caixa e registro do barbeiro no app). O brief pré-corte entra na fase 4.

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
    B->>S: Registra no app o que fez e o que o cliente quer levar
    B->>R: Leva o cliente ao balcão e conta o mesmo (D-18)
    R->>S: Abre a comanda do atendimento
    S-->>R: Comanda pronta com o registro do barbeiro e o que o plano cobre
    R->>S: Confere, ajusta se preciso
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
| 3 | Barbeiro | Atende. Pode ofertar plano, SPA e produtos, consultando as ofertas no app. Se o cliente quer SPA, marca no registro do atendimento ([processo 12](12-venda-do-spa.md)) |
| 4 | Barbeiro | Ao terminar, registra no app o que fez e os produtos que o cliente quer levar. Depois acompanha o cliente ao balcão e conta à atendente o mesmo (D-18) |
| 5 | Recepção | Abre a comanda daquele atendimento, que já vem com o registro do barbeiro (ou, sem ele, com os serviços do agendamento) |
| 6 | Sistema | Marca o que o plano cobre (assinante ativo) e o que é cobrado à parte |
| 7 | Recepção | Confere com o que o barbeiro contou, ajusta se algo mudou e aplica desconto ou cupom do catálogo |
| 8 | Recepção | Recebe o pagamento e registra o meio: cartão na maquininha Rede, Pix na conta da Hype ou dinheiro (D-30) |
| 9 | Recepção | Se o cliente quer assinar, segue o processo 03 no mesmo balcão |
| 10 | Sistema | Fecha a comanda e grava os eventos |

## Regras

- **Toda venda é cobrada e fechada no caixa pela atendente** (questionário 6.3 e 6.9). O barbeiro registra no app o que fez e o que o cliente quer levar (D-18), mas não dá desconto, não recebe pagamento nem fecha a comanda. Depois que a comanda fecha, só a recepção altera.
- **Cortesia** não é forma de pagamento: é desconto de 100% com motivo, liberado pela gerente `[HIPÓTESE H-112]`.
- **Todo atendimento passa pelo caixa, mesmo o de assinante sem nada a pagar** `[HIPÓTESE H-10]`. Sem isso, o sistema não sabe que a visita aconteceu, e frequência, healthscore e pote ficam errados. A comanda do assinante pode fechar com valor zero.
- Preços, descontos e o que o plano cobre vêm do catálogo. A recepção não digita preço, exceto em serviço "a partir de" (Botox Capilar, Platinado): `[HIPÓTESE H-84]` o catálogo tem o mínimo e a recepção digita o valor final. Assinante tem 10% em extras e produtos (D-21). `[HIPÓTESE H-11]`: só a gerente pode dar desconto fora do catálogo, com motivo.
- Produto vendido baixa o estoque na hora.
- O barbeiro que fez cada serviço fica registrado no item da comanda, porque é isso que alimenta o pote.
- Gorjeta: fora do escopo até decisão (P-33).

## Exceções

| Situação | O que fazer |
|---|---|
| Cliente sai sem passar no balcão | A comanda fica aberta e aparece no fechamento do caixa como pendência |
| Cliente avulso pede para pagar depois | `[HIPÓTESE H-12]`: não existe fiado; a recepção registra como pendência com responsável e a gerente decide |
| Serviço feito diferente do agendado | O barbeiro registra o que fez de fato; a recepção confere. O agendamento guarda o original |
| Barbeiro esqueceu de registrar no app | `[HIPÓTESE H-76]`: a atendente lança pelo que ele contou no balcão, e a comanda fica marcada "sem registro do barbeiro" |
| Registro do barbeiro diferente do que ele contou no balcão | Vale o que a atendente confirma com ele; a diferença fica no histórico da comanda |
| Venda só de produto, sem atendimento | Comanda avulsa, sem agendamento |
| Estorno ou devolução | Só gerente, com motivo; gera lançamento negativo no caixa do dia |
| Sistema fora do ar | A recepção anota em papel e lança depois, com a data e hora reais `[HIPÓTESE H-13]` |

## O que o sistema registra

| Evento | Dados |
|---|---|
| Check-in | hora, quem |
| Registro do barbeiro | serviços feitos, produtos pedidos, barbeiro, hora |
| Atendimento concluído | serviços, barbeiro de cada serviço, coberto pelo plano ou cobrado |
| Compra | produtos, quantidade, preço, desconto, cupom |
| Pagamento no balcão | valor, meio, quem recebeu |
| Movimento de estoque | produto, quantidade, comanda (não vai para a linha do tempo do cliente) |
| Lançamento no caixa | entra no caixa do dia (processo 04) |

## Brief pré-corte (fase 4, resumo)

O brief é lido da linha do tempo: nome, assinante ativo ou avulso, tempo de cliente, número de visitas, último serviço e barbeiro, preferências, profissão, produtos comprados com aviso de recompra e oferta sugerida. Não mostra telefone nem status de pagamento (6.8). Se mostra healthscore é P-12. O detalhe entra no processo próprio na fase 4.
