# Arquitetura técnica (etapa 8)

7/12/2026. Como o app único (gestão, barbeiro, POP e, na fase 5, cliente), o Supabase, as Edge Functions, o n8n e a hospedagem se encaixam. As decisões estão registradas como ADRs em [adr/](adr/README.md).

## 1. Visão geral

POP e SuperApp são um só app (D-14): um endereço, um login, telas conforme a função da pessoa.

```mermaid
flowchart TB
    subgraph Pessoas
        EQ[Equipe no balcão<br/>e no computador]
        BB[Barbeiros<br/>no celular]
        CL[Clientes<br/>WhatsApp, Instagram, App]
    end
    subgraph App["Hype · um app web instalável"]
        PN[Gestão: dono, sócio,<br/>consultor, gerente, atendentes]
        AB[Barbeiro: agenda, quinzena,<br/>ranking, metas]
        POP[POP: checklists, POPs,<br/>ocorrências]
        AH[Cliente: App Hype<br/>fase 5]
    end
    LP[Landing page]
    subgraph SB["Supabase (projeto Hype Barbearia)"]
        AU[Auth]
        PG[(Postgres<br/>tabelas, RLS, funções,<br/>eventos, pg_cron)]
        RT[Realtime]
        EF[Edge Functions<br/>webhooks, IA, envio, Celcoin]
        ST[Storage<br/>fotos, documentos, mídias]
    end
    N8[n8n<br/>fluxos e varreduras]
    subgraph Ext[Serviços externos]
        WA[WhatsApp e Instagram]
        CC[Celcoin]
        CA[Claude API]
        MG[Meta Ads e Google Ads]
    end
    EQ --> PN
    EQ --> POP
    BB --> AB
    BB --> POP
    CL --> AH
    CL --> LP
    CL <--> WA
    App --> AU
    App -- funções e leitura com RLS --> PG
    RT --> App
    LP -- lead e origem --> EF
    WA -- webhook --> EF
    CC -- webhook --> EF
    EF --> PG
    EF <--> CA
    EF --> WA
    EF <--> CC
    PG -- lotes de eventos --> N8
    N8 -- funções --> PG
    N8 -- enviar --> EF
    N8 <--> MG
```

## 2. Peças e responsabilidades

| Peça | O que faz | Observação |
|---|---|---|
| **Gestão** (no app único) | Todos os módulos para dono, sócio, consultor, gerente e atendentes, conforme a função. Balcão (agenda, comanda, caixa), caixa de entrada, CRM, financeiro, configuração | Computador e celular. Tempo real na agenda e na caixa de entrada |
| **Barbeiro** (no app único) | Agenda do dia, quinzena, ranking, metas, POPs; brief e ofertas | Celular. Agenda, quinzena, ranking e metas na fase 1 (D-16); brief na fase 4 |
| **Cliente** (App Hype) | Autoatendimento do cliente, com entrada própria no mesmo sistema | Fase 5 |
| **Landing page** | Captação com Pixel e tag do Google; grava a origem (UTM, `gclid`) e cria o lead | Fase 0 |
| **POP** (no app único) | Continua funcionando como hoje, dentro do mesmo app | Telas migram para o padrão novo aos poucos (ADR-007) |
| **Postgres** | Fonte única: tabelas, regras de acesso, funções que mudam estado e gravam eventos, tarefas agendadas (`pg_cron`) | Tudo o que é regra de negócio mora aqui |
| **Edge Functions** | Webhooks (WhatsApp, Instagram, Celcoin), atendimento com IA, `enviar_whatsapp`, entrada de leads da landing page (as chamadas à Celcoin saem pelo n8n, que tem IP fixo, D-39) | Código com segredo e acesso externo |
| **Realtime** | Atualiza agenda, caixa de entrada e POP sem recarregar | Já usado no POP |
| **Storage** | Fotos do POP, documentos (notas, contratos), mídias das conversas | Buckets privados |
| **n8n** | Roteador e fluxos M, C, F, S; varreduras; mídia e conversões | Não guarda dado de negócio; lê e grava pelo Supabase |

## 3. Como as peças conversam

### 3.1 Uma ação da equipe (ex.: agendar no balcão)

```mermaid
sequenceDiagram
    participant P as Painel
    participant DB as Postgres
    participant RT as Realtime
    participant N as n8n
    P->>DB: agendar(cliente, barbeiro, serviços, início)
    DB->>DB: confere permissão, regras e horário livre
    DB->>DB: grava agendamento + evento agendamento.criado
    DB-->>P: ok
    DB-->>RT: mudança na agenda
    RT-->>P: outras telas atualizam
    DB->>N: lote de eventos novos (a cada minuto, só se houver)
    N->>N: fluxo C4 (confirmação)
    N->>DB: enviar_whatsapp(C4, cliente, agendamento)
```

### 3.2 Um webhook (ex.: cobrança aprovada na Celcoin)

```mermaid
sequenceDiagram
    participant C as Celcoin
    participant EF as Edge Function
    participant DB as Postgres
    participant N as n8n
    C->>EF: webhook pagamento aprovado
    EF->>EF: confere assinatura
    EF->>DB: grava em webhooks_recebidos (id único)
    EF-->>C: 200
    EF->>DB: registrar_pagamento(cobrança)
    DB->>DB: cobrança aprovada, assinatura ativa, lançamento, evento
    DB->>N: lote de eventos novos
    N->>DB: enviar_whatsapp(F1, comprovante)
```

