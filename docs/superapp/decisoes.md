# Registro de decisões

Cada decisão de Luis ou do dono, com data. As decisões já tomadas nos documentos de referência estão no [blueprint](referencias/blueprint-e-roadmap.md) (seção "Decisões de base") e não são repetidas aqui.

| # | Data | Decisão | Quem | Origem |
|---|---|---|---|---|
| D-01 | 07/12/2026 | O SuperApp usa o mesmo projeto Supabase do Hype POP ("Hype Barbearia", com o "Hype POP Teste" como ambiente de teste). O POP vira um módulo do SuperApp | Luis | P-01 |
| D-02 | 07/12/2026 | O código do SuperApp fica neste repositório (`hype-barbearia/pop`). Os documentos de desenho ficam em `docs/superapp/`, separados da documentação do POP | Luis | P-02 |
| D-03 | 07/12/2026 | Funções: Victor é o dono (edita tudo); Robson é sócio (vê tudo, não altera); Luis é consultor. Ficam seis funções: dono, sócio, gerente, consultor, atendente e barbeiro | Luis | P-03 |
| D-04 | 07/12/2026 | Hoje gerente e recepcionista são a mesma pessoa, mas isso vai mudar. Na ausência dela, uma atendente assume a caixa de entrada. O sistema trata "quem está na caixa de entrada" como um papel de plantão, separado da função | Luis | P-04 |
| D-05 | 07/12/2026 | Nada continua no Cashbarber, nem em paralelo: o SuperApp faz tudo o que ele faz hoje. Não haverá ponte de dados entre os dois, só a importação única da base | Luis | P-05 |
| D-06 | 07/12/2026 | A Celcoin continua como gateway de cobrança, agora integrada direto ao SuperApp. Luis já tem contato com a Celcoin | Luis | P-06 |
| D-07 | 07/12/2026 | O contato com cliente em risco é feito pela gerente (substitui "atendente ou IA" do questionário 7.3 e a tarefa para a atendente nos fluxos S5 e S8) | Luis | Revisão da etapa 1 |
| D-08 | 07/12/2026 | O fechamento quinzenal da comissão por pote gera o valor da nota fiscal de cada barbeiro parceiro (Salão-Parceiro), que hoje a gestão digita | Luis | Revisão da etapa 1 |
| D-09 | 07/12/2026 | Novo roadmap, com a operação primeiro: 0 Fundação → 1 Operação (agenda, assinaturas na Celcoin, caixa e financeiro básico; Cashbarber desligado) → 2 WhatsApp, IA e automações → 3 Marketing, funis e custo por assinante → 4 Equipe, comissões e CS → 5 App Hype. O backlog da etapa 10 cobre as fases 0 e 1 desta ordem | Luis | P-19 |
| D-10 | 07/12/2026 | ADRs 003, 004, 005, 007, 008 e 009 aprovados: eventos ao n8n por tabela de saída; regras de envio no Supabase; autonomia da IA por lista fechada de ações; SuperApp com build (TypeScript) publicado na Cloudflare Pages; toda escrita por funções do banco; tabela única de eventos | Luis | P-22, P-40 |
