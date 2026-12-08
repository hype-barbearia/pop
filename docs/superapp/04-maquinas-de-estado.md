# Máquinas de estado (etapa 5)

7/12/2026. Para cada entidade: os estados, o diagrama e a tabela de transições. Uma transição que não está na tabela **não pode acontecer**: a função do banco que muda o estado recusa. Toda transição grava um evento na linha do tempo (etapa 4, seção 4).

Colunas das tabelas: **De → Para**, **Gatilho** (o que provoca), **Quem** (pessoa, cliente, IA, sistema, Celcoin), **Efeitos** (o que mais acontece junto).

## 1. Oportunidade (lead)

```mermaid
stateDiagram-v2
    [*] --> Novo: contato registrado
    Novo --> EmConversa: primeira resposta
    EmConversa --> Agendou: agendamento criado
    Agendou --> Compareceu: check-in
    Agendou --> EmConversa: falta ou cancelamento
    Compareceu --> Convertido: assinatura ou compra avulsa
    Compareceu --> Perdido: saiu sem converter
    Novo --> Perdido: sem resposta após retomadas
    EmConversa --> Perdido: sem resposta ou desistiu
    Perdido --> [*]
    Convertido --> [*]
```

As etapas entre Novo e Convertido são configuráveis por funil; as de cima são a sugestão inicial. Convertido e Perdido são fixas.

| De → Para | Gatilho | Quem | Efeitos |
|---|---|---|---|
| — → Novo | Cliente novo ou cliente sem oportunidade aberta faz contato | Sistema | Origem gravada (se cliente novo); funil escolhido (H-28) |
| Novo → Em conversa | Primeira resposta da IA ou de uma pessoa | IA ou plantão | — |
| Em conversa → Agendou | Agendamento criado para o cliente | Sistema | — |
| Agendou → Compareceu | Check-in | Recepção | — |
| Agendou → Em conversa | Falta ou cancelamento do agendamento | Sistema | Mensagem para remarcar (C7) |
| Compareceu → Convertido | Assinatura ativada ou comanda paga com serviço avulso | Sistema | Conversão enviada a Meta e Google (M2); avulso abre oportunidade no funil de assinantes (C8) |
| Compareceu → Perdido | Recepção marca que não converteu | Recepção | Motivo obrigatório |
| Novo ou Em conversa → Perdido | 3 dias sem resposta depois das retomadas (C2), ou desistência | Sistema ou pessoa | Motivo obrigatório ("sem resposta" automático) |
| qualquer → outro funil | Interesse mudou | IA ou pessoa | Mantém a etapa |

Regras: uma oportunidade aberta por cliente (H-29). Perdido não reabre; novo contato abre nova oportunidade.

## 2. Agendamento

```mermaid
stateDiagram-v2
    [*] --> Marcado: criado
    [*] --> EmAtendimento: encaixe
    Marcado --> Confirmado: cliente confirma
    Marcado --> Marcado: remarcado
    Confirmado --> Marcado: remarcado
    Marcado --> Cancelado: cancelado
    Confirmado --> Cancelado: cancelado
    Marcado --> EmAtendimento: check-in
    Confirmado --> EmAtendimento: check-in
    Marcado --> Faltou: sem check-in após tolerância
    Confirmado --> Faltou: sem check-in após tolerância
    EmAtendimento --> Concluido: comanda fechada
    Concluido --> [*]
    Cancelado --> [*]
    Faltou --> [*]
```

