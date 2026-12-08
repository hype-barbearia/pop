# ADR-007 · Tecnologia das interfaces e hospedagem

**Status:** Aceito em 07/12/2026 (D-10)

## Contexto
O POP é HTML, CSS e JavaScript sem build, publicado no GitHub Pages. O SuperApp é muito maior: dezenas de telas, três interfaces, tempo real, formulários complexos (comanda, agenda, assinatura).

## Opções
1. Manter o padrão do POP (sem build) para o SuperApp.
2. Projeto com build (TypeScript, Vite e um framework de componentes), com os tipos gerados do banco, publicado na Cloudflare Pages (blueprint).
3. Igual à 2, publicado no GitHub Pages.

## Decisão
Opção 2:
- Uma pasta `superapp/` com três entradas (painel, barbeiro, cliente) e uma base comum de componentes e acesso ao banco.
- Tipos TypeScript gerados do esquema do Supabase, para que uma mudança no banco quebre o build e não a tela.
- Cloudflare Pages, com teste e produção separados pela branch, como o POP. O GitHub Pages publica um site por repositório, e o POP já ocupa esse lugar.
- Domínios sugeridos: `app.hypebarbearia.com` (painel e barbeiro) e um domínio do cliente na fase 5.
- O POP continua como está; a tela dele pode ser absorvida pelo painel depois.

## Consequências
- Dois jeitos de publicar no mesmo repositório (POP e SuperApp), cada um com seu fluxo no GitHub Actions.
- O framework exato é escolhido no início do desenvolvimento.
- Conta da Cloudflare em nome da Hype.
