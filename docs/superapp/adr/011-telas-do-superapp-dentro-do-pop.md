# ADR-011 · Telas do SuperApp dentro do app do POP

**Status:** Aceito em 08/12/2026 (D-66). Revisa o ADR-007 só na tecnologia das telas.

## Contexto

O ADR-007 decidiu "um só app para POP e SuperApp" e previa um projeto novo em TypeScript. Em 08/12/2026, Luis autorizou o desenvolvimento e pediu para "aplicar tudo a partir do POP", publicando só no ambiente de teste.

## Opções

1. Projeto novo (TypeScript, build, outro deploy) e migrar o POP para ele.
2. Telas novas no próprio app do POP (JavaScript sem build, GitHub Pages), mesmo login e mesmo banco.

## Decisão

Opção 2.

```mermaid
flowchart LR
  POP["App do POP (index.html)"] --> SA["js/sa.js · núcleo, navegação, barbeiro"]
  POP --> SB["js/sa-balcao.js · agenda, caixa, clientes"]
  POP --> SG["js/sa-gestao.js · negócio, comissões, vendas, conversas, ajustes"]
  SA & SB & SG -->|leitura com RLS| DB[(Supabase)]
  SA & SB & SG -->|escrita só por RPC · ADR-008| DB
```

- Cada tela nova liga e desliga pelo recurso `superapp` (migração 034), como os demais recursos do POP.
- Quem vê o quê segue `05-permissoes.md`: abas Balcão (gerente e atendentes), Agenda e Sua evolução (barbeiros, D-64), páginas Balcão e Negócio (sócios). O banco confere de novo em cada função.
- Os testes do POP (`tests/smoke.js`) abrem todas as telas novas com dados de exemplo.

## Consequências

- Nada novo para publicar ou manter: mesmo endereço, mesmo service worker, mesmo fluxo teste → produção.
- As telas ficam simples (sem framework). Se crescerem demais, a D-65 continua valendo: o programador pode reescrevê-las depois, sobre o mesmo banco.