| De → Para | Gatilho | Quem | Efeitos |
|---|---|---|---|
| — → Marcado | Agendamento criado dentro das regras | Recepção, IA, cliente (App) | Horário reservado; confirmação (C4) |
| — → Em atendimento | Encaixe | Recepção | Tipo "encaixe" |
| Marcado → Confirmado | Cliente toca "Confirmar" ou a recepção registra | Cliente ou recepção | Cancela a tarefa de 3 horas (C6) |
| Marcado/Confirmado → Marcado | Remarcação, até 1 hora antes (recepção também depois, H-08) | Cliente, IA, recepção | Horário antigo liberado; nova confirmação; volta a "Marcado" |
| Marcado/Confirmado → Cancelado | Cancelamento, até 1 hora antes (recepção também depois) | Cliente, IA, recepção | Horário liberado; fora do prazo é marcado como tal (H-79) |
| Marcado/Confirmado → Em atendimento | Check-in | Recepção | Oportunidade → Compareceu |
| Marcado/Confirmado → Faltou | Recepção marca falta depois da tolerância de 15 minutos (D-29) | Recepção | Healthscore; mensagem C7; oportunidade volta a Em conversa |
| Em atendimento → Concluído | Comanda do atendimento fechada | Sistema | Visita contada; NPS em 2 horas (S1) |
| Faltou → Em atendimento | Cliente chega atrasado e a recepção decide atender | Recepção | Desfaz a falta, com registro `[HIPÓTESE H-47]` |

Regras: estados finais não mudam, exceto Faltou → Em atendimento no mesmo dia. Comanda aberta e não fechada no fim do dia aparece no fechamento do caixa (processo 04).

## 3. Assinatura

```mermaid
stateDiagram-v2
    [*] --> Pendente: link aberto
    [*] --> Ativa: assinou no balcão
    Pendente --> Ativa: dados de cobrança vinculados
    Pendente --> Expirada: link não concluído no prazo
    Ativa --> EmFalha: cobrança falhou
    EmFalha --> Ativa: pagamento regularizado
    EmFalha --> Suspensa: 3ª falha
    Suspensa --> Ativa: pagamento regularizado
    Suspensa --> Cancelada: 30 dias sem pagamento (D-27) ou pedido
    Ativa --> Pausada: ajuste da gerente
    Pausada --> Ativa: data de retorno
    Ativa --> Cancelada: pedido confirmado pela gerente
    EmFalha --> Cancelada: pedido confirmado pela gerente
    Pausada --> Cancelada: pedido confirmado pela gerente
    Expirada --> [*]
    Cancelada --> [*]
```

| De → Para | Gatilho | Quem | Efeitos |
|---|---|---|---|
| — → Pendente | Link de assinatura gerado e aberto | Recepção ou IA; cliente | Retomadas em 1 h e 24 h (C10) |
| — → Ativa | Assinatura no balcão, com os dados de cobrança vinculados | Recepção; Celcoin | Conversão (D-11); boas-vindas (C11); consentimento pedido; a 1ª cobrança segue a tabela da cobrança |
| Pendente → Ativa | Cliente vincula os dados de cobrança pelo link | Cliente; Celcoin | Igual acima |
| Pendente → Expirada | `{validade_link_dias}` sem concluir `[HIPÓTESE H-48]` | Sistema | Oportunidade segue aberta |
| Ativa → Em falha | Webhook de falha | Celcoin | Régua: alerta à gerente e mensagem ao cliente (F2) |
| Em falha → Ativa | Webhook de pagamento aprovado | Celcoin | Confirmação ao cliente; tarefas da régua fechadas |
| Em falha → Suspensa | 3ª falha | Celcoin ou sistema (P-27) | Cliente agenda como avulso; agendamentos futuros marcados como avulso; caso na fila da gerente (F4) |
| Suspensa → Ativa | Pagamento regularizado | Celcoin | Reativação (F5); nova data de cobrança (H-18) |
| Suspensa → Cancelada | 30 dias sem pagamento (D-27) ou pedido | Sistema ou gerente | Cobrança encerrada na Celcoin; reativação em 60 dias (F8) |
| Ativa → Pausada | Ajuste manual com motivo e data de retorno | Gerente | Cobrança parada na Celcoin |
| Pausada → Ativa | Data de retorno | Sistema | Cobrança volta (H-20) |
| Ativa, Em falha ou Pausada → Cancelada | Pedido confirmado, com motivo | Gerente | Cobrança encerrada; uso até o fim do mês pago (D-25); reativação em 60 dias |
| Ativa → Ativa (troca de plano) | Troca confirmada | Gerente | Novo plano na próxima cobrança (D-26); evento `assinatura.trocada` |

