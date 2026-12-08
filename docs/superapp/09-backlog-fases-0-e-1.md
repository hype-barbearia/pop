# Backlog das fases 0 e 1 (etapa 10)

7/12/2026. Épicos e histórias na ordem de construção, com critérios de aceite. Fases conforme o roadmap revisado (D-09): **0 Fundação** e **1 Operação**, que termina com o Cashbarber desligado.

Convenções:
- **Tamanho:** P (até 2 dias), M (até 1 semana), G (mais de 1 semana). Estimativa grosseira para ordenar, não prazo.
- **Bloqueio:** pergunta que precisa de resposta antes de começar a história.
- Toda história só termina quando passa no ambiente de teste, com os testes automáticos do POP e os novos verdes, e Luis confere (processo atual do README).
- Toda escrita é por função do banco que grava o evento (ADR-008, ADR-009).

## Ordem de construção

```mermaid
flowchart LR
    subgraph F0[Fase 0 · Fundação]
        E01[E0.1 Verificações] --> E02[E0.2 Funções e acesso]
        E02 --> E03[E0.3 Base do SuperApp]
        E03 --> E04[E0.4 Núcleo de clientes]
        E04 --> E05[E0.5 Configuração]
        E05 --> E06[E0.6 Catálogo]
        E06 --> E07[E0.7 Importação de teste]
        E04 --> E08[E0.8 Landing page]
    end
    subgraph F1[Fase 1 · Operação]
        E11[E1.1 Grade semanal] --> E12[E1.2 Agenda]
        E12 --> E13[E1.3 Comanda e caixa]
        E13 --> E14[E1.4 Tarefas da gerente]
        E14 --> E15[E1.5 Assinaturas e régua]
        E13 --> E16[E1.6 Fechamento do caixa]
        E15 --> E17[E1.7 Conciliação]
        E16 --> E18[E1.8 Contas a pagar e a receber]
        E15 --> E19[E1.9 Quinzena e nota do parceiro]
        E13 --> E19
        E19 --> E110[E1.10 Monitoramento]
        E110 --> E111[E1.11 Ensaio e virada]
    end
    F0 --> F1
```

---

# Fase 0 · Fundação

**Pronto quando:** clientes importados no ambiente de teste e conferidos pelo dono, catálogo cadastrado pelo dono sem ajuda técnica, Celcoin testada no ambiente de teste e landing page no ar gravando a origem.

## E0.1 · Verificações que destravam o desenho

Trabalho de Luis, sem tela. Vem primeiro porque muda as fases seguintes.

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.1.1 | Como Luis, quero saber o que a Celcoin oferece e de quem são as assinaturas atuais, para fechar a fase 1 | M | Respostas documentadas para P-20 e P-27: dono das assinaturas e cartões; API de assinatura, cobrança, link, Pix; webhooks e autenticação; novas tentativas; chave de idempotência; ambiente de testes. Decisão registrada em `decisoes.md` |
| 0.1.2 | Como Luis, quero saber o que o Cashbarber exporta, para planejar a importação | P | Lista de arquivos e campos disponíveis (clientes, assinaturas, visitas, última visita, agendamentos futuros, saldos). Amostra recebida do dono |
| 0.1.3 | Como Luis, quero pedir o token do Google Ads e criar as contas técnicas em nome da Hype, para não travar fases futuras | P | Token pedido; contas Cloudflare e n8n (P-38) criadas em nome da Hype; projeto Supabase de teste num plano que não pausa (H-66) |

## E0.2 · Funções e acesso

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.2.1 | Como dono, quero que o sistema conheça as seis funções, para que cada pessoa veja só o que precisa | M | `papel` aceita dono, sócio, consultor, gerente, atendente, barbeiro e dev. Victor vira dono, Robson vira sócio, Luis consultor. Funções `sou_dono()`, `sou_atendimento()`, `sou_barbeiro()` criadas; `ve_tudo()` inclui sócio e consultor |
| 0.2.2 | Como equipe, quero que o POP continue funcionando igual depois da mudança de funções | M | Toda regra do POP que usava `sou_socio()` passa a usar `sou_dono()`. "Ver como" do DEV com Victor, Robson, Jessica, um barbeiro e uma atendente mostra exatamente o que mostrava antes. Testes do POP verdes. Aplicado primeiro no banco de teste |

