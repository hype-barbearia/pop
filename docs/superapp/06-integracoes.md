# Integrações (etapa 7)

7/12/2026. Para cada serviço externo: o que entra e o que sai, formato, proteção contra repetição, novas tentativas, falhas e o que fica no Supabase ou no n8n. Detalhes de API marcados com **(conferir)** dependem da documentação atual do serviço e são verificados antes de desenvolver.

## 1. Regra geral: o que fica onde

| Fica no Supabase (Edge Functions e banco) | Fica no n8n |
|---|---|
| Tudo que precisa de resposta imediata ou mexe em dinheiro: webhooks do WhatsApp, do Instagram e da Celcoin | Rotinas agendadas e varreduras (15 min, hora em hora, diárias) |
| Conversa ao vivo com a IA | Fluxos de automação M, C, F e S: decidir **quem** recebe **o quê** e **quando** |
| As regras de envio de WhatsApp (as 9 regras do subfluxo) | Busca diária de gasto na Meta e no Google |
| Toda mudança de estado (funções do banco) | Envio de conversões para Meta e Google |
| Segredos (chaves das APIs) | Relatórios e resumos agendados |

Uma mudança em relação ao documento de fluxos: as 9 regras do subfluxo **Enviar WhatsApp** passam a morar numa função do Supabase (`enviar_whatsapp`), e o subfluxo do n8n só a chama. Motivo: a IA também envia mensagens, de dentro do Supabase. Com as regras num lugar só, consentimento, horário de silêncio e limite semanal valem igual para a IA e para as automações. Vira ADR na etapa 8 `[HIPÓTESE H-61]`.

```mermaid
flowchart LR
    subgraph Externos
        WA[WhatsApp Cloud API]
        IG[Instagram]
        CC[Celcoin]
        MA[Meta Ads]
        GA[Google Ads]
        CL[Claude API]
    end
    subgraph Supabase
        WH[Edge Functions<br/>de webhook]
        IA[Atendimento IA]
        ENV[enviar_whatsapp<br/>9 regras]
        DB[(Banco<br/>eventos, estados)]
    end
    subgraph n8n
        RT[Roteador e fluxos]
        VR[Varreduras]
        MK[Mídia e conversões]
    end
    WA -- webhook --> WH
    IG -- webhook --> WH
    CC -- webhook --> WH
    WH --> DB
    WH --> IA
    IA <--> CL
    IA --> ENV
    DB -- lotes de eventos --> RT
    VR --> DB
    RT --> ENV
    ENV --> WA
    ENV --> IG
    MK <--> MA
    MK <--> GA
    MK --> DB
```

## 2. Padrões que valem para todas

| Tema | Padrão |
|---|---|
| **Recebimento** | Todo webhook é gravado em `webhooks_recebidos` com o id externo **antes** de ser processado, e a resposta 200 sai logo. O processamento vem em seguida |
| **Autenticidade** | Webhook sem assinatura válida é recusado e registrado |
| **Repetição** | Id externo repetido não é processado de novo. Envios têm chave única (fluxo + cliente + referência) |
| **Novas tentativas** | Até 3, com espera crescente (1 min, 5 min, 30 min); depois, fila de erros e alerta à gerente no painel (regra 9 do subfluxo) |
| **Ordem** | Eventos podem chegar fora de ordem (ex.: "lida" antes de "entregue"). O estado só avança, nunca volta por um evento atrasado |
| **Segredos** | Chaves nos segredos das Edge Functions e em `privado.config` (já usado pelo POP), nunca no código nem no app |
| **Contas** | Todas em nome da Hype (blueprint) |
| **Ambientes** | Cada integração tem credencial de teste ligada ao banco "Hype POP Teste", quando o serviço oferece |
| **Monitoramento** | Painel técnico com a última chegada de cada integração; sem webhook da Celcoin ou do WhatsApp por tempo anormal, alerta |

## 3. WhatsApp Cloud API (Meta)

Fase 2. Número atual migrado para a API, sem provedor intermediário (decisão de base).

| Direção | O quê | Como |
|---|---|---|
| Entrada | Mensagem do cliente (texto, áudio, foto, documento, botão, localização) | Webhook → Edge Function `wa_webhook` |
| Entrada | Status do envio: enviada, entregue, lida, falhou | Mesmo webhook |
| Entrada | Origem de anúncio de clique para WhatsApp (dados de referência do anúncio na primeira mensagem) **(conferir campos)** | Mesmo webhook; vira a origem do cliente |
| Saída | Texto livre dentro da janela de 24 horas | API de mensagens, via `enviar_whatsapp` |
| Saída | Modelo aprovado fora da janela | API de mensagens, com nome do modelo e variáveis |
| Saída | Mídia (comprovante, imagem de campanha) | Upload de mídia e envio |
| Configuração | Modelos de mensagem e aprovação | Gerenciador da Meta; Luis submete (pendência do documento de fluxos) |