Regras:
- Só a gerente cancela, pausa ou troca de plano. O cliente e a IA só **pedem** (cria a tarefa).
- Cancelada não volta a Ativa: o cliente assina de novo, numa assinatura nova, para preservar o histórico `[HIPÓTESE H-49]`.
- Para o barbeiro, Ativa, Em falha e Pausada aparecem como "assinante ativo" `[HIPÓTESE H-50]`; Suspensa e Cancelada aparecem como "avulso".

## 4. Cobrança (uma por mês de assinatura)

```mermaid
stateDiagram-v2
    [*] --> Prevista: mês gerado
    Prevista --> Aprovada: pagamento aprovado
    Prevista --> Falhou: tentativa recusada
    Falhou --> Aprovada: nova tentativa, link ou Pix
    Falhou --> Falhou: nova tentativa recusada
    Falhou --> Perdida: assinatura suspensa e prazo vencido
    Prevista --> Cancelada: assinatura cancelada ou pausada
    Aprovada --> Estornada: estorno ou chargeback
    Aprovada --> [*]
    Perdida --> [*]
    Cancelada --> [*]
    Estornada --> [*]
```

| De → Para | Gatilho | Quem | Efeitos |
|---|---|---|---|
| — → Prevista | Início do ciclo da assinatura | Sistema | Conta a receber |
| Prevista → Aprovada | Webhook de aprovação | Celcoin | Lançamento de receita; pote; comprovante (F1) |
| Prevista → Falhou | Webhook de recusa | Celcoin | Tentativa registrada (1ª); assinatura → Em falha |
| Falhou → Falhou | Nova tentativa recusada | Celcoin | Tentativa 2 (F3) ou 3 (F4: suspensão) |
| Falhou → Aprovada | Pagamento regularizado | Celcoin | Lançamento; assinatura volta a Ativa |
| Falhou → Perdida | Assinatura cancelada depois da suspensão | Sistema | Conta a receber baixada como perda |
| Prevista → Cancelada | Assinatura cancelada antes da data, ou pausada | Sistema | Conta a receber removida |
| Aprovada → Estornada | Estorno pela gerente ou chargeback | Gerente ou Celcoin | Lançamento negativo; assinatura → Em falha se chargeback |

Regra: o número da tentativa vem da Celcoin ou do sistema, conforme a P-27. A régua conta tentativas **por cobrança**, não por assinatura.

## 5. Conversa

```mermaid
stateDiagram-v2
    [*] --> IA: mensagem nova
    IA --> AguardandoHumano: passagem
    AguardandoHumano --> Humano: pessoa assume
    Humano --> IA: pessoa devolve
    Humano --> Encerrada: pessoa encerra
    IA --> Encerrada: 24 h sem mensagem
    Encerrada --> IA: cliente escreve de novo
    AguardandoHumano --> AguardandoHumano: 2 h sem resposta (alerta)
```

| De → Para | Gatilho | Quem | Efeitos |
|---|---|---|---|
| — → IA | Primeira mensagem ou mensagem depois de encerrada | Cliente | IA responde; cliente identificado ou criado |
| IA → Aguardando humano | Um dos motivos de passagem (processo 07) | IA | Resumo e motivo; plantão notificado; cliente avisado do prazo |
| Aguardando humano → Humano | Pessoa assume | Plantão ou gerente | IA silencia; automações de marketing e CS retidas |
| Aguardando humano (permanece) | 2 horas sem assumir | Sistema | Alerta à gerente, ou ao dono se ela é o plantão (H-32) |
| Humano → IA | Pessoa devolve | Pessoa | IA retoma com o histórico |
| Humano → Encerrada | Pessoa encerra | Pessoa | Automações retidas são liberadas |
| IA → Encerrada | 24 h sem mensagem (H-33) | Sistema | — |
| Encerrada → IA | Cliente escreve de novo | Cliente | Mesma conversa reaberta `[HIPÓTESE H-51]` |

