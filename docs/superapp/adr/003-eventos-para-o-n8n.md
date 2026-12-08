# ADR-003 · Eventos chegam ao n8n por tabela de saída

**Status:** Aceito em 07/12/2026 (D-10)

## Contexto
Os fluxos do n8n nascem de eventos do banco (agendamento criado, pagamento aprovado). É preciso decidir como o n8n fica sabendo.

## Opções
1. **Webhook do banco:** cada evento dispara uma chamada HTTP ao n8n na hora.
2. **Tabela de saída:** o n8n lê, a cada minuto, os eventos novos por uma função (`proximos_eventos(cursor)`) e marca até onde leu.

## Decisão
Opção 2, usando a própria tabela `eventos` (ADR-009) com um cursor por consumidor.

## Consequências
- Se o n8n cair, nada se perde: ele retoma do cursor.
- Atraso de até 1 minuto, aceitável para todos os fluxos (o mais rápido, a confirmação de agendamento, não precisa ser instantâneo). A IA não depende disso: ela roda no Supabase.
- Uma tarefa a mais no n8n (o leitor) e um índice por `id` na tabela de eventos.
- O painel mostra eventos não consumidos há mais de 5 minutos.
