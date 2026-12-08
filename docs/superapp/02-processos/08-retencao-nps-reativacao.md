# 08 · Retenção, NPS e reativação

Fase 4 (os lembretes e a régua de cobrança chegam antes, nas fases 1 e 2). Fluxos S1 a S11 e F8 do catálogo do n8n.

## Objetivo

Perceber cedo quem está se afastando e agir antes do cancelamento, medir a satisfação depois de cada visita e trazer de volta quem saiu. A gerente cuida do contato pessoal (D-07); o resto é automático.

## Visão geral

```mermaid
flowchart TD
    V[Varredura diária às 8h] --> A{Assinante sem visita<br/>e sem agendamento futuro}
    A -- 15 dias --> S4[Mensagem com 2 horários<br/>do barbeiro preferido]
    S4 -- 22 dias sem resposta --> G1[Tarefa para a gerente]
    V --> B{Avulso sem visita}
    B -- 1 mês --> S6[Mensagem de retorno]
    B -- 2 meses --> S7[Inativo: oferta de reativação]
    V --> H{Healthscore mudou de faixa?}
    H -- para atenção --> AU[Gatilho automático da faixa]
    H -- para risco --> G2[Tarefa para a gerente]
    G1 --> FG[Fila da gerente]
    G2 --> FG
    FG --> R[Gerente contata e registra o resultado]

    AT[Atendimento concluído] -- 2 h depois --> S1[Pede nota de 0 a 10]
    S1 --> N{Nota}
    N -- 9 ou 10 --> GO[Agradece e convida para o Google]
    N -- 7 ou 8 --> AG[Agradece]
    N -- 0 a 6 --> G3[Avisa que a gerente vai falar<br/>tarefa para a gerente] --> FG

    CA[Cancelamento confirmado] -- 60 dias --> RE[Contato de reativação]
```

## 1. Situação do cliente

| Situação | Assinante | Avulso |
|---|---|---|
| Saudável | Visitou nos últimos 15 dias ou tem agendamento futuro | Visitou no último mês |
| Em risco | 15 dias sem visita e sem agendamento | 1 mês sem visita |
| Inativo | — | 2 meses sem visita |
| Cancelado | Assinatura cancelada | — |

Os prazos são parâmetros (`{risco_assinante_dias}` = 15, `{risco_avulso_dias}` = 30, `{inativo_avulso_dias}` = 60). Se a situação vem desses prazos ou do healthscore é P-07; a recomendação é usar os prazos para a situação e o healthscore para ordenar a fila da gerente.

**Ponto ótimo do plano (D-44).** Como não há teto de visitas, o healthscore do assinante inclui o uso do plano: `[HIPÓTESE H-87]` o valor de tabela dos serviços usados no mês comparado com a mensalidade paga. Acima de `{uso_plano_limite_pct}` o assinante dá prejuízo; abaixo, vantagem. O painel mostra quantos assinantes estão de cada lado, por plano, para o dono calibrar preços e planos.

## 2. Fila da gerente

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Sistema | Põe o cliente na fila com o motivo (sem visita, faixa de risco, nota baixa, falha de cobrança suspensa) e o prazo |
| 2 | Gerente | Abre o caso: vê a ficha, a linha do tempo e a oferta configurada para o motivo |
| 3 | Gerente | Contata o cliente (pela caixa de entrada ou por telefone) |
| 4 | Gerente | Registra o resultado: voltou a agendar, aceitou oferta, motivo do afastamento, sem contato, pediu cancelamento |
| 5 | Sistema | Fecha o caso e acompanha: se o cliente não agendar em `{dias_acompanhamento}`, reabre `[HIPÓTESE H-35]` |

Regras:
- `[HIPÓTESE H-36]`: prazo de contato de 48 horas úteis (o plano de CRM sugeria 48 horas).
- Se a gerente está ausente, o caso espera por ela (D-28); o painel do dono mostra casos vencidos.
- Ofertas de retenção e reativação são as configuradas pelo dono (7.4), por motivo.

## 3. Nota pós-atendimento (NPS)

As avaliações do Cashbarber não servem de ponto de partida: as 95 de 2026 são todas nota 5, sem comentário `[HIPÓTESE H-109]`. A lista de "recompra vencida" usa o prazo de recompra de cada serviço `[HIPÓTESE H-110]`.

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Sistema | `{horas_apos_atendimento}` (2) horas depois de fechar a comanda, pede a nota de 0 a 10 (S1) |
| 2 | Cliente | Responde com o número e, se quiser, um comentário |
| 3 | Sistema | 9 ou 10: agradece e manda o link de avaliação no Google (S2). 0 a 6: avisa que a gerente vai entrar em contato e cria a tarefa (S3). 7 ou 8: só agradece `[HIPÓTESE H-37]` |

Regras:
- A nota é ligada ao atendimento e ao barbeiro, e entra no healthscore e no desempenho do barbeiro.
- `[HIPÓTESE H-38]`: no máximo um pedido de nota por cliente a cada 7 dias, para quem vem muito.
- A nota é mensagem de utilidade; não exige consentimento de marketing.

## 4. Reativação

| Público | Quando | O quê |
|---|---|---|
| Avulso inativo | 2 meses sem visita | Oferta de reativação (S7) |
| Assinatura cancelada | 60 dias depois (F8) | Convite para voltar com a oferta configurada |
| Assinatura suspensa | Na régua de cobrança | Link para regularizar (processo 03) |

Reativação de marketing só vai para quem tem consentimento.

## 5. Relacionamento

Aniversário (S10), marcos como 6 meses de assinatura ou 10ª visita (S11), aviso de recompra de produto (S9) e convite para indicar (M6) também saem da varredura das 8h, respeitam o limite de 1 mensagem de marketing por semana e só vão para quem deu consentimento.

## O que o sistema registra

| Evento | Dados |
|---|---|
| Mudança de situação | de, para, motivo |
| Healthscore | valor, faixa, componentes (guardado por mês) |
| Caso na fila da gerente | motivo, prazo, resultado, oferta, quem, quando |
| Nota | valor, comentário, atendimento, barbeiro |
| Convite para o Google | enviado (o sistema não sabe se o cliente avaliou) |
| Mensagem de retenção ou reativação | fluxo, oferta, resposta, conversão |
