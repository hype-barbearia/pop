# ADR-007 · Um só app para POP e SuperApp

**Status:** Aceito em 07/12/2026 (D-10), revisado na mesma data (D-14)

## Contexto
O POP é HTML, CSS e JavaScript sem build, publicado no GitHub Pages em pop.hypebarbearia.com, instalado no celular da equipe e com notificações ativas. O SuperApp é muito maior: dezenas de telas, tempo real, formulários complexos. Luis decidiu que POP e SuperApp são **o mesmo sistema**: um app, um endereço, um login (D-14).

## Opções
1. Dois apps em endereços diferentes, ligados por menu (versão anterior deste ADR). Descartada: dois logins, duas instalações, a equipe sente dois sistemas.
2. Um app com build (TypeScript e um framework de componentes) que contém todos os módulos. As telas atuais do POP continuam funcionando dentro dele, no mesmo endereço, e são reescritas no padrão novo aos poucos.
3. Reescrever o POP inteiro antes de começar o SuperApp. Descartada: atrasa tudo e mexe no que funciona.

## Decisão
Opção 2:
- **Um endereço e um login.** Painel de gestão, app do barbeiro e POP são o mesmo app; o menu e as telas mudam pela função da pessoa, como o POP já faz hoje (sócios, gerente, equipe).
- **Transição do POP:** o código atual do POP é publicado junto, no mesmo endereço, sem mudar para a equipe. Os módulos novos entram no mesmo app. As telas do POP migram para o padrão novo quando houver motivo (mudança grande ou melhoria), sem data marcada.
- **Tipos gerados do banco**, para que uma mudança no esquema quebre o build e não a tela.
- **Hospedagem:** Cloudflare Pages, com teste e produção separados pela branch, como hoje. A publicação do POP sai do GitHub Pages.
- **Endereço:** por enquanto continua pop.hypebarbearia.com (D-31). Mudar de endereço obriga a equipe a reinstalar o app e reativar as notificações, porque instalação e notificações ficam presas ao endereço.
- **App Hype (clientes, fase 5):** faz parte do mesmo sistema e do mesmo banco, com uma entrada própria para o cliente e login por telefone (H-53).

## Consequências
- A equipe usa um app só desde a fase 0.
- O processo de publicação muda para os dois juntos: os testes atuais do POP continuam obrigatórios.
- O cuidado maior é com a cópia offline e as notificações do POP (service worker): a transição precisa preservar ambos, testada no ambiente de teste com celulares reais.
- O framework exato é escolhido no início do desenvolvimento.
- Conta da Cloudflare em nome da Hype.
