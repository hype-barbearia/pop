# Regras do projeto

Este repositório tem o **Hype POP** (no ar, ver README.md) e o desenho do **Hype SuperApp**, que vai crescer sobre ele (mesmo banco Supabase, mesmo repositório).

## Hype SuperApp: desenvolvimento iniciado em 08/12/2026, só no ambiente de teste

- O desenho está completo em `docs/superapp/` (índice em `docs/superapp/README.md`; para quem vai programar, `docs/superapp/guia-do-programador.md`). POP e SuperApp são um só sistema (D-14).
- Luis autorizou o desenvolvimento em 08/12/2026, dentro do app do POP (D-66, ADR-011): banco nas migrações 026 em diante, telas em `js/sa*.js`. **Só no teste** (branch `teste`, banco "Hype POP Teste"); produção só com ordem explícita de Luis.
- O que depende de Luis ou do dono fica em `docs/superapp/pendencias-desenvolvimento.md`.
- Ao desenvolver, siga o backlog (`09-backlog-fases-0-e-1.md`) e os ADRs (`adr/`). Mudança de decisão vira ADR novo ou revisado, nunca edição silenciosa.
- Escreva em português do Brasil.
- **Não invente regra de negócio.** Suposição vira `[HIPÓTESE H-xx]` no texto e entra em `docs/superapp/10-perguntas-em-aberto.md`.
- Toda decisão de Luis ou do dono entra em `docs/superapp/decisoes.md`, com data e código D-xx. Pergunta respondida sai de `10-perguntas-em-aberto.md`.
- Prefira diagramas Mermaid a descrições longas de fluxo.
- Em conflito entre referências, valem o blueprint e o questionário de escopo, e depois as decisões de `decisoes.md`, que prevalecem sobre ambos.
- Pense em simplicidade de operação: o dono quer processos claros e de baixa manutenção. Configurar parâmetros (prazos, valores, textos, liga/desliga), não lógica.

## Hype POP (sistema no ar)

- Toda mudança passa pela branch `teste` e pelo banco "Hype POP Teste" antes da produção (ver README.md, "Ambientes").
- Registre cada versão no CHANGELOG.md.
