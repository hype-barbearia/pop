# 10 · Execução de POPs

Já existe e está em produção (Hype POP v1.8). Este documento resume como funciona hoje e o que muda quando o POP vira módulo do SuperApp. A concepção completa está em [docs/CONCEITO.md](../../CONCEITO.md).

## Como funciona hoje

```mermaid
flowchart TD
    R[Rotina: checklists com janela,<br/>responsável e itens] -->|00:05 todo dia| E[Execuções do dia]
    E --> N[Lembrete no celular no horário]
    N --> M[Pessoa marca os itens<br/>foto quando exigido]
    M --> NF{Item não feito?}
    NF -- sim --> J[Justificativa e ocorrência automática]
    M --> C[Concluído]
    E -- passou da janela --> AT[Atrasado: avisa a gerente]
    AT -- 30 min --> SO[Alerta aos sócios]
    C --> CF{Exige conferência?}
    CF -- sim --> G[Gerente confere:<br/>conferido, com ressalva ou refazer]
    G -- refazer --> M
    RD[2 rondas surpresa por dia] --> RG[Gerente avalia conforme ou não conforme]
    RG -- não conforme --> OC[Ocorrência]
    V[Nova versão de POP] --> L[Leitura e termo de ciência<br/>de quem é responsável]
```

| Elemento | Resumo |
|---|---|
| POP | Procedimento com versão; nova versão exige nova leitura e "Li e entendi" |
| Rotina | Checklists da semana com janela de horário, responsável (fixo, revezamento, lista ou cargo) e itens (texto, foto, crítico) |
| Execução | Criada toda madrugada, respeitando folgas, sábado, ausências, dias fechados e revezamentos |
| Conferência e ronda | A gerente confere o que foi marcado e faz rondas surpresa |
| Ocorrência | Desvio com responsável, prazo e foto |
| Relatórios | Conformidade por mês, pessoa e checklist |

## O que muda no SuperApp

| Ponto | Mudança |
|---|---|
| Pessoas e funções | `pessoas` passa a ser a tabela da equipe de todo o SuperApp, com as cinco funções e a marca de sócio (D-19) |
| Folgas e ausências | Passam a valer também para a agenda e para o plantão da caixa de entrada (processos 01 e 07) |
| Fechamento de caixa | Vira item do checklist de fechamento, ligado ao fechamento no sistema `[HIPÓTESE H-22]` |
| Notas do parceiro | O valor vem do fechamento quinzenal (D-08, processo 04) |
| Nota baixa de cliente | `[HIPÓTESE H-42]`: nota de 0 a 6 com causa operacional (atraso, limpeza, conduta) vira ocorrência do POP, além do caso na fila da gerente |
| Painel | O painel do POP passa a ser uma seção do painel de gestão |
| Regras e textos | `regras` e `config_textos` passam a guardar os parâmetros do SuperApp inteiro |
| Treinamento | Entrada de funcionário usa os POPs do cargo (processo 11) |

## Regras que continuam

- Nada muda para a equipe no uso diário do POP: telas, lembretes, conferência e rondas continuam iguais.
- Toda mudança passa pelo ambiente de teste antes da produção.
- Dados do POP (execuções, fotos, ocorrências) não entram na linha do tempo do cliente, salvo a ocorrência ligada a uma nota de cliente.