Regra: se uma conversa humana fica sem mensagem por 24 h, ela não fecha sozinha; aparece na lista de "conversas paradas" do plantão `[HIPÓTESE H-52]`.

## 6. Cliente

A situação do cliente é calculada, não editada à mão. Ela é recalculada a cada visita, mudança de assinatura e na varredura diária das 8h.

```mermaid
stateDiagram-v2
    [*] --> Lead: primeiro contato
    Lead --> Saudavel: primeira visita ou assinatura
    Saudavel --> Atencao: healthscore 50 a 79 (P-07)
    Atencao --> Saudavel: volta a visitar
    Saudavel --> Risco: sem visita no prazo
    Atencao --> Risco: sem visita no prazo ou score abaixo de 50
    Risco --> Saudavel: visita ou agendamento
    Risco --> Inativo: avulso com 2 meses sem visita
    Inativo --> Saudavel: visita
    Saudavel --> Cancelado: assinatura cancelada
    Atencao --> Cancelado: assinatura cancelada
    Risco --> Cancelado: assinatura cancelada
    Cancelado --> Saudavel: assina de novo ou visita como avulso
```

| Situação | Assinante | Avulso |
|---|---|---|
| Lead | — | Nunca visitou nem assinou |
| Saudável | Visitou nos últimos 15 dias ou tem agendamento futuro | Visitou no último mês |
| Atenção | Healthscore entre 50 e 79, se a P-07 adotar o score | Idem |
| Risco | 15 dias sem visita e sem agendamento | 1 mês sem visita |
| Inativo | — (assinante não fica inativo; fica em risco até cancelar) | 2 meses sem visita |
| Cancelado | Cancelou e não voltou | — |

| Transição | Efeitos |
|---|---|
| → Atenção | Gatilho automático da faixa (S8): convite para Head Spa ou horário com o barbeiro preferido |
| → Risco | Assinante: mensagem com horários (S4), depois tarefa para a gerente aos 22 dias (S5, D-07). Avulso: mensagem de retorno (S6) |
| → Inativo | Oferta de reativação (S7) |
| → Cancelado | Reativação em 60 dias (F8) |
| → Saudável vindo de Risco ou Inativo | Fecha o caso da gerente, com resultado "voltou" |

Regras:
- **Assinatura suspensa conta como avulso** para os prazos de risco, porque o cliente passa a agendar como avulso.
- O estado "Atenção" só existe se a P-07 adotar o healthscore. Sem ele, a máquina tem Lead, Saudável, Risco, Inativo e Cancelado.
- A importação do Cashbarber precisa da data da última visita, senão todos entram em Risco no primeiro dia (processo 05).

## 7. Estados menores

| Entidade | Fluxo de estados | Quem muda |
|---|---|---|
| Comanda | aberta → fechada → (estornada); aberta → pendente → fechada | Recepção; estorno só gerente |
| Caixa do dia | aberto → fechado → conferido; conferido → aberto só com ajuste da gerente | Atendente fecha, gerente confere |
| Quinzena | calculada → conferida → aprovada → publicada; publicada não muda (H-25) | Sistema, gerente, dono |
| Tarefa | aberta → em andamento → concluída (com resultado); aberta → vencida (alerta) | Responsável; sistema marca vencida |
| Envio automático | agendado → enviado → entregue/lido; agendado → retido (regra) → agendado; enviado → falhou → nova tentativa → fila de erros | Subfluxo Enviar WhatsApp |
