# Guia do programador parceiro

Para quem vai construir o Hype SuperApp. Este guia explica o ecossistema, diz o que ler e em que ordem, e mostra como transformar o desenho em código sem quebrar o que já está no ar. Ele não substitui os documentos de desenho: resume e aponta para eles.

Atualizado em 08/12/2026.

## 1. O que você vai construir, em um parágrafo

A Hype é uma barbearia em Recife que vive de assinaturas (cerca de 140 assinantes, seis planos). Hoje ela roda no **Cashbarber** (agenda, caixa, assinaturas e comissões), cobra pelo **CashPag/Celcoin** e usa o **Hype POP**, um sistema próprio que está no ar desde 17/11/2026 e cuida dos procedimentos e checklists da equipe. O **SuperApp** substitui o Cashbarber e cresce **dentro do POP**: mesmo banco Supabase, mesmo repositório, mesmo app, um login só (D-01, D-02, D-14). No fim da fase 1, o Cashbarber é desligado.

## 2. Regras de ouro

Leia antes de tudo. Elas valem mais que qualquer preferência técnica.

| # | Regra | Onde está |
|---|---|---|
| 1 | **Nada de código do SuperApp até Luis dizer "pode desenvolver".** Até lá, só documentos em `docs/superapp/` | [CLAUDE.md](../../CLAUDE.md) |
| 2 | **O POP está em produção, com a equipe toda usando.** Toda mudança passa pela branch `teste` e pelo banco "Hype POP Teste" antes da `main` | [README do repositório](../../README.md#ambientes-teste-e-produção) |
| 3 | **Não invente regra de negócio.** Se faltar uma regra, anote como `[HIPÓTESE H-xx]` e coloque em [10-perguntas-em-aberto.md](10-perguntas-em-aberto.md) | CLAUDE.md |
| 4 | **Decisão nova vai para [decisoes.md](decisoes.md)** (D-xx, com data). Decisão técnica que muda um ADR vira ADR novo ou revisado, nunca edição silenciosa | CLAUDE.md, [adr/](adr/README.md) |
| 5 | **Toda escrita no banco passa por uma função do banco**, que confere permissão e estado e grava o evento na mesma transação | [ADR-008](adr/008-escrita-por-funcoes.md), [ADR-009](adr/009-tabela-unica-de-eventos.md) |
| 6 | **Parâmetro, não lógica.** Prazos, valores, textos e liga/desliga ficam em configuração que o dono edita; ele não pode depender de programador para mudar uma regra | [03-dominio-e-dados.md](03-dominio-e-dados.md#6-o-que-é-configurável-e-como) |
| 7 | **Português do Brasil** em telas, documentos, nomes de tabela e de função | CLAUDE.md |
| 8 | **Código do app pode começar do zero; banco, repositório, endereço e o POP no ar, não.** Ver a seção 5.1 | [ADR-001](adr/001-superapp-sobre-o-pop.md), [ADR-007](adr/007-interfaces-e-publicacao.md) |
| 9 | **Em conflito entre documentos:** vale [decisoes.md](decisoes.md); depois o blueprint e o questionário de escopo; depois o resto | CLAUDE.md |

## 3. O ecossistema

```mermaid
flowchart TB
    subgraph Pessoas
        EQ[Gestão e balcão<br/>dono, sócio, gerente, atendentes]
        BB[Barbeiros<br/>no celular]
        CL[Clientes]
    end
    subgraph APP["App único · pop.hypebarbearia.com"]
        POP[Módulo POP<br/>já existe]
        SA[Módulos do SuperApp<br/>agenda, caixa, assinaturas,<br/>comissões, conversas, CRM]
    end
    subgraph SB[Supabase · um banco]
        PG[(Postgres<br/>tabelas, RLS, funções,<br/>eventos, pg_cron)]
        EF[Edge Functions<br/>webhooks, IA, envios]
        ST[Storage]
    end
    N8[n8n<br/>servidor próprio, IP fixo]
    subgraph EXT[Serviços externos]
        CC[Celcoin<br/>cobrança]
        WA[WhatsApp e Instagram]
        CA[Claude API]
        ADS[Meta Ads e Google Ads]
    end
    EQ --> APP
    BB --> APP
    CL <--> WA
    APP -- funções e leitura com RLS --> PG
    WA -- webhook --> EF
    CC -- webhook --> EF
    EF --> PG
    EF <--> CA
    PG -- eventos em lote --> N8
    N8 -- chamadas à API --> CC
    N8 --> EF
    N8 <--> ADS
```

| Peça | Papel | Detalhe em |
|---|---|---|
| **Postgres (Supabase)** | Fonte única da verdade. Toda regra de negócio mora aqui, em funções | [07-arquitetura.md](07-arquitetura.md), [03-dominio-e-dados.md](03-dominio-e-dados.md) |
| **Edge Functions** | Recebem webhooks (Celcoin, WhatsApp, Instagram), chamam a Claude API, enviam mensagens. Guardam os segredos | [06-integracoes.md](06-integracoes.md) |
| **n8n** | Fluxos e varreduras. Recebe os eventos do banco em lotes e faz as chamadas à Celcoin (precisa do IP fixo, D-39). Não guarda dado de negócio | [ADR-003](adr/003-eventos-para-o-n8n.md), [fluxos do n8n](referencias/origem/fluxos-n8n.md) |
| **Celcoin** | Assinatura recorrente, Pix, cartão. Cartão nunca passa pelo SuperApp | [ADR-002](adr/002-celcoin-como-gateway.md), [API da Celcoin](referencias/levantamentos/celcoin-api.md) |
| **Claude API** | Atende o WhatsApp primeiro, com uma lista fechada de ações (fase 2) | [ADR-005](adr/005-autonomia-da-ia.md) |
| **App** | Um só app web instalável; telas conforme a função da pessoa | [ADR-007](adr/007-interfaces-e-publicacao.md) |

## 4. O que já existe: o Hype POP

O POP é seu ponto de partida, não um protótipo. Conheça antes de mexer.

| Parte | Onde | Observação |
|---|---|---|
| App | `index.html`, `css/app.css`, `js/*.js` | HTML, CSS e JavaScript **sem build**. A camada de UX fica em `js/ux.js` |
| Banco | `supabase/migrations/001` a `025` | 25 migrações. A `018_funcoes_completas.sql` tem a versão inteira das funções ajustadas |
| Edge Function | `supabase/functions/notificar` | Notificações push |
| Tarefas agendadas | seis `hype_pop_*` no `pg_cron` | Lista em [supabase/README.md](../../supabase/README.md) |
| Testes | `tests/coerencia.js`, `tests/smoke.js`, `tests/mock.js` | Rodam no GitHub antes de publicar |
| Publicação | `.github/workflows/publicar.yml` | GitHub Pages hoje; `teste` → teste.pop.hypebarbearia.com, `main` → pop.hypebarbearia.com |
| Ambiente de teste | `ambientes/teste/config.js` | Banco "Hype POP Teste" |
| Versões | [CHANGELOG.md](../../CHANGELOG.md), `ferramentas/versao.js`, `/versoes.html` | Toda versão entra no CHANGELOG |
| Protótipo | `prototipo/` | Dados fictícios |
| Concepção do POP | [docs/CONCEITO.md](../CONCEITO.md), [docs/UX.md](../UX.md) | |

Três detalhes que pegam quem chega:
- **Arquivo novo em `js/`** precisa entrar em três lugares (`index.html`, `ARQUIVOS` do `sw.js` e `tests/ambiente.js`); o `tests/coerencia.js` barra a publicação se faltar algum.
- **O banco de teste pausa** depois de 7 dias sem uso (plano gratuito). Para reativar: supabase.com → "Hype POP Teste" → Restore.
- **Acesso DEV** (`sistemas@`): "ver como" qualquer pessoa, hora simulada e diagnóstico. Use para conferir cada função antes de promover para a produção.

## 5. O que muda com o SuperApp

| Tema | Hoje (POP) | SuperApp | Fonte |
|---|---|---|---|
| Código do app | Sem build | Projeto com build (TypeScript e um framework leve), tipos gerados do banco; as telas do POP rodam dentro dele e migram aos poucos | [ADR-007](adr/007-interfaces-e-publicacao.md) |
| Hospedagem | GitHub Pages | Cloudflare Pages, no mesmo endereço por enquanto | ADR-007, D-31 |
| Banco | Migrações 001 a 025 | Continua a sequência: **026 em diante**, mesmo projeto | [ADR-001](adr/001-superapp-sobre-o-pop.md) |
| Funções (papéis) | `socio`, `gerente`, `barbeiro`, `atendente`, `dev` | Cinco funções (dono, consultor, gerente, atendente, barbeiro) mais a **marca** de sócio; `sou_socio()` vira `sou_dono()` | [05-permissoes.md](05-permissoes.md), D-19 |
| História | — | Tabela única `eventos`: linha do tempo do cliente e fila para o n8n | [ADR-009](adr/009-tabela-unica-de-eventos.md) |
| Integrações | Push | Celcoin, WhatsApp, Instagram, Claude, Meta, Google, n8n | [06-integracoes.md](06-integracoes.md) |
| Fluxos do n8n | — | Exportados em JSON no repositório | [07-arquitetura.md](07-arquitetura.md#4-código-e-publicação) |

### 5.1 Se você quiser construir do zero

O app do SuperApp **já é um projeto novo**: o código do POP não tem build e não serve de base técnica. O que está decidido é sobre **onde** o sistema vive e **o que ele não pode quebrar**, não sobre reaproveitar o código do POP.

| Nível | O que quer dizer | Situação |
|---|---|---|
| **1. Código do app do zero** | Framework, estrutura de pastas, componentes, padrão de telas, testes: tudo novo, à sua escolha | **Livre.** É o que o [ADR-007](adr/007-interfaces-e-publicacao.md) prevê; o framework é escolhido no início do desenvolvimento |
| **2. Reescrever as telas do POP no padrão novo** | As telas do POP deixam de ser o código antigo e passam a ser componentes do projeto novo | **Livre aos poucos.** Antes da virada, o POP pode rodar dentro do app novo como está, ou já reescrito, desde que a equipe não perceba diferença e os testes de hoje continuem passando |
| **3. Reescrever o POP inteiro antes de começar o SuperApp** | Parar o SuperApp até o POP estar refeito | **Descartado** pelo ADR-007 (atrasa tudo e mexe no que funciona). Para mudar, é preciso um ADR novo aprovado por Luis |
| **4. Banco ou repositório novos** | Outro projeto Supabase, outro backend ou outro repositório | **Contraria as D-01, D-02 e D-14 e o [ADR-001](adr/001-superapp-sobre-o-pop.md).** Só com ADR novo aprovado por Luis antes de qualquer código |

**Nada muda isto, em nenhum nível:**
- **O POP não para.** A equipe usa todo dia: checklists, notificações no celular, uso sem internet. Qualquer troca é testada no ambiente de teste, com celulares reais.
- **Mesmo endereço**, pop.hypebarbearia.com (D-31). A instalação no celular e as notificações ficam presas ao endereço; mudar obriga cada pessoa a reinstalar e a reativar.
- **Um app e um login** para POP e SuperApp (D-14).
- **Os dados atuais continuam**: pessoas, POPs, histórico dos checklists, notas fiscais dos parceiros. Banco novo significaria migrar tudo isso sem perder nada.
- **As regras do desenho valem para qualquer código**: escrita por funções do banco, RLS em toda tabela, eventos, parâmetros editáveis, permissões por função (seção 6).

Na prática: comece um projeto limpo (nível 1), ponha o POP atual para rodar dentro dele no primeiro passo (história 0.3.1) e reescreva as telas do POP quando fizer sentido (nível 2). Se mesmo assim você achar que banco ou repositório novos são melhores, escreva a proposta como ADR, com custo e risco da migração do POP, e leve a Luis antes de começar.

## 6. Os princípios técnicos

Os dez ADRs, em uma linha cada. Leia o ADR inteiro antes de mexer na área.

| ADR | Em uma linha | Status |
|---|---|---|
| [001](adr/001-superapp-sobre-o-pop.md) | SuperApp no mesmo banco e no mesmo repositório do POP | Aceito |
| [002](adr/002-celcoin-como-gateway.md) | Celcoin cobra; avisos chegam numa Edge Function; chamadas à API saem pelo n8n (IP fixo) | Aceito; falta P-20 e P-27 |
| [003](adr/003-eventos-para-o-n8n.md) | O banco manda eventos ao n8n em lotes, só quando há novos | Aceito |
| [004](adr/004-regras-de-envio-no-supabase.md) | Quem pode receber mensagem, quando e quantas vezes é decidido no banco, não no n8n | Aceito |
| [005](adr/005-autonomia-da-ia.md) | A IA só faz ações de uma lista fechada e passa para humano no resto | Aceito |
| [006](adr/006-migracao-do-cashbarber.md) | Virada única do Cashbarber, com ensaio no ambiente de teste; sem convivência | Aceito em parte |
| [007](adr/007-interfaces-e-publicacao.md) | Um só app para POP e SuperApp, com build, na Cloudflare Pages | Aceito |
| [008](adr/008-escrita-por-funcoes.md) | Toda escrita por funções do banco | Aceito |
| [009](adr/009-tabela-unica-de-eventos.md) | Uma tabela de eventos para a linha do tempo e para o n8n | Aceito |
| [010](adr/010-limites-trabalhistas-dos-parceiros.md) | Limites trabalhistas dos barbeiros parceiros no sistema | Recusado em parte; o resto em P-62 |

Os princípios de dados mais importantes ([03-dominio-e-dados.md](03-dominio-e-dados.md#1-princípios)):
- **Telefone é a chave do cliente**, no formato +55, único.
- **Estado em tabela, história em evento**, gravados juntos na mesma função e na mesma transação.
- **Nada é apagado** na operação: cancela, desativa ou arquiva. Exclusão real só por LGPD ou prazo de retenção.
- **Preço e regra ficam gravados no momento do uso.** Mudar o catálogo amanhã não muda o passado.
- **Valores em `numeric(12,2)`, datas em `timestamptz`, fuso `America/Recife`.**

E os de acesso ([05-permissoes.md](05-permissoes.md#2-princípios-para-o-superapp)):
- **RLS ligado em toda tabela nova.** Tabela sem regra não é lida por ninguém.
- **O barbeiro não lê tabelas de cliente**, só funções e visões próprias que devolvem os campos permitidos.
- **O n8n não usa a chave mestra**: ele chama funções específicas com uma credencial limitada.
- **A IA é um ator com permissões próprias**, e cada ação dela fica registrada com `ator_tipo = 'ia'`.
- **Ações sensíveis exigem motivo.**

Webhooks ([06-integracoes.md](06-integracoes.md#2-padrões-que-valem-para-todas)): gravar em `webhooks_recebidos` com o id externo **antes** de processar, responder 200 logo, não processar id repetido, e o estado só avança, nunca volta por um evento atrasado.

## 7. Ordem de leitura

```mermaid
flowchart LR
    A[1. Este guia] --> B[2. 00 Contexto]
    B --> C[3. 01 Glossário]
    C --> D[4. decisoes.md]
    D --> E[5. Processos da fase 1<br/>01 a 05, 11, 12]
    E --> F[6. 03 Dados<br/>04 Estados<br/>05 Permissões]
    F --> G[7. 07 Arquitetura<br/>e ADRs]
    G --> H[8. 09 Backlog]
    H --> I[9. 10 Perguntas<br/>em aberto]
```

| Tempo | O que ler | Para quê |
|---|---|---|
| 30 minutos | Este guia, [00-contexto.md](00-contexto.md), o roadmap da seção 8 | Entender o todo |
| Meio dia | [01-glossario-e-atores.md](01-glossario-e-atores.md), [decisoes.md](decisoes.md), [processos](02-processos/README.md) 01 a 05, 11 e 12 | Falar a língua da barbearia e saber como ela trabalha |
| Um dia | [03-dominio-e-dados.md](03-dominio-e-dados.md), [04-maquinas-de-estado.md](04-maquinas-de-estado.md), [05-permissoes.md](05-permissoes.md), [06-integracoes.md](06-integracoes.md), [07-arquitetura.md](07-arquitetura.md), [ADRs](adr/README.md) | Desenhar migrações e funções |
| Antes de cada história | A história no [backlog](09-backlog-fases-0-e-1.md), o processo citado, as tabelas, o estado, a permissão e as perguntas abertas | Executar |
| Quando precisar | [08-riscos-e-lgpd.md](08-riscos-e-lgpd.md), [referências](referencias/README.md) | Riscos, LGPD, dados do Cashbarber |

## 8. Roadmap e o que vem primeiro

| Fase | Entrega | Pronto quando |
|---|---|---|
| **0 · Fundação** | Funções novas, um só app com o POP dentro, núcleo de clientes e eventos, configuração, catálogo, importação de teste, landing page | Equipe num app só, clientes importados e conferidos no teste, catálogo cadastrado pelo dono, Celcoin testada |
| **1 · Operação** | Grade, agenda, comanda e caixa, assinaturas e régua na Celcoin, fechamento, conciliação, contas, comissão pelo pote com metas e ranking, monitoramento, ensaio e virada | **Cashbarber desligado**, todos os assinantes cobrados pelo SuperApp, primeira quinzena fechada pelo sistema |
| 2 · WhatsApp e IA | Caixa de entrada, IA agendando, plantão, automações | Nenhuma conversa fora do sistema |
| 3 · Marketing e vendas | Funis, gasto de anúncios, custo por assinante | Dono vê o custo por assinante de cada canal |
| 4 · Relacionamento | Brief pré-corte, healthscore, NPS, produtos, DRE | Fila de risco operando |
| 5 · App Hype | Autoatendimento do cliente | Clientes agendando e assinando sozinhos |

Só as fases 0 e 1 estão detalhadas em histórias ([09-backlog-fases-0-e-1.md](09-backlog-fases-0-e-1.md), com o diagrama de dependência dos épicos). As outras têm processos e dados desenhados, mas não histórias.

## 9. Como executar uma história

```mermaid
flowchart TD
    A[Pegar a próxima história<br/>na ordem do backlog] --> B{Tem bloqueio<br/>P-xx aberto?}
    B -- sim --> B1[Avisar Luis e pegar outra]
    B -- não --> C[Ler processo, dados,<br/>estado e permissão citados]
    C --> D{Falta regra?}
    D -- sim --> D1[Anotar HIPÓTESE H-xx<br/>em 10-perguntas e avisar Luis]
    D -- não --> E[Migração nova 026+<br/>tabelas com RLS]
    D1 --> E
    E --> F[Função do banco<br/>confere permissão e estado,<br/>grava estado e evento]
    F --> G[Testes da função]
    G --> H[Tela]
    H --> I[Branch teste:<br/>migração no banco de teste,<br/>site de teste]
    I --> J[Conferir com ver como<br/>em cada função]
    J --> K[Luis confere]
    K --> L[CHANGELOG e merge na main;<br/>migração na produção]
```

**Pronto quer dizer** ([backlog](09-backlog-fases-0-e-1.md), convenções):
- passa no ambiente de teste;
- os testes do POP e os novos estão verdes;
- toda escrita é por função que grava o evento;
- Luis conferiu;
- a versão está no CHANGELOG.

**Os nomes que você vai encontrar nos documentos:**

| Marca | Quer dizer |
|---|---|
| `D-xx` | Decisão tomada; vale |
| `P-xx` | Pergunta em aberto; pode bloquear a história |
| `[HIPÓTESE H-xx]` | Suposição usada até alguém dizer o contrário. Construa de forma fácil de mudar |
| `{parametro}` | Valor que o dono edita no painel; nunca fixo no código |
| `ADR-xxx` | Decisão técnica com contexto e consequências |

## 10. O que ainda bloqueia

A lista sempre atualizada fica no topo de [10-perguntas-em-aberto.md](10-perguntas-em-aberto.md). Em 08/12/2026:

| Quando | Pergunta | Quem |
|---|---|---|
| Antes da fase 0 | P-20 (passar as assinaturas do CashPag para uma conta Celcoin da Hype), P-27 (sandbox da Celcoin), exportação dos CSVs do Cashbarber | Luis |
| Durante a fase 0 | P-58 (incentivo de quem indica o SPA), P-51 (durações) | Dono |
| Antes da fase 1 | P-62 (registrar o "ok" do barbeiro e guardar documentos), P-64 (datas de pagamento da comissão), P-43 (revisão do advogado trabalhista) | Dono |

## 11. Acessos de que você vai precisar

Peça a Luis. Toda conta é em nome da Hype.

| Acesso | Para quê |
|---|---|
| Repositório `hype-barbearia/pop` no GitHub | Código, branches `teste` e `main`, publicação |
| Supabase: "Hype POP Teste" e, depois, "Hype Barbearia" | Banco, Edge Functions, Storage. Comece só pelo teste |
| Cloudflare Pages | Publicação do app novo (ADR-007) |
| Servidor do n8n | Fluxos e chamadas à Celcoin |
| Sandbox da Celcoin | Assinaturas, Pix, webhooks |
| Número de teste do WhatsApp (Meta) | Fase 2 |
| Chave da Claude API, com limite de gasto do teste | Fase 2 |

Nunca acesse o Cashbarber para alterar nada. Os dados de lá entram só pela importação única ([processo 05](02-processos/05-migracao-cashbarber.md)).

## 12. Glossário mínimo

O glossário completo está em [01-glossario-e-atores.md](01-glossario-e-atores.md).

| Termo | Quer dizer |
|---|---|
| **Assinante** | Cliente com plano mensal (Essential ou Infinity; Cabelo, Barba ou Cabelo e Barba) cobrado no cartão |
| **Avulso** | Serviço pago na hora, fora do plano |
| **Comanda** | O que o cliente consumiu na visita; o barbeiro registra, a atendente confere, cobra e fecha (D-18) |
| **Pote** | 35% do que as assinaturas faturaram no mês, dividido entre os barbeiros pelas fichas (D-45) |
| **Ficha** | Peso de cada serviço feito para assinante no pote: corte 40, barba 30, combo 60, acabamento 15 |
| **Cota-parte** | Nome da comissão nas telas do barbeiro (D-64) |
| **Quinzena** | Período de pagamento da comissão e da nota do parceiro (D-38; datas em P-64) |
| **Salão-Parceiro** | Barbeiros são parceiros MEI pela Lei 13.352/2016 e emitem NFS-e para a Hype; não são funcionários |
| **Marca de sócio** | Robson: trabalha como barbeiro, vê tudo e não altera, recebe como pró-labore (D-19, D-62) |
| **Régua de falha** | Sequência de novas tentativas e avisos quando a cobrança da assinatura é recusada |
| **Plantão** | Quem está atendendo a caixa de entrada agora (gerente ou atendente), separado da função (D-04) |
| **Linha do tempo** | Os eventos de um cliente, em ordem, na tabela `eventos` |
| **SPA** | Head Spa, Quick Massage e massagens; agenda e comissão próprias ([processo 12](02-processos/12-venda-do-spa.md)) |
| **POP** | Procedimento Operacional Padrão; o módulo de checklists que já existe |

## 13. Armadilhas conhecidas

| Armadilha | O que fazer |
|---|---|
| O Robson tem `papel = 'barbeiro'` com `socio = true`, mas recebe como pró-labore, não emite nota | Conferir o cadastro antes de migrar funções (história 0.2.3); fechamento trata o sócio à parte (D-62, H-116) |
| Metas e ranking têm risco trabalhista conhecido e aceito pelo dono | Seguir a D-64: palavras de parceria, aba própria, sem destaque para as últimas posições; nunca registrar pontualidade de parceiro ([ADR-010](adr/010-limites-trabalhistas-dos-parceiros.md)) |
| Dados do Cashbarber têm cadastros de preenchimento, estoque negativo e avaliações todas nota 5 | Limpar na importação, com conferência do dono ([levantamento](referencias/levantamentos/cashbarber-levantamento-2026-12.md), H-107) |
| A comissão diferenciada (+5 pontos no pote, 45% nos avulsos) é paga fora do pote | Ver [processo 04](02-processos/04-fechamentos.md) e H-101 |
| Datas de pagamento divergem (contrato, D-38, Cashbarber) | Não codificar data fixa: deixar em parâmetro até a P-64 |
| Dado de saúde do cliente é sensível pela LGPD | Campo próprio, consentimento específico, a IA não registra (D-33, risco L05) |
| Custo real do CashPag é 6,48% + R$ 2,69 por cobrança | Usar nos relatórios de custo (D-57) |
| Celcoin não avisa que o cartão foi vinculado no link | A conversão conta no primeiro aviso de tentativa de cobrança (D-40) |
| O POP está em produção | Nenhuma migração na produção antes do teste; nenhuma regra do POP quebra (história 0.2.2) |

## 14. Quando tiver dúvida

1. Procure em [decisoes.md](decisoes.md) e em [10-perguntas-em-aberto.md](10-perguntas-em-aberto.md).
2. Procure no processo e no documento da área.
3. Se não achar, não decida sozinho: anote a hipótese, siga com a opção mais fácil de mudar e avise Luis, que é o consultor responsável e faz a ponte com o dono (D-37).
