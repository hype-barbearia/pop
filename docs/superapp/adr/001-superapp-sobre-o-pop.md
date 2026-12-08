# ADR-001 · Construir o SuperApp sobre o banco e o repositório do POP

**Status:** Aceito em 07/12/2026 (D-01, D-02)

## Contexto
O Hype POP está em produção desde 17/11/2026, com Supabase, login, equipe, permissões, ambientes de teste e produção e um processo de publicação com testes. O blueprint pede um núcleo único de dados.

## Opções
1. Projeto Supabase e repositório novos, com o POP integrado depois.
2. Mesmo projeto Supabase, repositório novo.
3. Mesmo projeto Supabase e mesmo repositório.

## Decisão
Opção 3. As tabelas do SuperApp entram no banco "Hype Barbearia" (teste no "Hype POP Teste"), com migrações continuando a numeração do POP. POP e SuperApp são um app só (D-14, ADR-007): o código novo e o do POP convivem neste repositório e são publicados juntos.

## Consequências
- Equipe, folgas, ausências, notas do parceiro e textos não são duplicados.
- Um login para tudo.
- Toda migração do SuperApp corre o risco de afetar o POP em uso: tudo passa antes pelo banco de teste, e os testes do POP rodam a cada publicação.
- As funções de acesso mudam com cuidado (`sou_socio()` vira `sou_dono()`), numa migração própria e testada.
