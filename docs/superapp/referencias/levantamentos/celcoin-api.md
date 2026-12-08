# Celcoin: o que a documentação pública mostra (P-27)

Leitura de 08/12/2026 da documentação pública indicada por Luis (celcoin.com.br/developers). O produto de cobrança é o **cel_payments** (antigo cel_cash, antes Galax Pay), documentado em docs-celpayments.celcoin.com.br. Nada foi testado ainda: a confirmação vem no sandbox (história 0.1.1).

## Resposta à P-27

| Pergunta | O que a documentação diz | Efeito no desenho |
|---|---|---|
| Assinatura recorrente | Sim. Com plano cadastrado, sem plano ou "manual" (o sistema controla as datas). Indeterminada ou com número de parcelas | Usar assinatura **com plano**, indeterminada: os seis planos do catálogo viram planos na Celcoin |
| Link de pagamento | Sim. Criar a assinatura **sem o cartão** devolve um link para o cliente pagar | Processo 03, assinatura por link. **Não há aviso separado de "cartão vinculado"**: o aviso chega na 1ª tentativa de cobrança pelo link (`transaction.updateStatus`). A conversão da D-11 acontece nesse aviso |
| Meios | Cartão de crédito, boleto e Pix, inclusive em assinatura | Cartão como padrão; Pix e boleto ficam disponíveis |
| Nova tentativa de cobrança | Existe um método para **retentar a cobrança no cartão**, chamado pelo sistema. Se a Celcoin também tenta sozinha, e com que intervalo, a documentação pública não diz | A régua de falhas fica com o SuperApp: ele pede as novas tentativas nos dias configurados (H-16). Confirmar no sandbox se há tentativa automática, para não cobrar em dobro |
| Cartão reserva | Campo `useBackupCard`, em nova tentativa (só em subadquirente) | Fora do escopo por enquanto |
| Marcar mensalidade como paga | Sim. Fluxo "colocar um pagamento como pago" (status `payExternal`) | Viabiliza a H-21 (pagar a mensalidade no balcão) |
| Trocar valor ou forma de pagamento | Sim. Métodos para editar a assinatura e o pagamento dela | Troca de plano na próxima cobrança (D-26) |
| Cancelar | Sim. Cancelar a assinatura e cancelar uma transação | Cancelamento no fim do mês pago (D-25): o sistema agenda o cancelamento para a data da próxima cobrança |
| Avisos (webhooks) | `transaction.updateStatus` (mudança de status do pagamento), `subscription.addTransaction` (nova cobrança da assinatura), `chargeback.update` e avisos de conta | Edge Function de webhook (ADR-002). **Uma só URL por conta** |
| Status do cartão | `notSend`, `authorized`, `captured`, `denied` (com motivo ABECS), `reversed`, `chargeback`, além de `cancel`, `payExternal`, `free` | A régua usa `denied` como falha e `captured` como pago |
| Segurança dos avisos | Campo `confirmHash` em todo aviso. Lista de IPs de origem. Exige resposta 2xx em até 5 segundos; senão, mais 5 envios em cerca de 48 horas | A Edge Function confere o hash e o IP, grava em `webhooks_recebidos` e responde na hora, deixando o processamento para depois |
| Dados exigidos do cliente | Nome, **CPF**, **e-mail** (obrigatórios); telefone opcional; endereço obrigatório só para boleto | A recepção precisa pedir CPF e e-mail na assinatura (processo 03, passo 2) |
| Ambiente de testes | Sandbox (app.sandbox.cel.cash) com cartões de teste para aprovar e negar | Testes da fase 1 no sandbox |
| Autenticação | OAuth 2.0 com Galax Id e Galax Hash; **o IP de quem chama a API precisa estar numa lista de IPs liberados** na conta | **Ponto de atenção:** as Edge Functions do Supabase não têm IP fixo. As chamadas à Celcoin saem pelo servidor próprio do n8n, que tem IP fixo (D-39) |
| Extrato e taxas | Métodos de extrato, saldo e taxas | Base da conciliação diária (processo 04) |

## O que ainda falta saber

- Se existe um componente seguro para digitar o cartão no balcão sem ele passar pelo SuperApp. Enquanto não houver, a assinatura no balcão usa o mesmo link, aberto no celular do cliente (H-89).

- **P-20:** o painel do Cashbarber mostra que as assinaturas estão no CashPag, sobre o Galax Pay da Celcoin, dentro da operação do Cashbarber ([levantamento](cashbarber-levantamento-2026-12.md)). Falta saber se a Celcoin passa essa subconta e os cartões para uma conta direta da Hype. O painel também mostra o checkout em JavaScript do Galax Pay, que guarda o cartão sem ele passar pelo sistema da barbearia: é o componente que a H-89 procurava.
- Se a Celcoin tenta cobrar de novo sozinha depois de uma recusa, e com que intervalo.
- Se o cliente consegue **trocar o cartão** de uma assinatura ativa por um link, sem a recepção digitar o cartão. Isso é necessário para o link de atualização da régua (F2).
- Se a API devolve a **validade do cartão** de cada assinatura (o campo `expiresAt` aparece no cartão), para avisar antes de o cartão vencer.