## E0.3 · Base do SuperApp

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.3.1 | Como Luis, quero o projeto do SuperApp montado e publicando sozinho, para entregar com segurança | M | Pasta `superapp/` com build (ADR-007); tipos gerados do banco; publicação na Cloudflare Pages: branch `teste` no site de teste e `main` na produção; testes rodam antes de publicar; o POP continua publicando como hoje |
| 0.3.2 | Como membro da equipe, quero entrar no painel com o mesmo e-mail do POP | P | Login por link mágico igual ao POP; quem não está em `pessoas` ou está inativo não entra; menu mostra só os módulos da função (etapa 6) |
| 0.3.3 | Como membro da equipe, quero ir do painel ao POP e voltar sem novo login | P | Link para o POP no menu; a sessão vale nos dois `[HIPÓTESE H-70]` (mesmo projeto Supabase; conferir com os domínios) |

## E0.4 · Núcleo de clientes e linha do tempo

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.4.1 | Como Luis, quero as tabelas `clientes`, `eventos`, `consentimentos` e `webhooks_recebidos` com regras de acesso | M | Telefone normalizado (+55) e único; eventos só aceitam inserção; RLS ativo em todas; barbeiro não lê nenhuma delas; testes das funções |
| 0.4.2 | Como atendente, quero buscar um cliente pelo telefone ou nome e criar um novo se não existir | M | Busca por parte do nome ou do telefone em menos de 1 segundo com a base importada; telefone já existente impede duplicar e abre o cliente; criação grava `cliente.criado` com a origem escolhida numa lista |
| 0.4.3 | Como recepção, quero ver a ficha do cliente com a linha do tempo | M | Ficha com dados, situação, origem, preferências, consentimento e eventos em ordem, do mais novo ao mais antigo; eventos importados mostram a data original |
| 0.4.4 | Como gerente, quero unir dois cadastros do mesmo cliente | P | Escolhe o principal; eventos, agendamentos e assinaturas passam para ele; a origem mais antiga vale; motivo obrigatório; evento `cliente.unido` |
| 0.4.5 | Como dono, quero criar campos da ficha (ex.: time, máquina, acabamento) | P | Campo com nome, tipo (texto, lista, sim ou não) e "aparece no brief"; aviso para não registrar saúde ou assunto pessoal; valor editável na ficha |

## E0.5 · Configuração

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.5.1 | Como dono, quero editar os parâmetros do sistema numa tela | M | Tabela `parametros` com tipo, mínimo e máximo; valores iniciais da etapa 3 (7 dias, 1 hora, 15 e 30 e 60 dias etc.); valor fora da faixa é recusado; toda mudança vai para `alteracoes_config` |
| 0.5.2 | Como dono, quero editar as listas (motivos de perda e de cancelamento, categorias de despesa, meios de pagamento, canais de origem) | P | Incluir, renomear, reordenar e desativar; item usado nunca é apagado, só desativado; gerente edita só as listas operacionais (H-55) |
| 0.5.3 | Como dono, quero ver o histórico de alterações de configuração | P | Lista com o quê, antes, depois, quem e quando, filtrável por módulo |

## E0.6 · Catálogo

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.6.1 | Como dono, quero cadastrar serviços com duração e preço | P | Nome, duração, preço, ativo; Head Spa é um serviço (H-03); serviço desativado some da agenda mas fica no histórico |
| 0.6.2 | Como dono, quero cadastrar planos e o que cada um inclui | M | **Bloqueio: P-10.** Nome, preço, limites por serviço e ciclo; plano desativado não aceita assinatura nova, as antigas continuam |
| 0.6.3 | Como dono, quero cadastrar produtos com estoque inicial | P | Nome, preço, custo, estoque, mínimo, duração média de uso; custo invisível para barbeiro e cliente |
| 0.6.4 | Como dono, quero cadastrar descontos e ofertas | P | Desconto por percentual ou valor, a que se aplica e validade; ofertas por situação (retenção, reativação, cadeira) ligadas a um desconto |
| 0.6.5 | Como dono, quero cadastrar o catálogo atual sem ajuda técnica | P | **Bloqueio: lista do dono.** Critério da fase 0: o dono cadastra tudo sozinho no ambiente de teste e confere |