| Tema | Como |
|---|---|
| Autenticidade | Verificação do webhook na configuração e assinatura de cada chamada com o segredo do app **(conferir)** |
| Repetição | Id da mensagem do WhatsApp único em `mensagens.id_externo` |
| Falhas no envio | Erro temporário: nova tentativa. Erro definitivo (número inválido, cliente bloqueou, modelo pausado pela Meta): sem nova tentativa; envio marcado e, se for modelo, alerta para Luis |
| Custos | Cobrança por conversa ou mensagem conforme a categoria do modelo (utilidade, marketing) **(conferir modelo de preço vigente)**; o custo estimado vai para `envios.custo_estimado` |
| Riscos | Modelo reclassificado de utilidade para marketing; qualidade do número cair por bloqueios. O painel mostra a qualidade do número `[HIPÓTESE H-62]` |
| Migração do número | Antes: backup do histórico pelo dono (4.3), aviso aos clientes. O número deixa de funcionar no app do WhatsApp Business |

## 4. Instagram (mensagens)

Fase 2. DMs na mesma caixa de entrada.

| Direção | O quê | Como |
|---|---|---|
| Entrada | Mensagem e resposta a story | Webhook do app da Meta → `ig_webhook` |
| Saída | Resposta dentro da janela permitida **(conferir regra de janela do Instagram)** | API de mensagens do Instagram, via `enviar_whatsapp` (que passa a ser "enviar mensagem") |

Regras: o cliente do Instagram é identificado pelo id do perfil até informar o telefone; quando informa, os registros são unidos. Automações de marketing só saem pelo WhatsApp `[HIPÓTESE H-63]`.

## 5. Celcoin (cobrança)

Fase 1. Gateway mantido (D-06). Documentação pública lida em 08/12/2026 ([celcoin-api](referencias/levantamentos/celcoin-api.md)). Faltam a P-20 e o que só o sandbox confirma (P-27). As chamadas à Celcoin saem pelo servidor do n8n, que tem IP fixo (D-39).

| Direção | O quê | Como |
|---|---|---|
| Saída | Criar cliente pagador, assinatura recorrente, cobrança avulsa, link de pagamento, Pix | API da Celcoin, a partir de funções do Supabase |
| Saída | Cancelar ou pausar assinatura, trocar valor do plano | API |
| Entrada | Pagamento aprovado, recusado, estornado, chargeback; assinatura cancelada | Webhook → `celcoin_webhook` |
| Entrada | Extrato do dia, para a conciliação | Consulta diária às 6h (n8n chama função do Supabase) |

| Tema | Como |
|---|---|
| Autenticidade | Conforme a Celcoin oferecer (assinatura, token, lista de IPs) **(conferir)** |
| Repetição | Id da transação único em `cobrancas.celcoin_id` e `webhooks_recebidos` |
| Webhook perdido | A conciliação diária encontra a diferença; o sistema também consulta a cobrança na Celcoin quando o vencimento passa sem notícia |
| Novas tentativas de cobrança | O SuperApp pede pela API (retentar cobrança no cartão); confirmar se a Celcoin também tenta sozinha (P-27) |
| Dados de cartão | **Nunca passam pelo SuperApp.** O cartão é digitado na página ou no componente da Celcoin; o sistema guarda só o identificador |
| Migração | P-20: se as assinaturas atuais estão na conta da Hype, o SuperApp passa a ouvir os mesmos ids; senão, reassinatura (processo 05) |

## 6. Meta Ads

Fase 3.

| Direção | O quê | Como |
|---|---|---|
| Entrada | Gasto, impressões, cliques e resultados por campanha, conjunto e anúncio, do dia anterior | API de Marketing, diária às 6h, pelo n8n (M3) |
| Saída | Lead, agendamento, compra avulsa e assinatura, com valor | API de Conversões (M1, M2) |

