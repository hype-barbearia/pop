# ADR-004 · Regras de envio de mensagens no Supabase

**Status:** Aceito em 07/12/2026 (D-10)

## Contexto
O documento de fluxos põe as 9 regras de envio (deduplicação, consentimento, conversa humana aberta, horário de silêncio, limite semanal, situação do cliente, janela de 24 horas, registro, falha) num subfluxo do n8n. Mas a IA, que roda no Supabase, também envia mensagens.

## Opções
1. Regras no n8n; a IA envia sem passar por elas.
2. Regras no n8n; a IA chama o n8n para enviar.
3. Regras numa função do Supabase (`enviar_whatsapp`); o subfluxo do n8n e a IA a chamam.

## Decisão
Opção 3.

## Consequências
- Uma regra muda num lugar só e vale para todos os envios.
- A resposta da IA não depende do n8n estar no ar.
- O n8n fica só com a decisão de **quem** recebe **o quê** e **quando**.
- As respostas da IA dentro da conversa são isentas das regras de marketing (são respostas, não envios iniciados pela Hype), mas passam pela janela de 24 horas e pelo registro.
