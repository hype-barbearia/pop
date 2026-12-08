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
| D-09 | 07/12/2026 | Novo roadmap, com a operação primeiro: 0 Fundação → 1 Operação (agenda, assinaturas na Celcoin, caixa e financeiro básico; Cashbarber desligado) → 2 WhatsApp, IA e automações → 3 Marketing, funis e custo por assinante → 4 Equipe, comissões e CS → 5 App Hype (comissões, metas e ranking antecipados para a fase 1 pela D-16). O backlog da etapa 10 cobre as fases 0 e 1 desta ordem | Luis | P-19 |
| D-10 | 07/12/2026 | ADRs 003, 004, 005, 007, 008 e 009 aprovados: eventos ao n8n por tabela de saída; regras de envio no Supabase; autonomia da IA por lista fechada de ações; SuperApp com build (TypeScript) publicado na Cloudflare Pages; toda escrita por funções do banco; tabela única de eventos | Luis | P-22, P-40 |
| D-11 | 07/12/2026 | A assinatura conta como conversão de venda (e o cliente como assinante) no momento em que ele vincula os dados de cobrança, no balcão ou pelo link. O resultado da 1ª cobrança segue a régua normal | Luis | P-09 |
| D-12 | 07/12/2026 | DEV e consultor são a mesma função: o papel `dev` passa a se chamar `consultor` (Luis). Lê tudo, inclusive conversas, e tem as ferramentas técnicas (ver como, diagnóstico). Ficam seis funções: dono, sócio, consultor, gerente, atendente e barbeiro | Luis | Revisão |
| D-13 | 07/12/2026 | O sócio vê as conversas (vale a D-03: vê tudo, não altera) | Luis | Revisão |
| D-14 | 07/12/2026 | POP e SuperApp são o mesmo sistema: um app, um endereço, um login. O POP vira módulo também na interface | Luis | Revisão |
| D-15 | 07/12/2026 | O banco envia os eventos ao n8n em lotes, só quando há eventos novos (revisa o ADR-003) | Luis | Revisão |
| D-16 | 07/12/2026 | Comissão pelo pote, metas e ranking são antecipados para a fase 1 e entram junto com a virada, porque o time está perdendo engajamento. A fase 4 fica com brief, healthscore, NPS, produtos e campanhas | Luis | Revisão |
| D-17 | 07/12/2026 | A origem do cliente fica em colunas próprias (canal, campanha, criativo, parceria, indicador) e os identificadores técnicos (UTM, gclid, clique de anúncio) num campo de detalhe | Luis delegou a escolha | Revisão |
| D-18 | 07/12/2026 | Ao terminar o atendimento, o barbeiro conversa com a atendente no balcão **e** registra no app o que fez e o que o cliente quer levar. A comanda chega pronta; a atendente confere, cobra e fecha. Cobrar e fechar continua só com a atendente | Luis | Revisão (ponto 12) |
| D-19 | 07/12/2026 | Victor é o CEO e responde pela gestão inteira (função dono). Robson é sócio na participação nos lucros, mas trabalha como barbeiro: a função dele é barbeiro, e "sócio" é uma marca sobre a função que dá leitura de tudo, sem alterar (mantém D-03 e D-13). Ficam cinco funções (dono, consultor, gerente, atendente, barbeiro) mais a marca de sócio; revisa a contagem de seis funções da D-03 e da D-12 | Luis | Revisão (ponto 17) |
| D-20 | 07/12/2026 | Além dos backups do Supabase, uma cópia mensal dos dados é exportada automaticamente e fica guardada pela Hype (confirma a H-67) | Luis | Revisão (ponto 17) |
