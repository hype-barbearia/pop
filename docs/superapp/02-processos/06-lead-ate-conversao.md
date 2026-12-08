# 06 · Lead → conversa → agendamento → visita → conversão

Captura de origem desde a fase 0 (landing page); conversas na fase 2; funis, custo por assinante e conversões enviadas para Meta e Google na fase 3.

## Objetivo

Todo cliente novo entra com a origem gravada, segue um dos dois funis e termina convertido (assinatura ou compra avulsa) ou perdido com motivo. É isso que permite calcular o custo por assinante de cada canal.

## Visão geral

```mermaid
flowchart TD
    subgraph Entrada
        W[WhatsApp<br/>inclusive anúncio de clique] --> ID
        I[Instagram DM] --> ID
        LP[Landing page ou formulário] --> ID
        B[Balcão ou fachada] --> ID
        IN[Link de indicação] --> ID
        PC[Cupom ou link de parceria] --> ID
    end
    ID{Telefone já existe?} -- não --> NC[Cria cliente<br/>com origem]
    ID -- sim --> UC[Usa o cliente<br/>origem original mantida]
    NC --> OP[Abre oportunidade<br/>no funil de assinantes ou de avulsos]
    UC --> OP2{Já tem oportunidade aberta?}
    OP2 -- não --> OP
    OP2 -- sim --> CONT[Continua a mesma]
    OP --> EC[Em conversa]
    CONT --> EC
    EC --> AG[Agendou]
    EC -- sem resposta 1 e 3 dias --> RT[Retomadas C1 e C2]
    RT -- responde --> EC
    RT -- não responde --> PE[Perdido: sem resposta]
    AG --> CP{Compareceu?}
    CP -- não --> FA[Falta: mensagem para remarcar] --> EC
    CP -- sim --> CV{Converteu?}
    CV -- assinou --> CA[Convertido: assinatura]
    CV -- pagou avulso --> CB[Convertido: compra avulsa]
    CB --> OF[Oferta de plano C8 e C9<br/>nova oportunidade no funil de assinantes]
    CV -- não --> PE2[Perdido com motivo]
```

## Passos

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Sistema | Recebe o contato pelo canal e procura o cliente pelo telefone (no Instagram, pelo id do perfil até o telefone aparecer) |
| 2 | Sistema | Cliente novo: cria com a origem do primeiro contato (canal, campanha, criativo, cupom, parceria ou indicador) |
| 3 | Sistema | Abre a oportunidade no funil certo (abaixo) com a etapa **Novo** |
| 4 | IA ou plantão | Conversa, qualifica e oferece horário. Etapa **Em conversa** |
| 5 | IA ou recepção | Agenda (processo 01). Etapa **Agendou** |
| 6 | Sistema | Check-in → **Compareceu**; falta → volta para Em conversa com a mensagem C7 |
| 7 | Recepção | No caixa: assinatura ou compra avulsa → **Convertido** |
| 8 | Sistema | Envia a conversão, com valor, para Meta e Google (M2, fase 3) |
| 9 | Sistema | Sem resposta em 1 e 3 dias: retomadas C1 e C2; sem resposta depois disso, **Perdido** com motivo "sem resposta" |

## Regras

- **Origem é gravada uma vez** e nunca sobrescrita. Contatos posteriores por outro canal ficam na linha do tempo, mas não mudam a origem `[HIPÓTESE H-27]` (atribuição pelo primeiro toque).
- **Qual funil:** o de assinantes quando o cliente pergunta por plano ou vem de campanha de assinatura; o do SPA quando o cliente vem de anúncio do SPA ou pede um procedimento do SPA ([processo 12](12-venda-do-spa.md), `[HIPÓTESE H-90]`); o de avulsos nos demais casos `[HIPÓTESE H-28]`. A IA ou a recepção pode mover entre funis.
- **Uma oportunidade aberta por cliente** de cada vez `[HIPÓTESE H-29]`.
- **Conversão** = assinatura, quando o cliente vincula os dados de cobrança (D-11), ou compra avulsa paga (questionário 3.6).
- Avulso convertido é um cliente, não um caso encerrado: a oferta de plano (C8 no dia seguinte à primeira visita, C9 com 2 visitas em 60 dias) abre uma oportunidade no funil de assinantes.
- **Motivos de perda** são uma lista configurável (sugestão: sem resposta, preço, distância, horário, foi para outra barbearia, outro).
- Cliente da base importada do Cashbarber não abre oportunidade; já é avulso ou assinante.
- Etapas e metas por etapa são configuráveis; as metas ainda serão definidas pelo dono (7.9).

## Exceções

| Situação | O que fazer |
|---|---|
| Anúncio de clique para WhatsApp sem dados da campanha | Origem "WhatsApp, campanha desconhecida"; a recepção pode corrigir uma vez |
| Cliente chega pelo balcão sem nunca ter falado | Recepção cria o cliente e escolhe a origem numa lista (fachada, indicação de boca, Google, Instagram, outro) |
| Mesmo cliente com dois telefones | Gerente une os dois registros; a origem mais antiga vale |
| Lead que volta depois de perdido | Nova oportunidade; a origem continua a original |

## O que o sistema registra

| Evento | Dados |
|---|---|
| Cliente criado | origem completa, canal, quem criou |
| Oportunidade aberta, mudança de etapa, perda | funil, etapa, quem moveu, motivo |
| Retomada enviada | fluxo, modelo |
| Conversão | tipo, valor, oportunidade, origem |
| Conversão enviada a Meta ou Google | plataforma, evento, resposta (não vai para a linha do tempo) |
