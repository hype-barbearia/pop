# ADR-003 · O banco envia os eventos ao n8n em lotes

**Status:** Aceito em 07/12/2026 (D-10), revisado na mesma data (D-15)

## Contexto
Os fluxos do n8n nascem de eventos do banco (agendamento criado, pagamento aprovado). É preciso decidir como o n8n fica sabendo. A primeira versão deste ADR fazia o n8n consultar o banco a cada minuto: são cerca de 43 mil execuções por mês mesmo sem nenhum evento, e um n8n na nuvem cobraria por execução. Com o n8n em servidor próprio (D-24), o custo não pesa, mas o envio em lotes continua mais simples e econômico.

## Opções
1. **Webhook do banco por evento:** cada evento dispara uma chamada ao n8n na hora. Se o n8n estiver fora, o evento se perde.
2. **n8n consulta o banco a cada minuto:** nada se perde, mas gasta execuções sem evento nenhum.
3. **Banco envia lotes:** uma tarefa agendada no banco (`pg_cron`) roda a cada minuto, junta os eventos ainda não entregues e, **só se houver algum**, envia o lote ao webhook do n8n (`pg_net`). Resposta 200 marca o lote como entregue; falha deixa os eventos para o minuto seguinte.

## Decisão
Opção 3, usando a própria tabela `eventos` (ADR-009) com a marca do último evento entregue.

## Consequências
- Se o n8n cair, nada se perde: os eventos ficam na tabela e saem quando ele voltar.
- O n8n só executa quando há o que fazer; o número de execuções acompanha o movimento da barbearia.
- Atraso de até 1 minuto, aceitável para todos os fluxos. A IA não depende disso: ela roda no Supabase.
- O n8n precisa tratar o lote de forma idempotente: um lote reenviado depois de uma resposta perdida não pode gerar mensagem dupla (a chave de envio do ADR-004 garante isso).
- O painel mostra eventos não entregues há mais de 5 minutos.
- As varreduras agendadas (8h, 6h, a cada hora) continuam no n8n, cada uma uma execução.
