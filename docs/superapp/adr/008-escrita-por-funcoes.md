# ADR-008 · Toda escrita por funções do banco

**Status:** Aceito em 07/12/2026 (D-10)

## Contexto
O mesmo dado é alterado pelo painel, pelo app do barbeiro, pela IA, pelo n8n e por webhooks. As regras (estado, prazo, permissão, evento) precisam valer igual para todos.

## Opções
1. Interfaces gravam direto nas tabelas, com regras de acesso.
2. Toda mudança passa por uma função do banco que confere permissão e estado, grava o dado e o evento na mesma transação.

## Decisão
Opção 2. As tabelas aceitam leitura pelas regras de acesso; escrita, só pelas funções. O barbeiro também lê por funções (brief, agenda), para esconder colunas.

## Consequências
- Uma transição proibida (etapa 5) é impossível por qualquer caminho.
- Mais código no banco, coberto por testes das funções.
- O app fica fino: monta a tela e chama a função.
