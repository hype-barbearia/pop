# 11 · Entrada e saída de funcionário

Fase 0 (a base já existe no POP: cadastro em `pessoas` e login por link mágico).

## Objetivo

Quem entra começa a trabalhar no primeiro dia com o acesso certo e os POPs do cargo; quem sai perde o acesso na hora, sem deixar cliente, agendamento, conversa ou comissão sem dono.

## Entrada

```mermaid
flowchart TD
    A[Dono cadastra a pessoa:<br/>nome, e-mail, cargo, função, turno, folga] --> B{Barbeiro parceiro?}
    B -- sim --> C[Dados do MEI, contrato de parceria,<br/>data de início no pote]
    B -- não --> D[Atendente ou gerente]
    C --> E[Entra na grade da agenda]
    D --> F[Entra na escala do plantão, se atendente ou gerente]
    E --> G[Recebe o e-mail de acesso]
    F --> G
    G --> H[POPs do cargo com termo de ciência]
    H --> I[Checklists começam no dia de início]
```

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Dono | Cadastra a pessoa com função e data de início |
| 2 | Dono | Barbeiro parceiro: dados do MEI e contrato de parceria (exigido pela Lei 13.352/2016). `[HIPÓTESE H-43]`: o contrato fica anexado no cadastro, no bucket privado `documentos` que já existe |
| 3 | Gerente | Inclui o barbeiro na grade da agenda, ou a atendente na escala do plantão |
| 4 | Sistema | Envia o acesso por e-mail; a função define o que a pessoa vê |
| 5 | Pessoa | Lê os POPs do cargo e assina o termo de ciência; usa o app de treino que o POP já tem |
| 6 | Sistema | Checklists, agenda e pote passam a contar a partir da data de início |

## Saída

```mermaid
flowchart TD
    A[Dono registra a saída e a data] --> B[Acesso bloqueado na hora<br/>sessões encerradas, notificações removidas]
    B --> C{Barbeiro?}
    C -- sim --> D[Lista agendamentos futuros<br/>para a recepção remarcar]
    D --> E[Clientes com ele como barbeiro preferido:<br/>preferência marcada para revisão]
    E --> F[Fechamento da quinzena até a data de saída<br/>e última nota do parceiro]
    C -- não --> G[Conversas e casos atribuídos<br/>voltam para o plantão ou a gerente]
    F --> H[Dados guardados pelo prazo definido P-15]
    G --> H
```

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Dono | Registra a saída com data e motivo |
| 2 | Sistema | Bloqueia o acesso imediatamente: login, sessões abertas e notificações (8.9) |
| 3 | Sistema | Remove a pessoa das rotinas, da grade e da escala do plantão a partir da data |
| 4 | Recepção | Barbeiro: remarca os agendamentos futuros com outro barbeiro, avisando cada cliente |
| 5 | Sistema | Conversas, tarefas e casos atribuídos à pessoa voltam ao plantão ou à gerente |
| 6 | Sistema | Barbeiro: calcula a comissão proporcional da quinzena e gera a última nota do parceiro |
| 7 | Sistema | Guarda os dados da pessoa pelo prazo definido (P-15) |

Regras:
- **Ninguém é apagado.** A pessoa fica desativada, para que atendimentos, comissões, execuções e notas antigos continuem mostrando quem fez.
- O barbeiro nunca teve telefone de cliente nem pôde exportar contatos (8.8), então não há base de clientes a recuperar dele.
- `[HIPÓTESE H-44]`: o cliente que tinha o barbeiro que saiu como preferido recebe, na fase 2, uma mensagem com a sugestão de outro barbeiro, feita pela gerente.
- Readmissão reativa o mesmo cadastro.

## O que o sistema registra

| Registro | Dados |
|---|---|
| Entrada | data, função, cargo, quem cadastrou, contrato (parceiro) |
| Mudança de função ou cargo | de, para, quem, quando |
| Saída | data, motivo, quem registrou, o que foi redistribuído |
| Acessos | login e bloqueio (já existe o registro de acessos do DEV) |