## E0.7 · Importação da base (ambiente de teste)

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.7.1 | Como Luis, quero importar os clientes do Cashbarber | M | **Bloqueio: 0.1.2.** Telefones normalizados; duplicados unidos; registros sem telefone separados para revisão; relatório com importados, unidos e rejeitados; origem "importado do Cashbarber"; nada é enviado a clientes |
| 0.7.2 | Como Luis, quero importar a data da última visita e o histórico disponível | M | Última visita em cada cliente, para a situação não nascer em risco para todos; visitas e compras viram eventos com a data original |
| 0.7.3 | Como dono, quero conferir uma amostra da importação | P | Tela com 20 clientes sorteados e os conhecidos que o dono escolher; dono marca "ok" ou aponta erro; erros corrigidos e importação refeita |

## E0.8 · Landing page

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.8.1 | Como dono, quero uma landing page da Hype com Pixel da Meta e tag do Google | M | Página publicada em domínio da Hype; Pixel e tag disparando; aviso de privacidade de clientes publicado (etapa 9) |
| 0.8.2 | Como dono, quero que quem deixa o contato na landing page entre no sistema com a origem | M | Formulário cria ou encontra o cliente pelo telefone; grava UTM, `gclid` e identificador da Meta; evento `cliente.criado`; botão de WhatsApp leva o código de origem na mensagem |

---

# Fase 1 · Operação

**Pronto quando:** o Cashbarber está desligado, todos os assinantes são cobrados pelo SuperApp e a equipe opera agenda, caixa, fechamento e quinzena só no SuperApp.

## E1.1 · Grade semanal

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.1.1 | Como gerente, quero montar a grade da semana de cada barbeiro a partir da anterior | M | Semana nasce copiada; ajusto entrada, saída, intervalos e folgas; folgas e ausências do POP já aparecem; dias fechados bloqueiam tudo; só semana publicada aceita agendamento |
| 1.1.2 | Como gerente, quero ser lembrada de publicar a próxima semana | P | Lembrete no dia configurado (H-06) se a semana seguinte não estiver publicada |
| 1.1.3 | Como gerente, quero saber quais agendamentos ficaram fora da grade nova | P | Ao publicar, lista dos agendamentos afetados com ação de remarcar |

## E1.2 · Agenda

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.2.1 | Como recepção, quero ver a agenda do dia de todos os barbeiros | M | Colunas por barbeiro, horários livres e ocupados, status com cores; atualiza sozinha quando outra pessoa agenda (tempo real) |
| 1.2.2 | Como recepção, quero agendar um cliente com o barbeiro e os serviços escolhidos | M | **Bloqueio: P-32.** Só horários que comportam a duração; até 7 dias; não sobrepõe horários do barbeiro nem do cliente; assinante: mostra o que o plano cobre e o que é cobrado à parte (depende da P-10); suspenso agenda como avulso; evento `agendamento.criado` |
| 1.2.3 | Como recepção, quero remarcar e cancelar | P | Até 1 hora antes, livre; depois, só a recepção, com motivo e marca "fora do prazo"; horário liberado na hora |
| 1.2.4 | Como recepção, quero enviar a confirmação ao cliente pelo WhatsApp com um toque | P | **Bloqueio: P-24.** Botão abre o WhatsApp com o texto pronto (barbeiro, serviço, data, endereço); registra `envio.manual` |
| 1.2.5 | Como recepção, quero registrar chegada, falta e encaixe | P | **Bloqueio: P-25.** Check-in; após a tolerância aparece "atrasado"; falta registrada; encaixe cria agendamento já em atendimento; falta desfeita no mesmo dia se o cliente for atendido (H-47) |
| 1.2.6 | Como gerente, quero ver os agendamentos afetados quando registro a ausência de um barbeiro | P | Lista para remarcar com outro barbeiro ou outro dia |
| 1.2.7 | Como barbeiro, quero ver minha agenda do dia no celular | M | App do barbeiro instalável; só os próprios horários; nome do cliente, serviço, assinante ativo ou avulso; sem telefone; funciona pela função `minha_agenda` |

