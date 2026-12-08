# 05 · Migração do Cashbarber

Preparação na fase 0, virada no fim da fase 1. Sem convivência: depois da virada, nada é registrado no Cashbarber (D-05).

## Objetivo

Num dia marcado, a equipe para de usar o Cashbarber e passa a usar só o SuperApp, sem perder cliente, assinatura, agendamento futuro nem comissão em aberto.

## Visão geral

```mermaid
flowchart TD
    subgraph F0[Fase 0: preparação]
        A1[Levantar o que o Cashbarber exporta] --> A2[Levantar com a Celcoin<br/>de quem são as assinaturas P-20]
        A2 --> A3[Importar a base de clientes<br/>no ambiente de teste]
        A3 --> A4[Dono confere amostra]
    end
    subgraph F1[Fase 1: ensaio]
        B1[Equipe treina no ambiente de teste<br/>com a base importada] --> B2[Ensaio completo de um dia:<br/>agenda, caixa, fechamento, cobrança]
        B2 --> B3{Critérios de virada ok?}
        B3 -- não --> B1
    end
    subgraph V[Dia da virada]
        C1[Cashbarber vira só consulta] --> C2[Importação final:<br/>clientes novos, agendamentos futuros,<br/>assinaturas, quinzena em curso]
        C2 --> C3[Conferência]
        C3 --> C4[Equipe opera no SuperApp]
    end
    F0 --> F1 --> V
    V --> D[30 dias de acompanhamento<br/>Cashbarber só leitura, depois desligado]
```

## O que migra

| Dado | Como | Observação |
|---|---|---|
| Clientes (780 no Cashbarber em 08/12/2026) | Importação do arquivo exportado ("Exportar todos") | Telefone normalizado é a chave; duplicados unidos; e-mail, telefone e nascimento de preenchimento viram vazio (H-107); registro sem telefone vai para revisão |
| Assinaturas (139 ativas em 08/12/2026) | Estão no CashPag, do Cashbarber, sobre a Celcoin ([levantamento](../referencias/levantamentos/cashbarber-levantamento-2026-12.md)); P-20 | Se a Celcoin passar a subconta e os cartões para uma conta da Hype: o SuperApp passa a ouvir as mesmas assinaturas. Senão: campanha de reassinatura por link |
| Histórico de visitas e compras | Importação, se o Cashbarber exportar | Alimenta recência, frequência e healthscore desde o primeiro dia. Sem ele, todos começam "sem visita" e caem em risco de uma vez (ver riscos) |
| Agendamentos futuros | Importação no dia da virada ou recadastro pela recepção | Obrigatório: um horário perdido é um cliente perdido |
| Catálogo | Cadastrado pelo dono no SuperApp, não importado | Serviços, planos, preços e descontos atuais (pendência do dono) |
| Quinzena de comissão em curso | Fechada no Cashbarber, se a virada for no dia 1 ou 16 | Evita uma quinzena calculada em dois sistemas |
| Saldo de pacotes, créditos ou vales | Não há (D-23) | — |
| Estoque | Contagem física no dia da virada (H-108) | O estoque do Cashbarber tem saldos negativos |
| Avaliações | Não migram (H-109) | Todas as 95 notas de 2026 são 5, sem comentário |

## Passos

| Passo | Quem | Quando | O que acontece |
|---|---|---|---|
| 1 | Luis | Fase 0 | Verifica o que o Cashbarber exporta e em que formato |
| 2 | Luis | Fase 0 | Confirma com a Celcoin se as assinaturas e os cartões estão na conta da Hype e se o SuperApp pode assumir a cobrança |
| 3 | Dono | Fase 0 | Exporta a base e manda o arquivo |
| 4 | Sistema | Fase 0 | Importa no ambiente de teste e gera um relatório: importados, unidos, rejeitados e por quê |
| 5 | Dono | Fase 0 | Confere 20 clientes conhecidos (dados, plano, histórico) |
| 6 | Luis + equipe | Fase 1 | Treino e ensaio no ambiente de teste |
| 7 | Luis + dono | Fase 1 | Marcam o dia da virada: dia 1 ou 16 (início de quinzena), de preferência um dia de movimento menor `[HIPÓTESE H-26]` |
| 8 | Dono | Véspera | Avisa a equipe; a recepção para de criar agendamentos no Cashbarber às 18h |
| 9 | Sistema | Noite da virada | Importação final no ambiente de produção |
| 10 | Luis + gerente | Manhã da virada | Conferem agenda do dia e da semana, contagem de assinantes ativos e as primeiras cobranças da Celcoin |
| 11 | Equipe | A partir da virada | Tudo no SuperApp |
| 12 | Dono | Virada + 30 dias | Desliga o Cashbarber depois de exportar uma cópia final para arquivo |

## Critérios para virar

- Todos os assinantes ativos do Cashbarber aparecem como ativos no SuperApp, e a Celcoin cobra pelo SuperApp no ambiente de teste.
- Agendamentos dos próximos 7 dias conferidos.
- A equipe fez um dia de ensaio completo: agenda, comanda, assinatura, fechamento de caixa.
- Fechamento quinzenal simulado com dados reais e conferido pela gerente.

## Riscos específicos

| Risco | Mitigação |
|---|---|
| Sem histórico de visitas, todo cliente cai em risco no primeiro dia | Importar a data da última visita, mesmo sem o histórico completo; ou desligar as automações de risco nos primeiros 30 dias |
| Recadastro de cartão derruba assinantes | Se precisar, campanha de reassinatura com prazo, incentivo e acompanhamento diário pela gerente |
| Cobrança em dobro no mês da virada | Desligar a cobrança do Cashbarber antes de ativar a do SuperApp; conferir as cobranças do dia seguinte à virada |
| Equipe volta ao Cashbarber por hábito | Cashbarber só leitura a partir da virada |

## O que o sistema registra

| Registro | Dados |
|---|---|
| Lote de importação | arquivo, data, quem, contagens, rejeitados |
| Origem do cliente importado | "importado do Cashbarber", com a data original de cadastro quando houver |
| Assinatura migrada | id antigo, id na Celcoin, data de adesão original |
