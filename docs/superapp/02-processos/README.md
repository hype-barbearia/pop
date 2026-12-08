# Mapa de processos (etapa 3)

Um arquivo por processo. Cada um traz diagrama, passos, quem executa, regras, exceções, o que o sistema registra e o que está em aberto. A ordem segue o roadmap revisado (D-09): primeiro os processos da operação, que entram na fase 1.

| # | Processo | Fase | Situação |
|---|---|---|---|
| 01 | [Agenda: agendar, remarcar, cancelar, falta e encaixe](01-agenda.md) | 1 | Rascunho |
| 02 | [Atendimento na cadeira e registro no caixa](02-atendimento-e-caixa.md) | 1 (brief na 4) | Rascunho |
| 03 | [Assinatura, cobrança recorrente e régua de falha](03-assinatura-e-cobranca.md) | 1 | Rascunho |
| 04 | [Fechamento de caixa, conciliação e comissões](04-fechamentos.md) | 1 (com pote, metas e ranking, D-16) | Rascunho |
| 05 | [Migração do Cashbarber](05-migracao-cashbarber.md) | 0 e 1 | Rascunho |
| 06 | [Lead → conversa → agendamento → visita → conversão](06-lead-ate-conversao.md) | 2 e 3 | Rascunho |
| 07 | [Atendimento no WhatsApp com IA e passagem para humano](07-whatsapp-ia-e-humano.md) | 2 | Rascunho |
| 08 | [Retenção, NPS e reativação](08-retencao-nps-reativacao.md) | 4 | Rascunho |
| 09 | [Indicação e parcerias](09-indicacao-e-parcerias.md) | 3 | Rascunho |
| 10 | [Execução de POPs](10-execucao-de-pops.md) | já existe | Rascunho |
| 11 | [Entrada e saída de funcionário](11-entrada-e-saida-de-funcionario.md) | 0 | Rascunho |
| 12 | [Venda do SPA (Head Spa, Quick Massage e massagens)](12-venda-do-spa.md) | 1 a 4 | Rascunho |

## Convenções

- **Quem:** usa os atores de [01-glossario-e-atores.md](../01-glossario-e-atores.md). "Recepção" significa gerente ou atendente no balcão.
- **Registro:** cada linha da seção "O que o sistema registra" vira um evento na linha do tempo do cliente, salvo quando indicado.
- **Parâmetros** entre chaves, como `{antecedencia_maxima_dias}`, são valores que o dono edita em Regras. O valor entre parênteses é o definido no questionário.
- `[HIPÓTESE H-xx]` e `P-xx` remetem a [10-perguntas-em-aberto.md](../10-perguntas-em-aberto.md).
