# 12 · Venda do SPA (Head Spa, Quick Massage e massagens)

Pedido do dono em 08/12/2026 (D-50). Entra por partes: agenda, balcão e oferta na cadeira na fase 1; conversa e lembrete de retorno na fase 2; anúncios, funil e campanhas na fase 3; gatilhos de relacionamento na fase 4.

## Objetivo

Vender os procedimentos do SPA para quem já vem cortar e para quem chega só pelo SPA, sem depender da memória de ninguém: o sistema lembra quem nunca fez, quem está na hora de voltar e quem chegou por um anúncio do SPA, e cada venda fica ligada à origem.

## O que é o SPA

Os procedimentos do grupo "Head Spa e massagens" do [catálogo](../referencias/levantamentos/catalogo-2026-12.md):

| Procedimento | Durações e preços |
|---|---|
| Hype Head Spa | 15 min R$ 39,90 · 30 min R$ 66,90 |
| Quick Massage | 15 min R$ 39,90 · 30 min R$ 66,90 |
| Massagem Relaxante na Maca | 30 min R$ 84,90 · 50 min R$ 139,90 |
| Liberação Miofascial / Massagem Desportiva | 60 min R$ 180,00 |

Nenhum deles faz parte dos planos. O assinante tem 10% de desconto, como em todo serviço extra (D-21).

**Quem faz (D-54, revisa a D-51):**

| Quem | Vínculo | Faz no SPA | Comissão hoje |
|---|---|---|---|
| Massagista | PJ, com fixo | Head Spa e massagens; **prioridade em tudo do SPA**. Também lava cabelo, dentro do fixo | 25% no Head Spa e 35% nas massagens (D-55) |
| 2 atendentes | CLT | Head Spa e lavagem de cabelo, além de organizar a barbearia e atender os clientes | 25% no Head Spa (D-55) |

**Quantos ao mesmo tempo:** até 3 (D-52). **Condições:** só os 10% do assinante, sem pacote (D-53).

Como as atendentes também cuidam do balcão, a agenda só usa uma atendente no SPA quando a massagista está ocupada ou ausente (D-56), e só se ficar alguém no balcão `[HIPÓTESE H-98]`.

## Visão geral: por onde a venda chega

```mermaid
flowchart TD
    subgraph Entradas
        CA[Na cadeira:<br/>barbeiro oferece] --> RB[Barbeiro registra no app<br/>cliente quer SPA]
        BA[No balcão:<br/>sistema sugere ao fechar a comanda]
        AN[Anúncio do SPA<br/>código IG-HS] --> CV[Conversa no WhatsApp]
        CS[Campanha ou gatilho:<br/>nunca fez, hora de voltar,<br/>retenção] --> CV
        PE[Cliente pede<br/>na conversa ou no balcão]
    end
    RB --> OP[Oportunidade no funil do SPA]
    BA --> OP
    CV --> OP
    PE --> OP
    OP --> Q{Encaixa agora?}
    Q -- sim --> EN[Encaixe no mesmo dia,<br/>antes ou depois do corte]
    Q -- não --> AG[Agenda outro dia]
    EN --> AT[Procedimento]
    AG --> AT
    AT --> PG[Paga no caixa<br/>assinante com 10%]
    PG --> CONV[Convertido: venda do SPA]
    CONV --> NPS[Nota depois do procedimento]
    CONV --> RET[Lembrete de retorno<br/>depois de X dias]
    RET --> CV
```

## Passos

### 1. Na cadeira (fase 1)

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Barbeiro | Oferece o SPA durante o atendimento, consultando as ofertas no app (questionário 6.11) |
| 2 | Barbeiro | Se o cliente topa, marca no registro do atendimento "quer fazer SPA" e qual procedimento (D-18) |
| 3 | Recepção | Vê o pedido na comanda e oferece o horário: encaixe agora, se houver horário livre no SPA, ou outro dia |
| 4 | Sistema | Grava a oferta com o barbeiro que indicou `[HIPÓTESE H-92]`, para metas e ranking |

### 2. No balcão (fase 1)

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Sistema | Ao abrir a comanda ou a ficha, mostra uma sugestão `[HIPÓTESE H-95]`: "nunca fez SPA", "último SPA há mais de `{spa_retorno_dias}` dias" ou "veio por anúncio do SPA e ainda não fez" |
| 2 | Recepção | Oferece com a condição do catálogo (assinante: 10%) |
| 3 | Recepção | Aceitou: agenda (encaixe ou outro dia). Recusou: marca "não quis", e a sugestão some por `{spa_sugestao_pausa_dias}` dias |

