# Perguntas em aberto

Cada pergunta tem um código (P-xx), quem responde e, quando há, a minha recomendação. Respondida, ela sai daqui e vira uma linha em [decisoes.md](decisoes.md). Já respondidas: P-01 a P-06, P-09, P-17, P-19, P-21, P-22, P-25, P-26, P-28, P-29, P-31, P-34, P-35, P-38 a P-42, P-44 a P-50, P-53 a P-57, P-59 a P-61, P-63, P-65 (D-01 a D-65); P-52 pelo [levantamento do Cashbarber](referencias/levantamentos/cashbarber-levantamento-2026-12.md). P-10 e P-51 respondidas em parte. Hipótese H-57 descartada (D-13); H-19, H-54, H-67, H-73, H-78 e H-115 confirmadas (D-26, D-28, D-20, D-32, D-45, D-64).

## O que precisa de resposta antes de desenvolver

| Quando | Perguntas | Quem |
|---|---|---|
| Antes da fase 0 | P-20 (passar as assinaturas do CashPag para uma conta Celcoin da Hype), P-27 (Luis confirma no sandbox), exportação dos CSVs do Cashbarber (Luis, com autorização do dono) | Luis |
| Durante a fase 0 | P-58 (incentivo do barbeiro que indica o SPA), P-51 (durações, o dono preenche no cadastro) | Dono |
| Antes da fase 1 | P-62 (o que sobrou do [ADR-010](adr/010-limites-trabalhistas-dos-parceiros.md)), P-64 (datas de pagamento), P-43 (revisão do advogado, recomendada antes de metas e ranking irem ao ar) | Dono |

As 108 hipóteses em aberto (H-01 a H-119, menos as descartadas) valem até alguém dizer o contrário. Vale uma leitura rápida da lista pelo dono antes da fase 1.

## Lote 2 — bloqueia a fase 1 (operação)

| # | Pergunta | Quem | Recomendação |
|---|---|---|---|
| P-20 | O painel do Cashbarber mostra que as assinaturas estão no **CashPag**, que roda sobre o Galax Pay da Celcoin, dentro da operação do Cashbarber; a Hype só pede saque ([levantamento do Cashbarber](referencias/levantamentos/cashbarber-levantamento-2026-12.md)). A Celcoin consegue passar essas assinaturas, com os cartões guardados, para uma conta Celcoin da própria Hype? | Luis (com a Celcoin e o Cashbarber) | Perguntar à Celcoin pelo CNPJ da Hype se a subconta e os cartões podem ir para uma conta direta da Hype. Se não, planejar a reassinatura dos 139 assinantes (processo 05) |
| P-27 | Confirmar no sandbox o que a documentação pública da Celcoin não diz: ela tenta cobrar de novo sozinha depois de uma recusa? O cliente troca o cartão de uma assinatura ativa por link? A API devolve a validade do cartão? | Luis | Ver [celcoin-api](referencias/levantamentos/celcoin-api.md). Até lá, a régua pede as novas tentativas pela API |
| P-62 | O que sobrou do [ADR-010](adr/010-limites-trabalhistas-dos-parceiros.md) depois das D-61 a D-63: registrar no app o "ok" do barbeiro à grade da semana e a cada mudança de percentual ou ficha (prova de que está acordado), guardar demonstrativo, NFS-e e DAS por 5 anos e lembrar o vencimento do contrato. Aprovar? | Dono | Aprovar. Custa pouco e é a prova de que tudo foi acordado (D-63) |
| P-64 | Datas de pagamento: o contrato de parceria diz avulsos nos dias 16 e 01 e pote no dia 01; a D-38 diz até o dia 15 e no fim do mês; o Cashbarber está configurado para o dia 5. Qual vale? | Dono | O que está no contrato. Se quiser outra data, fazer aditivo |
| P-58 | O barbeiro que indica o SPA na cadeira ganha alguma coisa (dinheiro, ponto em meta ou ranking)? | Dono | Contar a indicação para meta e ranking (H-92), sem dinheiro, como o desenho previa (D-61). A orientação trabalhista de 08/12/2026 considera meta de venda de serviços da casa ainda mais arriscada que as outras; vale perguntar ao advogado (P-43) |
| P-51 | Duração média dos serviços que ainda não têm (tratamentos, coloração, estética facial, penteado, barboterapia) | Dono | O Cashbarber já tem duração para todos os serviços ([levantamento](referencias/levantamentos/cashbarber-levantamento-2026-12.md), seção 3). Usar esses valores como ponto de partida e o dono ajusta no cadastro (H-97) |