### 3.3 Uma mensagem do cliente

```mermaid
sequenceDiagram
    participant W as WhatsApp
    participant EF as Edge Function
    participant DB as Postgres
    participant IA as Claude API
    W->>EF: webhook mensagem
    EF->>DB: grava webhook e mensagem; identifica cliente
    alt conversa com humano
        DB-->>DB: Realtime avisa o painel
    else conversa com a IA
        EF->>IA: contexto + ferramentas
        IA-->>EF: resposta ou ação
        EF->>DB: executa ação pela função do banco
        EF->>DB: enviar_whatsapp(resposta)
        DB-->>W: mensagem enviada
    end
```

## 4. Código e publicação

| Tema | Proposta | ADR |
|---|---|---|
| Repositório | Este; POP e SuperApp publicados juntos como um app só | [ADR-001](adr/001-superapp-sobre-o-pop.md) |
| Tecnologia | Projeto com build (TypeScript e um framework leve), tipos gerados do banco; as telas atuais do POP rodam dentro dele e migram aos poucos | [ADR-007](adr/007-interfaces-e-publicacao.md) |
| Hospedagem | Cloudflare Pages para o app inteiro; por enquanto em pop.hypebarbearia.com (D-31) | [ADR-007](adr/007-interfaces-e-publicacao.md) |
| Banco | Migrações numeradas em `supabase/migrations/`, continuando a sequência do POP (026 em diante) | ADR-001 |
| Fluxos do n8n | Exportados em JSON no repositório | — |
| Testes | Testes das funções do banco (regras e transições), testes das telas principais e os testes atuais do POP | — |

## 5. Ambientes

Mesmo processo do POP: branch `teste` publica no ambiente de teste com o banco "Hype POP Teste"; `main` publica na produção depois da conferência de Luis.

| | Teste | Produção |
|---|---|---|
| Banco | Hype POP Teste | Hype Barbearia |
| WhatsApp | Número de teste da Meta | Número da Hype |
| Celcoin | Sandbox da Celcoin (existe; ver [celcoin-api](referencias/levantamentos/celcoin-api.md)) | Conta da Hype |
| Claude API | Mesma chave, com limite de gasto separado | — |
| n8n | Fluxos de teste apontando para o banco de teste | Fluxos de produção |
| Meta e Google | Eventos de teste | Contas da Hype |

O plano gratuito pausa o projeto de teste depois de 7 dias sem uso (README). Com o SuperApp, vale passar o projeto de teste para um plano que não pause `[HIPÓTESE H-66]`.

## 6. Segurança

- Regras de acesso em toda tabela; escrita só por funções (etapa 6, [ADR-008](adr/008-escrita-por-funcoes.md)).
- Segredos só nas Edge Functions e em `privado.config`.
- Cartão nunca passa pelo SuperApp (Celcoin).
- O n8n usa credencial limitada.
- Registro de acessos (já existe no POP) e de ações sensíveis.

## 7. Operação e monitoramento

| O quê | Como |
|---|---|
| Erros das telas | `erros_app` (já existe) |
| Integrações | Última chegada de cada webhook e fila de erros de envio, no painel técnico |
| Tarefas agendadas | `pg_cron` com registro de execução; o painel técnico mostra a última de cada uma |
| Fluxos do n8n | Painel mostra eventos não entregues ao n8n há mais de 5 minutos |
| Custos | WhatsApp por envio, Claude por conversa, Supabase e n8n pelo plano |
| Backup | Backups do Supabase conforme o plano; cópia mensal automática guardada pela Hype (D-20); destino e guarda `[HIPÓTESE H-75]` |

## 8. Capacidade

Uma unidade, cerca de 1.300 atendimentos e 20 a 40 mil eventos por mês, 10 pessoas na equipe e algumas centenas de clientes no App. Tudo cabe com folga num projeto Supabase pago de entrada; o limite prático está no custo de WhatsApp e da Claude API, não na infraestrutura.

## 9. ADRs

| # | Decisão | Status |
|---|---|---|
| [001](adr/001-superapp-sobre-o-pop.md) | Construir o SuperApp sobre o banco e o repositório do POP | Aceito (D-01, D-02) |
| [002](adr/002-celcoin-como-gateway.md) | Celcoin como gateway de cobrança | Aceito (D-06) |
| [003](adr/003-eventos-para-o-n8n.md) | O banco envia os eventos ao n8n em lotes | Aceito |
| [004](adr/004-regras-de-envio-no-supabase.md) | Regras de envio de mensagens no Supabase | Aceito |
| [005](adr/005-autonomia-da-ia.md) | Limites de autonomia da IA | Aceito |
| [006](adr/006-migracao-do-cashbarber.md) | Migração do Cashbarber em virada única com ensaio | Aceito em parte (D-05) |
| [007](adr/007-interfaces-e-publicacao.md) | Um só app para POP e SuperApp | Aceito |
| [008](adr/008-escrita-por-funcoes.md) | Toda escrita por funções do banco | Aceito |
| [009](adr/009-tabela-unica-de-eventos.md) | Uma tabela de eventos para a linha do tempo e para o n8n | Aceito |
| [010](adr/010-limites-trabalhistas-dos-parceiros.md) | Limites trabalhistas dos barbeiros parceiros no sistema | Recusado em parte (D-61 a D-63) |