## E1.3 · Comanda e caixa

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.3.1 | Como atendente, quero abrir a comanda de um atendimento com os serviços já preenchidos | M | Comanda abre do agendamento; barbeiro de cada serviço registrado; o que o plano cobre aparece com valor zero; preços vêm do catálogo |
| 1.3.2 | Como atendente, quero incluir produtos e aplicar descontos do catálogo | P | Produto baixa estoque ao fechar; desconto só do catálogo; desconto fora do catálogo só com a gerente, com motivo (H-11) |
| 1.3.3 | Como atendente, quero registrar o pagamento e fechar a comanda | M | **Bloqueio: P-26.** Um ou mais meios (cartão, Pix, dinheiro); soma igual ao total; ao fechar: agendamento concluído, eventos de atendimento, compra e pagamento, lançamento no caixa do dia |
| 1.3.4 | Como atendente, quero vender produto sem atendimento | P | Comanda avulsa, sem agendamento, com ou sem cliente |
| 1.3.5 | Como gerente, quero estornar uma comanda fechada | P | Só gerente ou dono; motivo obrigatório; lançamento negativo; estoque devolvido |
| 1.3.6 | Como recepção, quero ver comandas abertas e pendências | P | Lista do dia; comanda de cliente que saiu sem pagar vira pendência com responsável (H-12) |

## E1.4 · Tarefas da gerente

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.4.1 | Como gerente, quero uma fila de tarefas com prazo | M | Tipos: cobrança, troca de plano, cancelamento, ligar para cliente; responsável por função ou pessoa; prazo; vencida destacada; resultado obrigatório ao concluir |
| 1.4.2 | Como atendente, quero registrar um pedido de cancelamento ou troca de plano quando a gerente não está | P | **Bloqueio: P-21.** Cria a tarefa para a gerente com o motivo informado pelo cliente; a atendente não altera a assinatura |

## E1.5 · Assinaturas, cobrança e régua (Celcoin)

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.5.1 | Como Luis, quero a integração com a Celcoin no ambiente de teste | G | **Bloqueio: 0.1.1.** Edge Function de webhook com autenticidade, gravação em `webhooks_recebidos` e repetição ignorada; funções de criar cliente pagador, assinatura, link e cancelar; segredos fora do código |
| 1.5.2 | Como atendente, quero assinar um cliente no balcão | M | Escolhe o plano; dados exigidos pela Celcoin; cartão digitado só no componente da Celcoin; 1ª cobrança aprovada → assinatura ativa; consentimento de marketing perguntado e registrado com a versão do texto |
| 1.5.3 | Como atendente, quero gerar o link de assinatura | M | **Bloqueio: P-09.** Link criado e enviado pelo botão do WhatsApp; assinatura pendente até a 1ª cobrança; expira no prazo configurado (H-48) |
| 1.5.4 | Como sistema, quero registrar a cobrança mensal pelos avisos da Celcoin | M | Cobrança prevista criada a cada ciclo; aprovada: lançamento de receita e evento; recusada: tentativa registrada e assinatura em falha; estado nunca volta por aviso atrasado |
| 1.5.5 | Como gerente, quero ser avisada na 1ª falha e ver a régua de cada assinante | M | Alerta no painel e notificação; botão para enviar ao cliente o link de atualização pelo WhatsApp (P-24); 2ª falha cria tarefa para ligar; 3ª suspende (F2 a F4) |
| 1.5.6 | Como sistema, quero suspender e reativar assinaturas | M | 3ª falha → suspensa; agendamentos futuros passam a avulso e a recepção vê o aviso; pagamento regularizado → ativa (H-18) |
| 1.5.7 | Como gerente, quero trocar de plano, pausar e cancelar | M | **Bloqueio: P-28, P-29.** Motivo obrigatório da lista; oferta de retenção configurada exibida; resultado registrado; Celcoin atualizada; cancelamento agenda a reativação em 60 dias (tarefa) |
| 1.5.8 | Como dono, quero ver os assinantes por situação | P | Contagem e lista de ativos, em falha, suspensos, pausados e cancelados no mês, com motivos |