## Lote 3 — regras das fases seguintes

| # | Pergunta | Quem | Recomendação |
|---|---|---|---|
| P-07 | O estado do cliente (saudável, atenção, risco, inativo) vem dos dias sem visita ou do healthscore? | Dono + Luis | Dias sem visita definem risco e inativo; healthscore só ordena a fila da gerente |
| P-08 | Retomada de lead e oferta pós-visita exigem opt-in de marketing? | Luis | Retomada até 3 dias de um lead que escreveu é comercial; oferta para a base e campanhas exigem opt-in |
| P-30 | O barbeiro pode contestar o fechamento da quinzena no app? Quem responde e em quanto tempo? | Dono | — |
| P-33 | Gorjeta passa pelo sistema? | Dono | — |
| P-12 | O brief mostra o healthscore (número ou faixa) ao barbeiro? | Dono | — |
| P-13 | O barbeiro registra preferências do cliente no app, ou só a atendente? | Dono | — |
| P-14 | Fora do horário, a IA pode agendar sozinha ou só qualifica e deixa para a manhã? | Dono | — |
| P-15 | Por quanto tempo guardar dados de ex-funcionários e conversas? | Dono | — |
| P-16 | Como a nota fiscal da Hype será emitida? Entra no escopo do SuperApp? | Dono + contador | — |
| P-23 | O sócio (Robson) recebe os mesmos alertas e resumos do dono, ou só consulta? | Dono | — |
| P-36 | Quem monta a escala do plantão da caixa de entrada, e a IA pode atender sozinha quando ninguém está de plantão? | Dono | A gerente monta junto com a grade semanal; a IA atende sempre e a fila espera o próximo plantão |
| P-37 | Qual é a lista de benefícios da indicação e das parcerias ativas hoje? | Dono | — |
| P-43 | Revisar com advogado trabalhista o que o sistema mostra e controla dos barbeiros parceiros (risco L01). **Orientação recebida em 08/12/2026** ([resumo](referencias/levantamentos/parecer-trabalhista-2026-12.md)); falta levar a um advogado trabalhista de Recife, como a própria orientação pede, com a convenção coletiva de PE | Dono | Levar o resumo e o [ADR-010](adr/010-limites-trabalhistas-dos-parceiros.md) ao advogado antes da fase 1. Ponto principal: se o adicional por produção no contrato é regra comercial ou bônus de empregado |

## Hipóteses usadas

