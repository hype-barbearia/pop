# 07 · Atendimento no WhatsApp com IA e passagem para humano

Fase 2. Roda no Supabase com a Claude API, não no n8n. Os limites de autonomia da IA viram um ADR na etapa 8.

## Objetivo

Todo cliente recebe resposta na hora, a qualquer horário. A IA resolve o que é rotina e passa para uma pessoa tudo o que precisa de decisão humana, com o contexto pronto. Nenhuma conversa fica sem dono.

## Visão geral

```mermaid
sequenceDiagram
    participant C as Cliente
    participant M as WhatsApp ou Instagram
    participant S as Supabase
    participant IA as IA (Claude)
    participant P as Plantão
    C->>M: Mensagem
    M->>S: Webhook
    S->>S: Identifica o cliente, grava na conversa
    alt Conversa com humano
        S-->>P: Notifica quem está com a conversa
    else Conversa com a IA
        S->>IA: Mensagem + ficha + catálogo + agenda + regras
        IA->>S: Resposta ou ação (agendar, enviar link) ou pedido de passagem
        S->>M: Envia a resposta
        M->>C: Resposta
        opt Precisa de humano
            S-->>P: Passa a conversa, com resumo e motivo
            P->>S: Assume
            P->>C: Atende pelo painel
            P->>S: Encerra ou devolve à IA
        end
    end
```

## O que a IA faz sozinha `[HIPÓTESE H-30]`

| Pode | Não pode |
|---|---|
| Informar horário, endereço, serviços, planos e preços do catálogo | Criar preço, desconto ou condição fora do catálogo |
| Consultar horários livres e agendar, remarcar ou cancelar dentro das regras do processo 01 | Agendar fora das regras (prazo de 1 hora, 7 dias, limites do plano) |
| Enviar o link de assinatura ou de pagamento | Trocar de plano ou cancelar assinatura |
| Registrar consentimento e "SAIR" | Prometer algo que dependa da gerente |
| Responder dúvidas sobre o próprio agendamento e o próprio plano | Falar de pagamento de outro cliente ou dados de terceiros |
| Coletar a nota pós-atendimento e o motivo | Discutir reclamação |

## Quando passa para humano

| Motivo | Para quem |
|---|---|
| Troca de plano ou cancelamento | Gerente (D-07, questionário 8.1) |
| Reclamação, insatisfação, nota de 0 a 6 | Gerente |
| Cliente pede para falar com uma pessoa | Plantão |
| Pedido fora das regras (encaixe hoje, remarcar em cima da hora, desconto) | Plantão |
| Problema de cobrança que o link não resolve | Plantão |
| Pedido de acesso ou exclusão de dados (LGPD) | Dono, via tarefa (S13) |
| A IA não entendeu depois de `{tentativas_sem_progresso}` trocas, ou a confiança é baixa | Plantão |
| Assunto sensível ou pessoal | Plantão, sem que a IA registre o conteúdo |

## Plantão da caixa de entrada

- **Quem:** a gerente por padrão; quando ela está ausente ou de folga (dados que o POP já tem), a atendente escalada (D-04). `[HIPÓTESE H-31]`: a escala do plantão é definida pela gerente na grade semanal, junto com a agenda.
- **Prazo:** resposta humana em até `{prazo_resposta_humana}` (2 horas, questionário 4.6). Passado o prazo, alerta para a gerente; se a própria gerente é o plantão, alerta para o dono `[HIPÓTESE H-32]`.
- **Fora do horário:** a IA continua atendendo; o que precisa de humano fica na fila e o cliente é avisado de quando terá resposta. O prazo de 2 horas conta a partir da abertura.
- **Enquanto um humano está na conversa**, a IA fica em silêncio nela, e os envios automáticos de marketing e CS esperam (regra 3 do subfluxo Enviar WhatsApp).
- **Encerrar:** o humano encerra ou devolve à IA. `[HIPÓTESE H-33]`: conversa sem mensagem por 24 horas é encerrada sozinha.

## Regras

- Um número de WhatsApp (o atual, migrado para a API) e o Instagram na mesma caixa de entrada.
- Dentro da janela de 24 horas, texto livre; fora dela, só modelo aprovado.
- Barbeiros não acessam a caixa de entrada (4.11). O brief mostra no máximo um resumo da última conversa (fase 4).
- Toda mensagem, de quem quer que seja, vira evento na linha do tempo; resumos e motivos de passagem também.
- Dados sensíveis ou muito pessoais não são registrados (8.12): a IA não os inclui no resumo, na ficha, no brief nem na linha do tempo. O texto original fica só na conversa, pelo prazo de retenção (H-69, etapa 9).
- O primeiro contato da IA com o cliente novo pede o consentimento, com o texto aprovado (D-42).
- Quem chega por anúncio de clique para WhatsApp entra com campanha e criativo (processo 06).

## Exceções

| Situação | O que fazer |
|---|---|
| Claude API fora do ar ou lenta | Resposta padrão de recebimento e passagem imediata ao plantão |
| Cliente manda áudio | Transcrição para a IA, se suportada; senão, passagem ao plantão `[HIPÓTESE H-34]` |
| Cliente manda foto (ex.: corte de referência) | Guardada na conversa; a IA confirma o recebimento e anota no agendamento |
| Mensagem de número desconhecido que não é cliente (fornecedor, candidato) | Plantão marca o contato como "não cliente", fora dos funis |
| Cliente escreve para o número antigo de um barbeiro | Fora do sistema; os números pessoais deixam de atender clientes (4.2) |

## O que o sistema registra

| Evento | Dados |
|---|---|
| Mensagem recebida e enviada | canal, autor (cliente, IA, pessoa), texto ou mídia, status (enviada, entregue, lida) |
| Ação da IA | o que fez (agendou, enviou link), com o resultado |
| Passagem | motivo, resumo, para quem, quando |
| Assumida e encerrada | quem, quando, tempo de primeira resposta |
| Consentimento e SAIR | data, canal, texto |
