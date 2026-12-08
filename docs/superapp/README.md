# Hype SuperApp · Documentos de desenho

Desenho concluído, desenvolvimento não iniciado. Regras de trabalho em [CLAUDE.md](../../CLAUDE.md).

**Vai programar? Comece pelo [guia do programador](guia-do-programador.md).**

## Mapa

```mermaid
flowchart LR
    G[Guia do<br/>programador] --> ENT
    subgraph ENT[Entender]
        C00[00 Contexto] --> C01[01 Glossário]
        C01 --> C02[02 Processos]
    end
    subgraph DES[Desenhar]
        C03[03 Dados] --> C04[04 Estados]
        C04 --> C05[05 Permissões]
        C05 --> C06[06 Integrações]
        C06 --> C07[07 Arquitetura<br/>e ADRs]
    end
    subgraph EXE[Executar]
        C09[09 Backlog] --> C10[10 Perguntas]
    end
    ENT --> DES --> EXE
    DEC[decisoes.md<br/>vale sobre tudo] -.-> ENT
    DEC -.-> DES
    DEC -.-> EXE
```

## Documentos

| # | Documento | Conteúdo |
|---|---|---|
| — | [Guia do programador](guia-do-programador.md) | Ecossistema, regras de ouro, ordem de leitura, como executar uma história |
| — | [Pendências do desenvolvimento](pendencias-desenvolvimento.md) | O que está pronto no teste e o que depende de Luis ou do dono |
| 00 | [Contexto](00-contexto.md) | Entendimento, o que já existe (Hype POP), contradições, lacunas, roadmap revisado |
| 01 | [Glossário e atores](01-glossario-e-atores.md) | Termos do negócio, pessoas e sistemas, quem faz o quê |
| 02 | [Processos](02-processos/README.md) | 12 processos com diagrama, passos, regras e registros |
| 03 | [Domínio e dados](03-dominio-e-dados.md) | Entidades, diagramas ER, linha do tempo, configuração |
| 04 | [Máquinas de estado](04-maquinas-de-estado.md) | Oportunidade, agendamento, assinatura, cobrança, conversa, cliente |
| 05 | [Permissões](05-permissoes.md) | Funções, matriz por entidade e ação, RLS |
| 06 | [Integrações](06-integracoes.md) | WhatsApp, Instagram, Celcoin, Meta, Google, Claude, n8n |
| 07 | [Arquitetura](07-arquitetura.md) | Peças, fluxos, ambientes, monitoramento |
| — | [ADRs](adr/README.md) | 10 decisões de arquitetura |
| 08 | [Riscos e LGPD](08-riscos-e-lgpd.md) | Riscos com mitigação, bases legais, retenção, direitos |
| 09 | [Backlog das fases 0 e 1](09-backlog-fases-0-e-1.md) | Épicos e histórias com critérios de aceite |
| 10 | [Perguntas em aberto](10-perguntas-em-aberto.md) | Perguntas, bloqueios por fase e hipóteses |
| — | [Decisões](decisoes.md) | Registro de cada decisão, com data; vale sobre os outros documentos |
| — | [Referências](referencias/README.md) | Documentos de origem, levantamentos (Cashbarber, pote, catálogo, Celcoin, orientação trabalhista) e prompts |
