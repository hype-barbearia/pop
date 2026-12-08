# ADR-009 · Uma tabela de eventos para a linha do tempo e para o n8n

**Status:** Aceito em 07/12/2026 (D-10)

## Contexto
A linha do tempo do cliente e os gatilhos do n8n precisam dos mesmos fatos. Também há fatos sem cliente (caixa fechado, quinzena aprovada, grade publicada).

## Opções
1. Tabela de eventos de cliente e uma fila separada para o n8n.
2. Uma tabela `eventos` para tudo, com `cliente_id` opcional, servindo de linha do tempo e de saída para o n8n.

## Decisão
Opção 2.

## Consequências
- Um fato é gravado uma vez e lido por todos.
- A linha do tempo filtra por `cliente_id`; o n8n lê por `id` crescente (ADR-003).
- A tabela só cresce: com 20 a 40 mil eventos por mês, cabe por anos; acima disso, particionar por mês.
- Retenção de conteúdo de conversa (P-15) é feita em `mensagens`, não em `eventos`, que guarda só o resumo.
