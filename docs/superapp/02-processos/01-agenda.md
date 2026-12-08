# 01 · Agenda: agendar, remarcar, cancelar, falta e encaixe

Fase 1. Substitui a agenda do Cashbarber.

## Objetivo

Cada barbeiro tem uma agenda que reflete a semana real dele, e cada horário marcado vira atendimento, falta ou cancelamento registrado. O cliente escolhe o barbeiro.

## Visão geral

```mermaid
flowchart TD
    G[Gerente publica a grade da semana] --> L{Horário livre?}
    P[Pedido do cliente<br/>balcão, telefone, WhatsApp, depois IA e App] --> L
    L -- não --> O[Oferece outro horário<br/>ou outro barbeiro]
    L -- sim --> V{Regras ok?<br/>até 7 dias, limites do plano}
    V -- não --> O
    V -- sim --> A[Agendamento criado]
    A --> C[Confirmação ao cliente]
    C --> D{Até 1 h antes}
    D -- remarca --> L
    D -- cancela --> X[Cancelado pelo cliente<br/>horário liberado]
    D -- mantém --> H{Cliente chegou?}
    H -- sim --> AT[Atendimento<br/>processo 02]
    H -- não --> F[Falta registrada<br/>entra no healthscore]
    E[Cliente chega sem horário] --> EN{Algum barbeiro livre agora?}
    EN -- sim --> ENC[Encaixe registrado] --> AT
    EN -- não --> O
```

## 1. Grade semanal dos barbeiros

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Gerente | Abre a semana seguinte, já copiada da semana anterior |
| 2 | Gerente | Ajusta dias, horário de entrada e saída, intervalos e folgas de cada barbeiro |
| 3 | Gerente | Publica a semana. Só semana publicada aceita agendamento |
| 4 | Sistema | Avisa se algum agendamento já marcado ficou fora da nova grade |

Regras:
- A grade muda toda semana (questionário 5.6). Por isso ela nasce como cópia da anterior, para a gerente só mexer no que mudou.
- Agendamento só até `{antecedencia_maxima_dias}` (7) dias. A grade da semana seguinte precisa estar publicada antes disso, ou o cliente não acha horário. `[HIPÓTESE H-06]`: como o cliente pode agendar 7 dias à frente, a grade da semana seguinte precisa estar publicada **até a segunda-feira da semana atual** (numa segunda, o cliente já agenda a segunda seguinte). O sistema lembra a gerente no sábado anterior.
- Folgas e ausências já existem no POP (`pessoas.folga`, `ausencias`). A agenda usa os mesmos dados, para não registrar folga em dois lugares.
- Dias sem expediente já existem no POP (`dias_fechados`) e bloqueiam a agenda inteira.

## 2. Agendar

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Cliente | Pede um horário: no balcão, por telefone ou mensagem (fase 1); pela IA (fase 2); pelo App Hype (fase 5) |
| 2 | Recepção | Busca o cliente pelo telefone. Se não existe, cria com nome e telefone |
| 3 | Recepção | Escolhe barbeiro, serviço ou serviços e horário. O sistema mostra só horários que comportam a duração dos serviços |
| 4 | Sistema | Confere as regras (abaixo) e cria o agendamento |
| 5 | Sistema | Envia a confirmação (fluxo C4: barbeiro, serviço, data, endereço, botões Confirmar e Remarcar). Na fase 1, sem WhatsApp API, a recepção envia pelo botão que abre o WhatsApp com o texto pronto (D-41) |

Regras:
- O cliente escolhe o barbeiro (5.1). Se ele não tem preferência, a recepção sugere o primeiro livre.
- Duração do agendamento = soma da duração dos serviços, pela duração do barbeiro escolhido quando ele tem a sua (D-47, H-86), senão pela média do catálogo.
- Horários de 15 em 15 minutos (D-43). Serviço sem duração cadastrada não aparece na agenda `[HIPÓTESE H-97]`.
- O SPA tem colunas próprias, por sala ou maca e por profissional ([processo 12](12-venda-do-spa.md), `[HIPÓTESE H-91]`).
- **Regra dos 15 minutos de espera (D-43).** Se o agendamento pode fazer o cliente esperar mais de 15 minutos (`[HIPÓTESE H-88]`: menos de 15 minutos entre o fim previsto do atendimento anterior do barbeiro e o início deste), o sistema avisa e pede confirmação. Quem confirma fica registrado como ciente e responde pela espera.
- Atendimento concluído antes do previsto (o barbeiro registra no app, D-18) libera o tempo que sobrou na agenda, para encaixe.
- Assinante: o sistema confere os dias do plano (D-21). No Essential, de quinta a sábado o serviço do plano sai com 50% de desconto. Não há teto de visitas; o plano Cabelo inclui acabamento e penteado (D-44). Serviço fora do plano é marcado como "cobrado à parte", para a recepção avisar o cliente.
- Assinatura suspensa: o cliente agenda como avulso (fluxo F4).
- Um cliente não pode ter dois agendamentos sobrepostos. `[HIPÓTESE H-07]`: um cliente pode ter mais de um agendamento futuro, em dias diferentes.

