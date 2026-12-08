# ADR-002 · Celcoin como gateway de cobrança

**Status:** Aceito em 07/12/2026 (D-06). Documentação pública lida em 08/12/2026 ([celcoin-api](../referencias/levantamentos/celcoin-api.md)). Revisado em 08/12/2026 (D-39, D-40). Pendentes: P-20 e P-27 (sandbox).

## Contexto
O Cashbarber cobra as assinaturas pela Celcoin. Trocar de gateway exigiria recadastrar os cartões dos assinantes (139 ativos em dezembro de 2026), o maior risco da migração.

## Opções
1. Manter a Celcoin, integrada direto ao SuperApp.
2. Trocar por outro gateway com assinatura recorrente, Pix, link e webhooks.

## Decisão
Opção 1.

## Consequências
- Se as assinaturas e os cartões estão na conta da Hype, a migração pode ser só técnica. Se estão numa conta do Cashbarber, a campanha de reassinatura volta (processo 05).
- O desenho da régua (quem tenta de novo e quando) segue o que a API da Celcoin oferece.
- Cartão nunca passa pelo SuperApp.
- Antes da fase 1: confirmar no sandbox o que a documentação pública não diz (P-27) e a chave de idempotência.

## Revisão de 08/12/2026
- **Saída com IP fixo (D-39).** A API da Celcoin só aceita chamadas de IPs liberados, e as Edge Functions do Supabase não têm IP fixo. As chamadas do SuperApp à Celcoin (criar assinatura, gerar link, retentar, cancelar, marcar como pago, extrato) saem pelo servidor próprio do n8n (D-24). O banco pede a ação por um evento (ADR-003) e o n8n chama a Celcoin e devolve o resultado por uma função do banco (ADR-008). Os avisos da Celcoin continuam chegando na Edge Function, que confere o `confirmHash` e o IP de origem.
- **Conversão no link (D-40).** A Celcoin não avisa que o cartão foi vinculado; a 1ª tentativa de cobrança pelo link marca a vinculação e a conversão.
- **Onde estão as assinaturas hoje.** No CashPag, a operação de pagamentos do Cashbarber sobre o Galax Pay da Celcoin; a Hype só pede saque ([levantamento](../referencias/levantamentos/cashbarber-levantamento-2026-12.md)). Assumir as assinaturas depende de a Celcoin passar a subconta e os cartões para uma conta direta da Hype (P-20).
- **Cartão fora do SuperApp (H-89).** Também no balcão, a assinatura usa o link da Celcoin, para o número do cartão nunca passar pelo sistema.