| # | Hipótese | Onde |
|---|---|---|
| H-01 | O cliente pode ser lead, avulso e assinante em momentos diferentes, e é sempre o mesmo registro (mesmo telefone) | Glossário |
| H-02 | A atendente vê o financeiro do cliente (status de pagamento, histórico de cobrança) para operar o caixa e a régua | Glossário |
| H-03 | Head Spa é um serviço do catálogo como os outros, com regras próprias de inclusão nos planos | Glossário |
| H-04 | Atendentes não são parceiras MEI; a comissão delas, se houver, é folha e fica fora da nota do Salão-Parceiro | Glossário |
| H-05 | A agência de tráfego não acessa o SuperApp; recebe relatórios do dono | Glossário |
| H-06 | A grade da semana seguinte é publicada até a segunda-feira da semana atual, para cobrir os 7 dias de antecedência; o sistema lembra a gerente no sábado | Processo 01 |
| H-07 | O cliente pode ter mais de um agendamento futuro, em dias diferentes | Processo 01 |
| H-08 | Fora do prazo de 1 hora, só a recepção remarca ou cancela, registrando o motivo | Processo 01 |
| H-09 | Assinante que falta não perde a visita do limite do plano | Processo 01 |
| H-10 | Todo atendimento passa pelo caixa, mesmo o de assinante sem nada a pagar | Processo 02 |
| H-11 | Só a gerente dá desconto fora do catálogo, com motivo | Processo 02 |
| H-12 | Não existe fiado; pagamento pendente vira pendência decidida pela gerente | Processo 02 |
| H-13 | Com o sistema fora do ar, a recepção anota em papel e lança depois com data e hora reais | Processo 02 |
| H-14 | A 1ª mensalidade pode ser paga por cartão ou Pix; a renovação por Pix depende da Celcoin | Processo 03 |
| H-15 | Adesão nos dias 29 a 31 cobra no último dia dos meses mais curtos | Processo 03 |
| H-16 | Tentativas a cada 3 dias; suspensão no 7º dia depois da 1ª falha | Processo 03 |
| H-17 | Em falha de pagamento, o cliente segue atendido como assinante até a suspensão | Processo 03 |
| H-18 | Na reativação, a data de cobrança passa a ser a da regularização | Processo 03 |
| H-20 | Ao fim da pausa, a cobrança volta na data de retorno | Processo 03 |
| H-21 | A mensalidade pode ser paga no balcão, se a API da Celcoin permitir marcar o mês como pago | Processo 03 |
| H-22 | O fechamento do caixa vira item do checklist de fechamento do POP | Processo 04 |
| H-23 | Há fundo de troco fixo e configurável, fora do faturamento | Processo 04 |
| H-24 | Despesas são lançadas pela gerente e pelo dono, não pela atendente | Processo 04 |
| H-25 | Quinzena publicada não muda; correção entra na quinzena seguinte | Processo 04 |
| H-26 | A virada acontece num dia 1 ou 16, de movimento menor | Processo 05 |
| H-27 | A origem é a do primeiro contato e nunca é sobrescrita | Processo 06 |
| H-28 | Funil de assinantes quando o cliente pergunta por plano ou vem de campanha de assinatura; avulsos nos demais casos | Processo 06 |
| H-29 | Uma oportunidade aberta por cliente de cada vez | Processo 06 |
| H-30 | Lista do que a IA faz sozinha e do que passa para humano | Processo 07 |
| H-31 | A escala do plantão é montada pela gerente junto com a grade semanal | Processo 07 |
| H-32 | Resposta humana atrasada alerta a gerente; se ela é o plantão, alerta o dono | Processo 07 |
| H-33 | Conversa sem mensagem por 24 horas é encerrada sozinha | Processo 07 |
| H-34 | Áudio é transcrito para a IA; se não for possível, vai para o plantão | Processo 07 |
| H-35 | Caso fechado pela gerente reabre se o cliente não agendar no prazo de acompanhamento | Processo 08 |
| H-36 | Prazo de 48 horas úteis para a gerente contatar o cliente em risco | Processo 08 |
| H-37 | Nota 7 ou 8 recebe só agradecimento | Processo 08 |
| H-38 | No máximo um pedido de nota por cliente a cada 7 dias | Processo 08 |
| H-39 | Benefício de indicação só depois da 1ª cobrança aprovada do indicado | Processo 09 |
| H-40 | Benefícios de indicação têm validade | Processo 09 |
| H-41 | Cupom de parceria e indicação não se somam; vale o primeiro registrado | Processo 09 |
| H-42 | Nota de 0 a 6 com causa operacional vira ocorrência do POP | Processo 10 |
| H-43 | O contrato de parceria do barbeiro fica anexado no cadastro | Processo 11 |
| H-44 | Cliente cujo barbeiro preferido saiu recebe sugestão de outro barbeiro, feita pela gerente | Processo 11 |
| H-45 | Os parâmetros do SuperApp ficam numa tabela nova de chave e valor (`parametros`), e não em colunas da `regras` do POP | Domínio e dados |
| H-46 | Na exclusão por LGPD, o cliente é anonimizado e os registros financeiros ficam como "cliente removido" | Domínio e dados |
| H-47 | Falta pode ser desfeita no mesmo dia se o cliente chega atrasado e é atendido | Máquinas de estado |
| H-48 | Link de assinatura não concluído expira depois de um prazo configurável | Máquinas de estado |
| H-49 | Assinatura cancelada não volta: quem retorna faz uma assinatura nova | Máquinas de estado |
| H-50 | Para o barbeiro, assinatura em falha ou pausada aparece como "assinante ativo"; suspensa e cancelada como "avulso" | Máquinas de estado |
| H-51 | Cliente que escreve depois de a conversa ser encerrada reabre a mesma conversa | Máquinas de estado |
| H-52 | Conversa com humano não fecha sozinha; fica na lista de conversas paradas | Máquinas de estado |
| H-53 | Cliente entra no App Hype com login próprio, por telefone, separado do login da equipe | Permissões |
| H-55 | A gerente edita só as listas operacionais (motivos, categorias); parâmetros, textos e fluxos são do dono | Permissões |
| H-56 | O barbeiro vê o ranking de todos (posição e indicador), mas não a comissão dos colegas | Permissões |
| H-58 | O barbeiro vê as próprias notas de NPS sem o nome do cliente | Permissões |
| H-59 | O brief só abre para agendamentos do próprio barbeiro, no dia, a partir de 10 minutos antes | Permissões |
| H-60 | Só o dono exporta listas com dados pessoais de clientes | Permissões |
| H-61 | As 9 regras de envio moram numa função do Supabase, chamada tanto pela IA quanto pelo subfluxo do n8n | Integrações |
| H-62 | O painel mostra a qualidade do número do WhatsApp informada pela Meta | Integrações |
| H-63 | Automações de marketing só saem pelo WhatsApp, não pelo Instagram | Integrações |
| H-64 | Conversões são enviadas a Meta e Google para todos os clientes vindos de anúncio, informadas no aviso de privacidade | Integrações |
| H-65 | O banco marca o que deveria ter saído, para detectar falha do n8n | Integrações |
| H-66 | O projeto Supabase de teste passa para um plano que não pausa | Arquitetura |
| H-68 | Cliente sem interação por 5 anos é anonimizado | Riscos e LGPD |
| H-69 | Texto das conversas é guardado por 2 anos e mídias por 90 dias | Riscos e LGPD |
| H-71 | "Possibilidades" é uma simulação de quanto o barbeiro recebe se fizer mais atendimentos, vendas ou Head Spa até o fim da quinzena | Processo 04 |
| H-72 | Horário não confirmado só é liberado depois de tentativa de contato registrada, ou sem resposta até um prazo antes do horário | Processo 01 |
| H-74 | A contagem do estoque é lançada pela atendente ou pela gerente, a gerente aprova, e o sistema lembra da contagem uma vez por mês (`{inventario_lembrete_dias}`) | Backlog |
| H-75 | A cópia mensal vai para o Google Drive da conta da Hype, num arquivo protegido por senha, e cada cópia é guardada por 12 meses (`{copia_mensal_guarda_meses}`) | Arquitetura |
| H-76 | Se o barbeiro esquecer de registrar no app, a atendente lança pelo que ele contou no balcão, e a comanda fica marcada "sem registro do barbeiro" | Processo 02 |
| H-77 | O norte das metas é um modelo por indicador que o sistema copia todo mês para cada barbeiro; o dono ajusta até o dia `{metas_prazo_ajuste_dia}` (5) | Processo 04 |
| H-79 | Cancelamento com menos de 1 hora conta como falta no healthscore | Processo 01 |
| H-80 | A conferência da maquininha Rede é feita importando o extrato do portal da Rede; integração pela API da Rede fica para depois | Processo 04 |
| H-81 | Dados de saúde ficam num campo próprio, com consentimento específico do cliente; o barbeiro vê o conteúdo só no atendimento dele, do dia; nunca aparecem em lista nem exportação comum; a IA não registra nem lê | Riscos e LGPD |
| H-82 | Cliente menor de idade é cadastrado com nome e telefone do responsável, que dá o consentimento; menor não recebe mensagem de marketing | Riscos e LGPD |
| H-83 | O pacote do contador sai como planilha mais os arquivos das notas, numa pasta por mês | Integrações |
| H-84 | Serviço com preço "a partir de" tem preço mínimo no catálogo; a recepção digita o valor final na comanda, nunca abaixo do mínimo | Processo 02 |
| H-85 | Como no Cashbarber, a receita do pote aceita "ajuste de receita" com motivo (venda de assinatura feita fora do sistema) e o pote é recalculado | Processo 04 |
| H-86 | A duração própria de cada barbeiro por serviço é opcional e cadastrada pela gerente; sem ela vale a média do catálogo | Processo 01 |
| H-87 | O ponto ótimo do plano compara o valor de tabela dos serviços que o assinante usou no mês com a mensalidade paga. Acima de `{uso_plano_limite_pct}` o assinante dá prejuízo; abaixo, vantagem. Entra no healthscore e no painel | Processo 08 |
| H-88 | O alerta de espera aparece quando há menos de `{folga_alerta_min}` (15) minutos entre o fim previsto de um atendimento e o início do seguinte do mesmo barbeiro, contando a duração dele (D-47) | Processo 01 |
| H-89 | Também no balcão, a assinatura é feita pelo link da Celcoin, aberto no celular do cliente ou num tablet: o cartão nunca passa pelo SuperApp | Processo 03 |
| H-90 | O SPA tem um funil próprio, ao lado de assinantes e avulsos, para medir o custo por venda dos anúncios do SPA | Processo 12 |
| H-91 | A agenda do SPA é por sala ou maca e por profissional, e aparece como coluna própria na agenda do dia | Processo 12 |
| H-92 | O barbeiro que oferece o SPA na cadeira fica registrado como quem indicou, e isso conta para metas e ranking; quem vende é a recepção | Processo 12 |
| H-93 | Quem fez SPA recebe convite para voltar `{spa_retorno_dias}` (30) dias depois, se não tiver outro agendado e tiver consentimento | Processo 12 |
| H-94 | Na primeira massagem, a recepção pergunta sobre dor, lesão, cirurgia recente e problema de pele, e registra nos cuidados de saúde com consentimento | Processo 12 |
| H-95 | O sistema sugere o SPA na comanda e na ficha ("nunca fez", "hora de voltar", "veio pelo anúncio e não fez"); depois de um "não quis", a sugestão some por `{spa_sugestao_pausa_dias}` (30) dias | Processo 12 |
| H-96 | Os 35% valem para todo serviço avulso feito pelo barbeiro (corte, barba, tratamentos), não só para o corte | Processo 04 |
| H-97 | Serviço sem duração cadastrada não aparece na agenda até o dono preencher | Processo 01 |
| H-98 | A agenda do SPA só oferece horário de uma atendente se, naquele horário, ficar pelo menos `{balcao_minimo_pessoas}` (1) pessoa no balcão | Processo 12 |
| H-99 | Durante o mês, o barbeiro vê o pote em fichas e os avulsos em reais; o valor do pote em reais só aparece no fechamento, como no Cashbarber | Processo 04 |
| H-100 | A base do pote no SuperApp é a mesma configurada hoje no Cashbarber: "bruto − estornos" (sai cashback, chargeback, estorno e tarifa de chargeback; taxas e antecipação não saem) | Processo 04 |
| H-101 | A comissão diferenciada continua como hoje: +5 pontos no pote e +10 pontos nos avulsos (45%) | Processo 04 |
| H-102 | Corte Kids e o combo de depilação nariz e orelha, que existem no Cashbarber e não estão na arte de preços, continuam no catálogo | Catálogo |
| H-106 | A lista inicial de motivos de cancelamento é a do Cashbarber (reajuste, cobrança recusada, financeiro, frequência, mudança de cidade ou bairro, horário, atendimento, upgrade ou downgrade, cashback, não quis informar), para manter a série histórica | Processo 03 |
| H-107 | Na importação, e-mail e telefone iguais aos da barbearia e nascimento em 01/01/0001 são tratados como vazios; cliente sem telefone próprio vai para revisão | Processo 05 |
| H-108 | O estoque inicial do SuperApp vem de uma contagem física no dia da virada, não do Cashbarber (que tem saldos negativos) | Processo 05 |
| H-109 | As avaliações do Cashbarber (todas nota 5, sem comentário) não são importadas; o NPS começa do zero no SuperApp | Processo 08 |
| H-110 | Cada serviço tem um prazo de recompra em dias (como no Cashbarber) e a lista de "recompra vencida" usa esse prazo | Processo 08 |
| H-111 | A ficha do cliente tem um aviso "lembrar ao agendar", que aparece para a recepção ao marcar | Processo 01 |
| H-112 | Cortesia é um desconto de 100% com motivo, liberado pela gerente, e não uma forma de pagamento; convênio e vale-presente não entram no SuperApp | Processo 02 |
| H-113 | No reajuste feito pela gerente (D-58), ela fala antes com o assinante e o novo valor vale a partir da cobrança seguinte, como na troca de plano (D-26) | Processo 03 |
| H-114 | O bloqueio de 2 dias (D-59) impede o cliente de agendar sozinho (IA e App Hype); a recepção vê o aviso na ficha e pode liberar, com motivo | Processo 01 |
| H-116 | No fechamento, o valor do sócio sai como pró-labore para o contador, sem pedido de NFS-e; o INSS do pró-labore é cuidado pelo contador, fora do sistema | Processo 04 |
| H-117 | Quem indica ganha um benefício quando o indicado converte (primeira visita paga ou assinatura): "um acabamento cortesia", válido por 90 dias. Texto e validade são parâmetros (`beneficio_indicacao`, `beneficio_validade_dias`) | Processo 06 · migração 031 |
| H-118 | Healthscore de 0 a 100: frequência (40), pagamento em dia (25), última nota (20) e tempo de casa (15), calculado todo dia 1º | Processo 08 · migração 031 |
| H-119 | A massagista não é um papel novo: é uma pessoa da equipe marcada com "faz massagem" (e "atende spa" para head spa). Hoje não há massagista cadastrada em `pessoas`; até haver, serviços só da massagista não abrem horário | Processo 12 · migração 026 |