## 3. Remarcar e cancelar

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Cliente ou recepção | Pede para remarcar ou cancelar |
| 2 | Sistema | Confere se faltam pelo menos `{prazo_alteracao_horas}` (1) hora |
| 3a | Sistema | Dentro do prazo: remarca (volta à busca de horário) ou cancela e libera o horário |
| 3b | Sistema | Fora do prazo: o cliente não consegue sozinho. A recepção pode fazer, registrando o motivo `[HIPÓTESE H-08]` |

Regras:
- Remarcar mantém o mesmo agendamento, com o histórico do horário anterior.
- Cancelamento com menos de 1 hora, feito pela recepção, é registrado como "cancelado fora do prazo". `[HIPÓTESE H-79]`: conta como falta no healthscore.
- Quem cancela fora do prazo fica `{bloqueio_cancelamento_tardio_dias}` dias sem poder agendar, como hoje no Cashbarber (D-59). A recepção vê o aviso e pode liberar, com motivo `[HIPÓTESE H-114]`.
- Se a ficha do cliente tem um aviso "lembrar ao agendar", ele aparece para a recepção ao marcar `[HIPÓTESE H-111]`.

## 4. Confirmação e horário em risco

Vem com o WhatsApp (fase 2): lembrete 24 horas antes (C5) e, se o cliente não confirmou, tarefa para a recepção 3 horas antes (C6). Como o cliente pode cancelar até 1 hora antes, a recepção **não libera o horário só pela falta de confirmação**: primeiro tenta contato e registra a tentativa; libera se o cliente cancelar ou se não houver resposta até `{prazo_liberacao_min}` antes do horário `[HIPÓTESE H-72]`. Antes da fase 2, a confirmação é feita pela recepção (D-41).

## 5. Falta

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Sistema | Passados `{tolerancia_atraso_min}` minutos do horário sem check-in, o agendamento aparece como "atrasado" para a recepção (D-29) |
| 2 | Recepção | Marca "faltou" ou "chegou" |
| 3 | Sistema | Falta: registra, libera o restante do horário e, na fase 2, envia a mensagem para remarcar (C7) |

Regras:
- Falta não tem multa nem bloqueio; só entra no healthscore (5.4).
- `[HIPÓTESE H-09]`: assinante que falta não perde a visita do limite do plano.

## 6. Encaixe

| Passo | Quem | O que acontece |
|---|---|---|
| 1 | Cliente | Chega sem horário |
| 2 | Recepção | Vê os barbeiros livres agora e o próximo horário de cada um |
| 3 | Recepção | Cria o encaixe: um agendamento do tipo "encaixe", já com check-in |

Encaixe é um agendamento normal com outro tipo, para que ocupação, faltas e comissão contem igual. Também é encaixe o horário liberado por falta ou cancelamento e ocupado por outro cliente no mesmo dia.

## Exceções

| Situação | O que fazer |
|---|---|
| Barbeiro falta ou sai mais cedo | Gerente registra a ausência (já existe no POP); o sistema lista os agendamentos afetados para a recepção remarcar com outro barbeiro ou outro dia |
| Cliente quer dois serviços com barbeiros diferentes | Dois agendamentos em sequência |
| Cliente chega atrasado | Recepção decide: atende no tempo que resta, encaixa depois ou remarca |
| Horário ocupado por outro canal ao mesmo tempo | O sistema reserva o horário no momento da gravação; o segundo pedido recebe "horário indisponível" |

## O que o sistema registra

| Evento | Dados |
|---|---|
| Agendamento criado | cliente, barbeiro, serviços, início, fim, canal, quem criou |
| Agendamento remarcado | horário anterior, novo horário, quem, canal |
| Agendamento cancelado | quem, canal, antecedência, motivo se fora do prazo |
| Check-in | hora de chegada, quem marcou |
| Falta | horário, quem marcou |
| Encaixe | igual ao agendamento, tipo encaixe |
| Grade publicada | semana, barbeiro, quem publicou (não vai para a linha do tempo do cliente) |

## Parâmetros

`{antecedencia_maxima_dias}` = 7 · `{prazo_alteracao_horas}` = 1 · `{tolerancia_atraso_min}` = 15 (D-29) · `{bloqueio_cancelamento_tardio_dias}` = 2 (D-59) · intervalo entre horários = 15 (D-43) · `{folga_alerta_min}` = 15 (H-88).
