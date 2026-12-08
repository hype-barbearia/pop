# 09 · Indicação e parcerias

Fase 3. As regras de benefício são do dono e configuráveis (questionário 3.7, 3.8 e 1.13).

## Objetivo

Saber exatamente quem trouxe cada cliente, seja um cliente que indicou ou uma parceria, e liberar o benefício combinado sem controle manual.

## 1. Indicação

```mermaid
sequenceDiagram
    participant I as Indicador
    participant S as Sistema
    participant N as Indicado
    participant R as Recepção
    S->>I: Convite com link pessoal (M6) ou link no App Hype
    I->>N: Compartilha o link
    N->>S: Abre o link (landing page ou WhatsApp com código)
    S->>S: Cria o indicado com origem = indicador
    N->>S: Agenda, visita, assina
    S->>S: Confere a regra do benefício
    S->>I: Agradece e libera o benefício (M7)
    S->>N: Aplica o benefício do indicado
    S->>R: Avisa a recepção
```

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Sistema | Todo cliente tem um link e um código pessoal de indicação |
| 2 | Sistema | Convida para indicar quem está saudável há 30 dias e não foi convidado nos últimos 90 (M6) |
| 3 | Indicado | Chega pelo link; o código vai junto para o WhatsApp ou para a landing page |
| 4 | Sistema | Grava o indicador como origem do indicado |
| 5 | Sistema | Quando o indicado **assina**, libera os benefícios de quem indicou e de quem chegou, como o dono configurou |
| 6 | Recepção | Aplica o benefício no caixa ou na assinatura, conforme o tipo |

Regras:
- O benefício vale quando o indicado assina (blueprint). `[HIPÓTESE H-39]`: só depois da 1ª cobrança aprovada, para não premiar assinatura que nunca foi paga.
- Um indicado só pode ter um indicador, e só se for cliente novo (telefone inexistente na base).
- Indicar a si mesmo (mesmo telefone) não vale.
- Benefícios possíveis, todos configuráveis: desconto na mensalidade, serviço grátis (ex.: Head Spa), produto, crédito. `[HIPÓTESE H-40]`: benefício tem validade.
- Limite de indicações premiadas por indicador: configurável, sem limite por padrão.
- Indicação de boca, sem link: a recepção pode registrar o indicador no cadastro do cliente novo.

## 2. Parcerias

```mermaid
flowchart LR
    D[Dono cadastra a parceria:<br/>nome, cupom, link, condição, validade] --> L[Parceiro divulga]
    L --> C[Lead chega com cupom ou link]
    C --> O[Origem = parceria]
    O --> BV[Boas-vindas da parceria M8]
    BV --> V[Visita ou assinatura com a condição aplicada]
    V --> REL[Relatório da parceria:<br/>leads, conversões, receita, desconto concedido]
```

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Dono | Cadastra a parceria: nome, cupom, link, condição especial, validade, se exige comprovação (ex.: carteirinha) |
| 2 | Sistema | Gera o link rastreável e o cupom |
| 3 | Lead | Chega pelo link ou informa o cupom (na conversa, no balcão, no App Hype) |
| 4 | Sistema | Grava a parceria como origem e manda a boas-vindas da parceria (M8) |
| 5 | Recepção | Na comanda ou na assinatura, a condição é aplicada; confere a comprovação se exigida |
| 6 | Dono | Acompanha o relatório por parceria |

Regras:
- Parceria vencida ou desativada não aplica condição, mas a origem continua registrada.
- Cupom e indicação não se somam `[HIPÓTESE H-41]`; vale o primeiro registrado como origem.
- Condições de parceria são descontos do catálogo; a recepção não digita valor.

## O que o sistema registra

| Evento | Dados |
|---|---|
| Convite de indicação enviado | link, benefício vigente |
| Indicado cadastrado | indicador, link ou registro manual |
| Benefício liberado e usado | para quem, qual, validade, onde foi usado |
| Lead de parceria | parceria, cupom ou link |
| Condição de parceria aplicada | comanda ou assinatura, valor do desconto |