### 3. Pela conversa (fase 2) e por anúncio (fase 3)

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Cliente | Clica no anúncio do SPA e manda a mensagem pré-preenchida com o código [IG-HS] (plano de CRM) |
| 2 | Sistema | Cria ou acha o cliente, grava a origem e abre a oportunidade no **funil do SPA** `[HIPÓTESE H-90]` |
| 3 | IA ou plantão | Responde com o texto do SPA e oferece dois horários (modelo "Primeira resposta — Head Spa" do plano de CRM) |
| 4 | IA ou recepção | Agenda. A partir daí segue o processo 06: retomadas, falta, conversão |
| 5 | Sistema | Pago no caixa: conversão com valor enviada a Meta e Google (M2) |

### 4. Campanhas e gatilhos (fases 3 e 4)

| Gatilho | Público | Mensagem | Fase |
|---|---|---|---|
| Venda cruzada | Assinante que nunca fez SPA (blueprint e fluxo M4) | Modelo do plano de CRM: "já experimentou o Head Spa? Pra assinante sai por [condição]" | 3 |
| Hora de voltar | Fez SPA há `{spa_retorno_dias}` dias e não agendou outro `[HIPÓTESE H-93]` | Convite com dois horários | 2 |
| Relacionamento | Cliente em "atenção" no healthscore | Convite para Head Spa (plano de CRM, healthscore 50–79) | 4 |
| Retenção | Assinante pedindo cancelamento | SPA como oferta de retenção, se o dono configurar (questionário 7.4) | 1 |

Toda mensagem de oferta respeita o consentimento e o limite semanal de envios (regras de envio, ADR-004).

### 5. Antes e depois do procedimento

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Recepção | Na primeira massagem, pergunta sobre cuidados (dor, lesão, cirurgia recente, problema de pele) e registra nos cuidados de saúde, com o consentimento do cliente (D-33) `[HIPÓTESE H-94]` |
| 2 | Massagista ou atendente | Faz o procedimento e registra no app que concluiu (como o barbeiro, D-18) |
| 3 | Recepção | Cobra no caixa, junto com o corte se for no mesmo dia (processo 02) |
| 4 | Sistema | Pede a nota 2 horas depois (S1) e agenda o lembrete de retorno |

## Regras

- **O SPA é serviço do catálogo** (H-03), com grupo próprio, preço e duração por procedimento. Não é coberto por nenhum plano; o assinante tem 10% (D-21).
- **A agenda do SPA é por sala ou maca e por profissional** `[HIPÓTESE H-91]`, e aparece como coluna própria na agenda do dia: até 3 ao mesmo tempo (D-52).
- **Prioridade da massagista (D-54):** o sistema oferece primeiro os horários dela; atendente só quando ela está ocupada ou ausente. Massagens, só com ela (D-56).
- **Lavagem de cabelo** não é cobrada nem gera comissão (D-56).
- **Balcão nunca vazio:** horário de SPA de uma atendente só é oferecido se ficar pelo menos `{balcao_minimo_pessoas}` (1) pessoa no balcão `[HIPÓTESE H-98]`.
- **Mesmo dia do corte:** a recepção pode marcar o SPA colado antes ou depois do corte, e o sistema confere que os dois horários não se sobrepõem para o cliente.
- **Quem indicou e quem vendeu:** o barbeiro que ofereceu na cadeira fica registrado (H-92); quem cobra é sempre a recepção. Se a indicação do barbeiro vale algum incentivo é a P-58.
- **Recusa não é insistência:** depois de um "não quis", a sugestão some por `{spa_sugestao_pausa_dias}` (30) dias `[HIPÓTESE H-95]`.
- **Funil próprio:** o SPA tem o terceiro funil, ao lado de assinantes e avulsos `[HIPÓTESE H-90]`, para medir o custo por venda dos anúncios do SPA separado do corte.

## Exceções

| Situação | O que fazer |
|---|---|
| Cliente quer SPA agora e não há horário | A recepção oferece o próximo horário livre ou outro dia; o pedido fica na oportunidade |
| Cliente com cuidado de saúde que contraindica o procedimento | O profissional decide; o sistema só mostra o alerta (D-33) |
| Menor de idade | Só com o responsável (D-34) `[HIPÓTESE H-82]` |
| Cliente veio só pelo SPA | É cliente novo como outro qualquer: entra no funil do SPA e, depois, pode receber a oferta de corte e de plano (processo 06) |

## O que o sistema registra

| Evento | Dados |
|---|---|
| SPA oferecido | onde (cadeira, balcão, conversa, campanha), quem ofereceu, procedimento, aceitou ou não |
| SPA agendado | procedimento, profissional, sala ou maca, horário, origem |
| SPA feito | procedimento, profissional, valor, desconto de assinante |
| Lembrete de retorno | data enviada, resposta |

## O que o painel mostra

- Vendas do SPA no mês, por procedimento e por origem (cadeira, balcão, anúncio, campanha).
- Taxa de aceite da oferta na cadeira, por barbeiro.
- Assinantes que já fizeram SPA e que nunca fizeram.
- Ocupação das salas ou macas do SPA.

## Em aberto

- P-58: incentivo do barbeiro que indica o SPA.