## E1.6 · Fechamento do caixa

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.6.1 | Como atendente, quero fechar o caixa do dia | M | Não fecha com comanda aberta sem destino; mostra esperado por meio; informo o contado; diferença exige justificativa; fundo de troco configurável (H-23) |
| 1.6.2 | Como gerente, quero conferir o fechamento | P | Aprova ou devolve; reabrir caixa conferido só com motivo |
| 1.6.3 | Como gerente, quero que o fechamento apareça no checklist de fechamento do POP | P | Item do checklist marcado quando o caixa é fechado no sistema (H-22) |
| 1.6.4 | Como dono, quero o resumo do dia | P | Faturamento por tipo, assinaturas novas, falhas e cancelamentos, no painel e por notificação após o fechamento (F9) |

## E1.7 · Conciliação

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.7.1 | Como gerente, quero saber todo dia o que não bate entre a Celcoin e o sistema | M | Rotina diária às 6h; cada transação da Celcoin casada com um lançamento; divergências listadas com ação (lançar, corrigir, explicar) |
| 1.7.2 | Como gerente, quero conferir cartão e Pix do caixa com a maquininha e o banco | M | **Bloqueio: P-26.** Importação do extrato ou registro do total; divergências listadas |

## E1.8 · Contas a pagar e a receber

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.8.1 | Como gerente, quero lançar despesas com vencimento e anexo | P | Categoria da lista, valor, vencimento, anexo no bucket privado; aviso de vencimento próximo; marcar como paga |
| 1.8.2 | Como dono, quero ver o fluxo de caixa previsto | M | Entradas previstas (mensalidades, pendências) e saídas (contas) por dia e mês; realizado × previsto |
| 1.8.3 | Como dono, quero exportar o mês para o contador | P | **Bloqueio: P-39.** Arquivo com lançamentos, receitas por tipo, despesas por categoria e notas dos parceiros |

## E1.9 · Quinzena e nota do parceiro

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.9.1 | Como gerente, quero os números da quinzena por barbeiro | M | Atendimentos, serviços, receita de avulsos, atendimentos de assinantes, produtos e Head Spa por barbeiro, de dia 1 a 15 e de 16 ao fim |
| 1.9.2 | Como dono, quero que o sistema calcule a comissão pelo pote | G | **Bloqueio: P-31 e a tabela do pote.** Regra versionada; prévia; ajustes com motivo; aprovação do dono; quinzena publicada não muda (H-25) |
| 1.9.3 | Como barbeiro, quero ver o valor da minha quinzena | P | Só o próprio valor e o detalhe; aviso quando publicada |
| 1.9.4 | Como gerente, quero que o valor aprovado vire o valor da nota do parceiro | P | Grava em `nf_valores` (D-08); o processo de nota do POP segue igual a partir daí |

## E1.10 · Monitoramento

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.10.1 | Como Luis, quero um painel técnico | M | Última chegada de cada webhook, falhas de processamento, últimas execuções das tarefas agendadas, erros das telas (`erros_app`) |
| 1.10.2 | Como Luis, quero ser avisado quando algo crítico para | P | Alerta se a Celcoin ficar sem aviso por tempo anormal em dia de cobrança, ou uma tarefa agendada falhar |

## E1.11 · Ensaio e virada

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.11.1 | Como equipe, quero treinar no ambiente de teste com a base real | M | Roteiro de treino por função (atendente, gerente, barbeiro); todos fizeram agendamento, comanda, assinatura e fechamento |
| 1.11.2 | Como Luis, quero um dia de ensaio completo | M | Um dia do Cashbarber refeito no ambiente de teste, com fechamento de caixa e quinzena simulada conferidos pela gerente |
| 1.11.3 | Como Luis, quero migrar as assinaturas para a cobrança do SuperApp | G | **Bloqueio: P-20.** Todas as assinaturas ativas no SuperApp com o id da Celcoin e a data de adesão original; cobrança do Cashbarber desligada antes; ou campanha de reassinatura, se a P-20 exigir |
| 1.11.4 | Como recepção, quero os agendamentos futuros no SuperApp no dia da virada | M | Importação ou recadastro de todos os agendamentos dos próximos 7 dias, conferidos |
| 1.11.5 | Como dono, quero virar com segurança | P | Critérios do processo 05 cumpridos; virada num dia 1 ou 16; Cashbarber só leitura; desligado depois de 30 dias com exportação final arquivada |

## Fora das fases 0 e 1

WhatsApp API e IA (fase 2), automações pelo n8n (fase 2), funis e mídia (fase 3), brief, ranking, metas, healthscore, NPS e DRE completo (fase 4), App Hype (fase 5).
