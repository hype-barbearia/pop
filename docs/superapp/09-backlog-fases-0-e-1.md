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
        E02 --> E03[E0.3 Um só app]
        E03 --> E04[E0.4 Núcleo de clientes]
        E04 --> E05[E0.5 Configuração]
        E05 --> E06[E0.6 Catálogo]
        E06 --> E07[E0.7 Importação de teste]
        E04 --> E08[E0.8 Landing page]
        E02 --> E09[E0.9 Entrada e saída]
    end
    subgraph F1[Fase 1 · Operação]
        E11[E1.1 Grade semanal] --> E12[E1.2 Agenda]
        E12 --> E13[E1.3 Comanda e caixa]
        E13 --> E14[E1.4 Tarefas da gerente]
        E14 --> E15[E1.5 Assinaturas e régua]
        E13 --> E16[E1.6 Fechamento do caixa]
        E15 --> E17[E1.7 Conciliação]
        E16 --> E18[E1.8 Contas a pagar e a receber]
        E15 --> E19[E1.9 Comissão, metas e ranking]
        E13 --> E19
        E19 --> E110[E1.10 Monitoramento]
        E110 --> E111[E1.11 Ensaio e virada]
    end
    F0 --> F1
```

---

# Fase 0 · Fundação

**Pronto quando:** a equipe usa um app só (POP dentro), clientes importados no ambiente de teste e conferidos pelo dono, catálogo cadastrado pelo dono sem ajuda técnica, Celcoin testada no ambiente de teste e landing page no ar gravando a origem.

## E0.1 · Verificações que destravam o desenho

Trabalho de Luis, sem tela. Vem primeiro porque muda as fases seguintes.

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.1.1 | Como Luis, quero saber o que a Celcoin oferece e de quem são as assinaturas atuais, para fechar a fase 1 | M | Documentação pública já lida ([celcoin-api](referencias/levantamentos/celcoin-api.md)). Falta documentar P-20 e o sandbox (P-27); chamadas pelo servidor do n8n (D-39): dono das assinaturas e cartões; API de assinatura, cobrança, link, Pix; webhooks e autenticação; novas tentativas; chave de idempotência; ambiente de testes. Decisão registrada em `decisoes.md` |
| 0.1.2 | Como Luis, quero saber o que o Cashbarber exporta, para planejar a importação | P | Lista de arquivos e campos disponíveis (clientes, assinaturas, visitas, última visita, agendamentos futuros, saldos). Lista de relatórios com CSV já levantada ([levantamento](referencias/levantamentos/cashbarber-levantamento-2026-12.md)); clientes e profissionais têm "Exportar todos"; a lista de arquivos a baixar está na seção 14 do levantamento. Falta baixar, com autorização do dono |
| 0.1.3 | Como Luis, quero pedir o token do Google Ads e criar as contas técnicas em nome da Hype, para não travar fases futuras | P | Token pedido; conta Cloudflare e servidor próprio do n8n (D-24) em nome da Hype; projeto Supabase de teste num plano que não pausa (H-66) |
| 0.1.4 | Como dono, quero entregar a tabela do pote e as metas logo no início, para a comissão estar pronta na virada | P | Pote recebido em 08/12/2026 ([referência](referencias/levantamentos/pote-cashbarber-2026-11.md)); período definido (D-38); avulsos 35% e produtos 15% (D-49); norte básico das metas (D-35); revisão trabalhista pedida (P-43) |

## E0.2 · Funções e acesso

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.2.1 | Como dono, quero que o sistema conheça as cinco funções e a marca de sócio, para que cada pessoa veja só o que precisa | M | Depois da 0.2.3. `papel` aceita dono, consultor, gerente, atendente e barbeiro; o papel `dev` vira `consultor` (D-12). Victor vira dono; Robson continua barbeiro com `socio = true` (D-19). Funções `sou_dono()`, `sou_atendimento()`, `sou_barbeiro()` criadas; `ve_tudo()` inclui a marca de sócio e o consultor |
| 0.2.2 | Como equipe, quero que o POP continue funcionando igual depois da mudança de funções | M | Toda regra do POP que usava `sou_socio()` passa a usar `sou_dono()`. "Ver como" do DEV com Victor, Robson, Jessica, um barbeiro e uma atendente mostra exatamente o que mostrava antes. Testes do POP verdes. Aplicado primeiro no banco de teste |
| 0.2.3 | Como Luis, quero conferir o cadastro atual de Victor e Robson antes de migrar as funções | P | Feita antes da 0.2.1, no banco de produção e no de teste. Esperado: Victor com `papel = 'socio'` (vira `dono`); Robson com `papel = 'barbeiro'`, `socio = true` e `parceiro = true` (fica assim, D-19). O que vier diferente é anotado e corrigido junto da migração; "ver como" dos dois conferido antes e depois |

## E0.3 · Um só app (POP e SuperApp)

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.3.1 | Como Luis, quero o projeto do app montado e publicando sozinho, já com o POP dentro | G | Projeto com build (ADR-007); tipos gerados do banco; as telas atuais do POP funcionam dentro dele sem mudança para a equipe, incluindo uso sem internet e notificações; publicação na Cloudflare Pages: `teste` no site de teste e `main` na produção; testes do POP e os novos rodam antes de publicar |
| 0.3.2 | Como membro da equipe, quero entrar uma vez e ver tudo o que a minha função permite | P | Login por link mágico, igual ao POP; quem não está em `pessoas` ou está inativo não entra; menu único com POP e os módulos novos conforme a função (etapa 6) |
| 0.3.3 | Como equipe, quero passar para o endereço definitivo do app sem perder nada | M | **Adiada (D-31):** por enquanto o app fica em pop.hypebarbearia.com. Se um dia mudar: o endereço antigo leva ao novo; o app guia cada pessoa a reinstalar e reativar as notificações; o consultor confere que todos reativaram; checklists e histórico continuam iguais |

## E0.4 · Núcleo de clientes e linha do tempo

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.4.1 | Como Luis, quero as tabelas `clientes`, `eventos`, `consentimentos` e `webhooks_recebidos` com regras de acesso | M | Telefone normalizado (+55) e único; eventos só aceitam inserção; RLS ativo em todas; barbeiro não lê nenhuma delas; testes das funções |
| 0.4.2 | Como atendente, quero buscar um cliente pelo telefone ou nome e criar um novo se não existir | M | Busca por parte do nome ou do telefone em menos de 1 segundo com a base importada; telefone já existente impede duplicar e abre o cliente; criação grava `cliente.criado` com a origem escolhida numa lista |
| 0.4.3 | Como recepção, quero ver a ficha do cliente com a linha do tempo | M | Ficha com dados, situação, origem, preferências, consentimento e eventos em ordem, do mais novo ao mais antigo; eventos importados mostram a data original |
| 0.4.4 | Como gerente, quero unir dois cadastros do mesmo cliente | P | Escolhe o principal; eventos, agendamentos e assinaturas passam para ele; a origem mais antiga vale; motivo obrigatório; evento `cliente.unido` |
| 0.4.5 | Como dono, quero criar campos da ficha (ex.: time, máquina, acabamento) | P | Campo com nome, tipo (texto, lista, sim ou não) e "aparece no brief"; aviso para não registrar assunto pessoal (saúde só no campo próprio, 0.4.6); valor editável na ficha |
| 0.4.6 | Como recepção, quero registrar cuidados de saúde do cliente, com o consentimento dele | P | D-33, H-81: campo próprio (alergia, psoríase, doenças e parecidos); consentimento específico registrado com a versão do texto; o barbeiro vê só no atendimento dele, do dia; cada leitura registrada; a IA não lê nem grava |
| 0.4.7 | Como recepção, quero cadastrar um cliente menor de idade com o responsável | P | D-34, H-82: marca de menor; nome e telefone do responsável; consentimento dado pelo responsável; menor fora de toda mensagem de marketing |

## E0.5 · Configuração

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.5.1 | Como dono, quero editar os parâmetros do sistema numa tela | M | Tabela `parametros` com tipo, mínimo e máximo; valores iniciais da etapa 3 (7 dias, 1 hora, 15 e 30 e 60 dias etc.); valor fora da faixa é recusado; toda mudança vai para `alteracoes_config` |
| 0.5.2 | Como dono, quero editar as listas (motivos de perda e de cancelamento, motivos de ajuste de estoque, categorias de despesa, meios de pagamento, canais de origem) | P | Incluir, renomear, reordenar e desativar; item usado nunca é apagado, só desativado; gerente edita só as listas operacionais (H-55) |
| 0.5.3 | Como dono, quero ver o histórico de alterações de configuração | P | Lista com o quê, antes, depois, quem e quando, filtrável por módulo |

## E0.6 · Catálogo

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.6.1 | Como dono, quero cadastrar serviços com duração e preço | P | Nome, grupo, duração média e duração por barbeiro (D-47, H-86; faltam algumas, P-51), preço, preço "a partir de" com mínimo (H-84), fichas do pote (D-22), prazo de recompra em dias (H-110), ativo; Head Spa é um serviço (H-03); serviço desativado some da agenda mas fica no histórico |
| 0.6.2 | Como dono, quero cadastrar planos e o que cada um inclui | M | Os seis planos do catálogo (D-21): nome, preço, serviços cobertos, dias da semana, desconto fora dos dias, desconto de assinante em extras e produtos, sem teto de visitas (D-44), id do plano na Celcoin; plano desativado não aceita assinatura nova, as antigas continuam |
| 0.6.3 | Como dono, quero cadastrar produtos com estoque inicial | P | Nome, preço, custo, estoque, mínimo, duração média de uso; custo invisível para barbeiro e cliente |
| 0.6.4 | Como dono, quero cadastrar descontos e ofertas | P | Desconto por percentual ou valor, a que se aplica e validade; ofertas por situação (retenção, reativação, cadeira) ligadas a um desconto |
| 0.6.5 | Como dono, quero cadastrar o catálogo atual sem ajuda técnica | P | Catálogo recebido em 08/12/2026 ([referência](referencias/levantamentos/catalogo-2026-12.md)); faltam algumas durações (P-51). Critério da fase 0: o dono cadastra tudo sozinho no ambiente de teste e confere |
| 0.6.6 | Como dono, quero cadastrar o SPA: procedimentos, salas ou macas e quem faz cada um | P | Procedimentos no grupo SPA com duração e preço; 3 salas ou macas como recursos da agenda (D-52, H-91); quem faz cada procedimento: massagista em tudo, atendentes só no Head Spa; ordem de prioridade com a massagista primeiro (D-54, D-56); comissão por serviço e profissional: Head Spa 25%, massagens 35% (D-55) |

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

## E0.9 · Entrada e saída de funcionário

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 0.9.1 | Como dono, quero cadastrar um barbeiro parceiro com os dados do MEI e o contrato | P | CNPJ do MEI, contrato de parceria anexado no bucket privado `documentos` (H-43), datas de início e saída; o resto do cadastro continua o do POP |
| 0.9.2 | Como dono, quero que quem sai perca o acesso na hora | M | Desativar bloqueia login, encerra sessões abertas e remove as notificações; a pessoa sai das rotinas a partir da data; nada é apagado (processo 11) |
| 0.9.3 | Como gerente, quero ver o que fica pendente quando alguém sai | P | Lista de agendamentos futuros, conversas, tarefas e casos atribuídos à pessoa, com ação de redistribuir. Agendamentos e quinzena proporcional passam a aparecer quando a agenda (E1.2) e a comissão (E1.9) existirem |
| 0.9.4 | Como dono, quero readmitir alguém reativando o mesmo cadastro | P | Histórico anterior preservado; novo período de início |

---

# Fase 1 · Operação

**Pronto quando:** o Cashbarber está desligado, todos os assinantes são cobrados pelo SuperApp, a equipe opera agenda, caixa e fechamento só no SuperApp, e os barbeiros acompanham comissão, metas e ranking no app desde o primeiro dia depois da virada.

## E1.1 · Grade semanal

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.1.1 | Como gerente, quero montar a grade da semana de cada barbeiro a partir da anterior | M | Semana nasce copiada; ajusto entrada, saída, intervalos e folgas; folgas e ausências do POP já aparecem; dias fechados bloqueiam tudo; só semana publicada aceita agendamento. Mantida pela D-63. Proposta em aberto (P-62, [ADR-010](adr/010-limites-trabalhistas-dos-parceiros.md)): o barbeiro dá "ok" à grade da semana no app |
| 1.1.2 | Como gerente, quero ser lembrada de publicar a próxima semana | P | Lembrete no dia configurado (H-06) se a semana seguinte não estiver publicada |
| 1.1.3 | Como gerente, quero saber quais agendamentos ficaram fora da grade nova | P | Ao publicar, lista dos agendamentos afetados com ação de remarcar |

## E1.2 · Agenda

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.2.1 | Como recepção, quero ver a agenda do dia de todos os barbeiros | M | Colunas por barbeiro, horários livres e ocupados, status com cores; atualiza sozinha quando outra pessoa agenda (tempo real) |
| 1.2.2 | Como recepção, quero agendar um cliente com o barbeiro e os serviços escolhidos | M | De 15 em 15 minutos (D-43); alerta de espera de mais de 15 minutos com confirmação e registro de quem ficou ciente (H-88). Só horários que comportam a duração do barbeiro escolhido (D-47); até 7 dias; não sobrepõe horários do barbeiro nem do cliente; assinante: mostra o que o plano cobre e o que é cobrado à parte (dias do plano e 50% do Essential de quinta a sábado, D-21, D-44); suspenso agenda como avulso; evento `agendamento.criado` |
| 1.2.3 | Como recepção, quero remarcar e cancelar | P | Até 1 hora antes, livre; depois, só a recepção, com motivo e marca "fora do prazo"; horário liberado na hora; cliente fica 2 dias sem agendar (D-59), com liberação pela recepção (H-114) |
| 1.2.4 | Como recepção, quero enviar a confirmação ao cliente pelo WhatsApp com um toque | P | D-41. Botão abre o WhatsApp com o texto pronto (barbeiro, serviço, data, endereço); registra `envio.manual` |
| 1.2.5 | Como recepção, quero registrar chegada, falta e encaixe | P | Tolerância de 15 minutos (D-29). Check-in; após a tolerância aparece "atrasado"; falta registrada; encaixe cria agendamento já em atendimento; falta desfeita no mesmo dia se o cliente for atendido (H-47) |
| 1.2.6 | Como gerente, quero ver os agendamentos afetados quando registro a ausência de um barbeiro | P | Lista para remarcar com outro barbeiro ou outro dia |
| 1.2.7 | Como barbeiro, quero ver minha agenda do dia no celular | M | App do barbeiro instalável; só os próprios horários; nome do cliente, serviço, assinante ativo ou avulso; sem telefone; funciona pela função `minha_agenda` |
| 1.2.8 | Como recepção, quero agendar o SPA, inclusive colado ao corte do mesmo cliente | M | **Bloqueio: 0.6.6.** Colunas por sala ou maca e atendente (H-91); oferece primeiro a massagista e só usa atendente se ela estiver ocupada ou ausente, com o balcão coberto (D-56, H-98); só horários livres na sala e no profissional; SPA antes ou depois do corte sem sobrepor para o cliente; encaixe no mesmo dia; origem e quem indicou gravados (H-92) |

## E1.3 · Comanda e caixa

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.3.1 | Como atendente, quero abrir a comanda de um atendimento com os serviços já preenchidos | M | Comanda abre do agendamento, com o registro do barbeiro (1.3.7) quando houver; barbeiro de cada serviço registrado; o que o plano cobre aparece com valor zero; preços vêm do catálogo |
| 1.3.2 | Como atendente, quero incluir produtos e aplicar descontos do catálogo | P | Produto baixa estoque ao fechar; desconto só do catálogo; desconto fora do catálogo só com a gerente, com motivo (H-11) |
| 1.3.3 | Como atendente, quero registrar o pagamento e fechar a comanda | M | Um ou mais meios (D-30: maquininha Rede, Pix na conta da Hype, dinheiro); soma igual ao total; ao fechar: agendamento concluído, eventos de atendimento, compra e pagamento, lançamento no caixa do dia |
| 1.3.4 | Como atendente, quero vender produto sem atendimento | P | Comanda avulsa, sem agendamento, com ou sem cliente |
| 1.3.5 | Como gerente, quero estornar uma comanda fechada | P | Só gerente ou dono; motivo obrigatório; lançamento negativo; estoque devolvido |
| 1.3.6 | Como recepção, quero ver comandas abertas e pendências | P | Lista do dia; comanda de cliente que saiu sem pagar vira pendência com responsável (H-12) |
| 1.3.7 | Como barbeiro, quero registrar no app o que fiz e o que o cliente quer levar, para a comanda chegar pronta ao balcão | M | D-18. Só no meu atendimento em andamento; serviços e produtos do catálogo, sem custo; o registro aparece na comanda para a atendente conferir; depois de fechada, só a recepção altera; sem registro, a atendente lança e a comanda fica marcada (H-76); função `registrar_atendimento` |
| 1.3.8 | Como gerente, quero ajustar o estoque de um produto | P | Gerente ou dono; motivo da lista configurável (ex.: entrada de compra, quebra, perda, uso interno, correção); quantidade antes e depois; movimento de estoque gravado; aparece no relatório de ações sensíveis (etapa 6) |
| 1.3.9 | Como gerente, quero fazer a contagem do estoque | P | Atendente ou gerente lança o contado de cada produto; o sistema mostra a diferença com o esperado; a gerente aprova e cada diferença vira ajuste com motivo "contagem"; lembrete no intervalo configurado (H-74) |
| 1.3.10 | Como recepção, quero que o sistema me lembre de oferecer o SPA | P | Sugestão na comanda e na ficha: "nunca fez", "hora de voltar", "veio pelo anúncio e não fez" (H-95); pedido do barbeiro na cadeira aparece na comanda; aceite ou recusa registrados; depois de "não quis" a sugestão some por 30 dias |

## E1.4 · Tarefas da gerente

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.4.1 | Como gerente, quero uma fila de tarefas com prazo | M | Tipos: cobrança, troca de plano, cancelamento, ligar para cliente; responsável por função ou pessoa; prazo; vencida destacada; resultado obrigatório ao concluir |
| 1.4.2 | Como atendente, quero registrar um pedido de cancelamento ou troca de plano quando a gerente não está | P | D-28. Cria a tarefa para a gerente com o motivo informado pelo cliente; a atendente não altera a assinatura |

## E1.5 · Assinaturas, cobrança e régua (Celcoin)

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.5.1 | Como Luis, quero a integração com a Celcoin no ambiente de teste | G | **Bloqueio: 0.1.1.** Edge Function de webhook com autenticidade, gravação em `webhooks_recebidos` e repetição ignorada; funções de criar cliente pagador, assinatura, link e cancelar; segredos fora do código |
| 1.5.2 | Como atendente, quero assinar um cliente no balcão | M | Texto de consentimento aprovado (D-42). Escolhe o plano; CPF e e-mail (exigidos pela Celcoin); cartão vinculado no link da Celcoin, aberto no celular do cliente ou num tablet (H-89); dados de cobrança vinculados → assinatura ativa e conversão (D-11), e a 1ª cobrança segue a régua; consentimento de marketing perguntado e registrado com a versão do texto |
| 1.5.3 | Como atendente, quero gerar o link de assinatura | M | Link criado e enviado pelo botão do WhatsApp; assinatura pendente até o cliente vincular os dados de cobrança, quando vira ativa e conta como conversão (D-11); expira no prazo configurado (H-48) |
| 1.5.4 | Como sistema, quero registrar a cobrança mensal pelos avisos da Celcoin | M | Cobrança prevista criada a cada ciclo; aprovada: lançamento de receita e evento; recusada: tentativa registrada e assinatura em falha; estado nunca volta por aviso atrasado |
| 1.5.5 | Como gerente, quero ser avisada na 1ª falha e ver a régua de cada assinante | M | Alerta no painel e notificação; botão para enviar ao cliente o link de atualização pelo WhatsApp (D-41); 2ª falha cria tarefa para ligar; 3ª suspende (F2 a F4) |
| 1.5.6 | Como sistema, quero suspender e reativar assinaturas | M | 3ª falha → suspensa; agendamentos futuros passam a avulso e a recepção vê o aviso; pagamento regularizado → ativa (H-18); 30 dias suspensa sem pagamento → cancelada, com aviso à gerente (D-27) |
| 1.5.7 | Como gerente, quero trocar de plano, pausar e cancelar | M | Cancelamento vale até o fim do mês pago (D-25); troca vale na próxima cobrança (D-26). Motivo obrigatório da lista; oferta de retenção configurada exibida; resultado registrado; Celcoin atualizada; cancelamento agenda a reativação em 60 dias (tarefa) |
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
| 1.7.2 | Como gerente, quero conferir cartão e Pix do caixa com a maquininha e o banco | M | Maquininha Rede (D-30): importação do extrato do portal (H-80) ou registro do total; divergências listadas |

## E1.8 · Contas a pagar e a receber

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.8.1 | Como gerente, quero lançar despesas com vencimento e anexo | P | Categoria da lista, valor, vencimento, anexo no bucket privado; aviso de vencimento próximo; marcar como paga |
| 1.8.2 | Como dono, quero ver o fluxo de caixa previsto | M | Entradas previstas (mensalidades, pendências) e saídas (contas) por dia e mês; realizado × previsto |
| 1.8.3 | Como dono, quero exportar o mês para o contador | P | Conteúdo da D-36: notas de venda e registros de faturamento, notas dos parceiros, lançamentos, receitas por tipo e despesas por categoria; planilha mais os arquivos das notas, numa pasta por mês (H-83) |

## E1.9 · Comissão, metas e ranking (prioridade, D-16)

O time está perdendo engajamento, então este épico começa assim que a comanda (E1.3) e as assinaturas (E1.5) gravam dados, em paralelo ao fechamento de caixa e à conciliação, e fica pronto para a virada. A tabela do pote e as metas são pedidas ao dono na fase 0 (0.1.4), para não serem o gargalo.

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.9.1 | Como gerente, quero os números da quinzena por barbeiro | M | Atendimentos, serviços, receita de avulsos, atendimentos de assinantes, produtos e Head Spa por barbeiro, de dia 1 a 15 e de 16 ao fim |
| 1.9.2 | Como dono, quero que o sistema calcule a comissão pelo pote | G | Regra de hoje (D-22): percentual da receita das assinaturas, fichas por serviço e comissão diferenciada por barbeiro; pote mensal e avulsos quinzenais (D-38); avulsos 35% e produtos 15% (D-49, H-96); bônus por meta depois da P-43; comissão do SPA por profissional e serviço: Head Spa 25% para quem faz e massagens 35% (D-55). O cálculo refeito para novembro bate centavo a centavo com o relatório do Cashbarber. Regra versionada; prévia; ajustes com motivo; aprovação do dono; quinzena publicada não muda (H-25) |
| 1.9.3 | Como barbeiro, quero ver minha comissão acumulada no período, todo dia | M | Pote do mês e avulsos da quinzena (D-38). Durante o mês, pote em fichas e avulsos em reais (H-99), atualizados a cada comanda fechada; minhas fichas, minha participação, quanto valem 100 fichas e a conta passo a passo, como no relatório do Cashbarber; detalhe por item; aviso quando a quinzena é publicada; só o próprio valor |
| 1.9.4 | Como dono, quero definir as metas de cada barbeiro | P | Mantida pela D-61. D-35: o norte básico é copiado todo mês para cada barbeiro e o dono personaliza (H-77). Metas por barbeiro e mês (atendimentos, assinaturas vendidas, Head Spa, produtos ou outro indicador da lista); histórico de metas |
| 1.9.5 | Como barbeiro, quero ver minhas metas e o ranking | M | Mantida pela D-61, com apresentação menos óbvia (D-64: palavras de parceria, aba própria fora da tela inicial, sem destaque para as últimas posições); revisão do advogado recomendada antes de ir ao ar (P-43). Progresso de cada meta; posição no ranking por indicador, sem o valor da comissão dos colegas (H-56); atualizado a cada comanda fechada |
| 1.9.6 | Como barbeiro, quero simular quanto posso ganhar até o fim da quinzena | P | "Possibilidades" (5.15): mais N atendimentos, assinaturas ou Head Spa mostram o valor estimado pelo pote vigente (H-71) |
| 1.9.7 | Como gerente, quero que o valor aprovado vire o valor da nota do parceiro | P | Grava em `nf_valores` (D-08); o processo de nota do POP segue igual a partir daí |
| 1.9.8 | Como dono, quero ver o desempenho dos barbeiros no painel | P | Os mesmos indicadores do ranking, com valores, para dono, sócio, consultor e gerente (7.10) |

## E1.10 · Monitoramento

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.10.1 | Como Luis, quero um painel técnico | M | Última chegada de cada webhook, falhas de processamento, últimas execuções das tarefas agendadas, erros das telas (`erros_app`) |
| 1.10.2 | Como Luis, quero ser avisado quando algo crítico para | P | Alerta se a Celcoin ficar sem aviso por tempo anormal em dia de cobrança, ou uma tarefa agendada falhar |
| 1.10.3 | Como dono, quero uma cópia mensal dos dados guardada pela Hype | P | D-20. Rotina mensal exporta as tabelas do SuperApp e do POP para o destino da Hype (H-75), num arquivo protegido; aviso ao consultor se falhar; a primeira cópia é restaurada no ambiente de teste para provar que serve; cópias mais velhas que o prazo configurado são apagadas |

## E1.11 · Ensaio e virada

| # | História | Tam. | Critérios de aceite |
|---|---|---|---|
| 1.11.1 | Como equipe, quero treinar no ambiente de teste com a base real | M | Roteiro de treino por função (atendente, gerente, barbeiro); todos fizeram agendamento, comanda, assinatura e fechamento |
| 1.11.2 | Como Luis, quero um dia de ensaio completo | M | Um dia do Cashbarber refeito no ambiente de teste, com fechamento de caixa e quinzena simulada conferidos pela gerente |
| 1.11.3 | Como Luis, quero migrar as assinaturas para a cobrança do SuperApp | G | **Bloqueio: P-20.** Todas as assinaturas ativas no SuperApp com o id da Celcoin e a data de adesão original; cobrança do Cashbarber desligada antes; ou campanha de reassinatura, se a P-20 exigir |
| 1.11.4 | Como recepção, quero os agendamentos futuros no SuperApp no dia da virada | M | Importação ou recadastro de todos os agendamentos dos próximos 7 dias, conferidos |
| 1.11.5 | Como dono, quero virar com segurança | P | Critérios do processo 05 cumpridos; virada num dia 1 ou 16; Cashbarber só leitura; desligado depois de 30 dias com exportação final arquivada |

## Fora das fases 0 e 1

WhatsApp API e IA (fase 2), automações pelo n8n (fase 2), funis e mídia (fase 3), brief, healthscore, NPS, produtos e recompra, campanhas e DRE completo (fase 4), App Hype (fase 5).