| Tema | Como |
|---|---|
| Identificação do cliente | Telefone e e-mail com hash, mais o identificador de clique de anúncio de WhatsApp ou do Pixel quando houver **(conferir parâmetros)** |
| Repetição | Id do evento único por conversão; `conversoes_enviadas` guarda o que foi enviado |
| Atraso | Conversão enviada em até 1 hora do fato; a Meta aceita eventos com atraso limitado **(conferir janela)** |
| Consentimento | `[HIPÓTESE H-64]`: conversões são enviadas para todos os clientes vindos de anúncio, como interesse legítimo; o aviso de privacidade informa |
| Pixel | Na landing page (fase 0), com o mesmo id de evento para evitar contagem dupla com a API |

## 7. Google Ads

Fase 3.

| Direção | O quê | Como |
|---|---|---|
| Entrada | Gasto e resultados por campanha, do dia anterior | API do Google Ads, diária, pelo n8n |
| Saída | Conversões offline (agendamento, compra avulsa, assinatura) | Upload de conversões pelo identificador de clique (`gclid`) salvo pela landing page; conversões aprimoradas com telefone e e-mail com hash **(conferir)** |

Exige token de desenvolvedor aprovado pelo Google na conta da Hype **(conferir prazo de aprovação)**; pedir na fase 0 para não travar a fase 3.

## 8. Claude API

Fase 2 (atendimento) e fase 4 (brief).

| Uso | Entrada para a IA | Saída |
|---|---|---|
| Atendimento ao vivo | Mensagem, histórico recente da conversa, ficha resumida (sem dados sensíveis), catálogo, horários livres, regras | Resposta e ações (consultar horário, agendar, enviar link, passar para humano) por chamada de ferramentas |
| Resumo na passagem | Conversa | Resumo e motivo |
| Oferta sugerida no brief | Linha do tempo resumida | Uma frase de oportunidade |

| Tema | Como |
|---|---|
| Ações | A IA nunca grava no banco direto: pede uma ação, e a função do banco confere permissão e regras (etapa 6) |
| Falha ou lentidão | Resposta padrão de recebimento e passagem ao plantão (processo 07) |
| Custo | Registrado por conversa; o modelo é escolhido por custo e qualidade na hora de desenvolver |
| Dados | Só o necessário para a resposta; telefone, CPF e pagamento não são enviados. Termos de uso de dados da API conferidos antes do lançamento e citados no aviso de privacidade **(conferir)** |
| Avaliação | Conversas de teste com casos reais anonimizados antes de ligar, e amostra semanal revisada por Luis no início |

## 9. Google (perfil da empresa)

Só o link de avaliação, guardado em parâmetros e usado no fluxo S2. Sem integração de API.

## 10. Contador

| Direção | O quê | Como |
|---|---|---|
| Saída | Lançamentos do mês, receitas por tipo, despesas por categoria, comissões e notas dos parceiros | Exportação em planilha (CSV ou XLSX), com notas de venda, faturamento e notas dos parceiros (D-36), em planilha mais os arquivos das notas (H-83) |

## 11. Cashbarber

Só a importação única da fase 0 e da virada (processo 05). Formato depende do que ele exporta (pendência de Luis). Depois, desligado.

## 12. n8n

| Tema | Como |
|---|---|
| Onde roda | Servidor próprio, em nome da Hype (D-24). Tem IP fixo, então é também a saída das chamadas à Celcoin (D-39) |
| Como recebe eventos | O banco envia lotes de eventos novos a cada minuto, só quando há eventos (ADR-003) |
| Credencial | Própria, só com as funções que o n8n precisa (etapa 6) |
| Falha do n8n | Lembretes e cobrança não podem depender só dele: o banco marca o que deveria ter saído, e o painel mostra fluxos atrasados `[HIPÓTESE H-65]` |
| Versionamento | Os fluxos exportados em JSON ficam neste repositório |

## 13. Resumo de idempotência e falhas

| Integração | Chave contra repetição | Se falhar |
|---|---|---|
| WhatsApp e Instagram (entrada) | Id da mensagem | A Meta reenvia; o sistema ignora repetidos |
| WhatsApp e Instagram (saída) | Chave do envio | 3 tentativas, fila de erros, alerta |
| Celcoin (entrada) | Id da transação | Conciliação diária e consulta no vencimento |
| Celcoin (saída) | Id da operação gerado pelo sistema **(conferir se a Celcoin aceita chave de idempotência)** | Nova tentativa só depois de consultar se a operação já existe |
| Meta e Google (conversões) | Id do evento | Nova tentativa no dia seguinte |
| Meta e Google (gasto) | Campanha + dia | A busca do dia seguinte recalcula os 3 últimos dias |
| Claude API | — | Passagem ao plantão |
