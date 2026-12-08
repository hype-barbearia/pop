# ADR-002 · Celcoin como gateway de cobrança

**Status:** Aceito em 07/12/2026 (D-06). Detalhes técnicos pendentes (P-20, P-27).

## Contexto
O Cashbarber cobra as assinaturas pela Celcoin. Trocar de gateway exigiria recadastrar os cartões de mais de 200 assinantes, o maior risco da migração.

## Opções
1. Manter a Celcoin, integrada direto ao SuperApp.
2. Trocar por outro gateway com assinatura recorrente, Pix, link e webhooks.

## Decisão
Opção 1.

## Consequências
- Se as assinaturas e os cartões estão na conta da Hype, a migração pode ser só técnica. Se estão numa conta do Cashbarber, a campanha de reassinatura volta (processo 05).
- O desenho da régua (quem tenta de novo e quando) segue o que a API da Celcoin oferece.
- Cartão nunca passa pelo SuperApp.
- Antes da fase 1: confirmar API de assinatura, webhooks, link, Pix, ambiente de testes e chave de idempotência.
