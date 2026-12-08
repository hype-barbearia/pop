# Hype SuperApp — Contexto e entendimento (etapa 1)

7/12/2026 · fase de descoberta, sem código.

Referências lidas (cópias em [referencias/](referencias/README.md)): blueprint e roadmap, questionário de escopo respondido, fluxos de automação no n8n, plano de CRM, tráfego e CS, e o prompt desta fase. Também li o sistema que já está no ar neste repositório, o **Hype POP** (v1.8).

## 1. O sistema em poucas palavras

O SuperApp é o sistema que opera a Hype inteira, do anúncio ao fechamento da comissão. Ele substitui o Cashbarber e junta num só banco o que hoje está espalhado entre Cashbarber, Celcoin, planilhas, WhatsApp no celular e o Hype POP.

A ideia central é uma **linha do tempo por cliente** (chave: telefone). Tudo o que acontece com ele vira evento: anúncio que o trouxe, mensagens, agendamentos, visitas, pagamentos, compras, notas, cancelamento. Os módulos são visões e ações sobre esses dados:

| Gera e converte clientes | Opera a barbearia |
|---|---|
| Marketing: gasto e resultado das campanhas, custo por assinante, parcerias, indicação | Agenda: barbeiros, horários semanais, encaixes, faltas |
| Vendas: funis de assinantes e de avulsos | Gateway: assinatura recorrente, Pix, cartão, régua de falha |
| WhatsApp + Instagram: caixa única, IA atende primeiro | Financeiro: caixa, contas, DRE, comissão por pote, estoque |
| Automações: tudo que a Hype inicia ou agenda, via n8n | POP: procedimentos e checklists (**já existe**) |

Três interfaces leem o mesmo banco: painel de gestão (web), app do barbeiro e App Hype (cliente).

## 2. O que já existe e muda o desenho

O Hype POP não é um rascunho: está em produção desde 17/11/2026, com a equipe toda usando. Ele já tem:

- **Banco Supabase "Hype Barbearia"** (produção) e "Hype POP Teste", com 25 migrações, regras de acesso (RLS), funções de banco, tarefas agendadas e a Edge Function `notificar`.
- **Pessoas e funções**: tabela `pessoas` com cargo, turno, folga, parceiro e e-mail; login por link mágico. Victor (CEO) edita tudo, Robson vê tudo e não altera (e trabalha como barbeiro), Jessica é a gerente, mais barbeiros e atendentes. Há um acesso DEV.
- **O módulo POP inteiro**: POPs com versão e termo de ciência, rotinas, checklists com foto, conferência, rondas, ocorrências, cultura, relatórios, notificações push, uso sem internet.
- **Notas fiscais do Salão-Parceiro**: os barbeiros são parceiros MEI, emitem NFS-e quinzenal para a Hype, com valor informado pela gestão (`nf_valores`, `documentos_fiscais`).
- **Ambientes de teste e produção** e um processo de publicação com testes automáticos, hoje no **GitHub Pages**.

Consequências diretas:

1. O módulo POP da fase 0 **já está pronto**. A fase 0 deixa de ser "construir POPs" e passa a ser "trazer o POP para dentro do núcleo".
2. "Núcleo único de dados" significa, salvo decisão contrária, **o mesmo projeto Supabase** do POP. `pessoas` já é a tabela Equipe do blueprint.
3. As funções reais não são as cinco do blueprint: existem **dois sócios com poderes diferentes** (Victor edita, Robson só vê e trabalha como barbeiro, D-19). O questionário (7.11) também cita "sócio" separado de dono e consultor.
4. A comissão por pote e a nota fiscal do barbeiro estão ligadas: o valor da nota quinzenal do parceiro é a cota-parte dele, que sairá do fechamento de comissão (F11). Hoje a gestão digita esse valor.

## 3. Contradições entre os documentos

Pela regra do prompt, blueprint e questionário prevalecem. Registro cada conflito e o que vale.

| # | Conflito | Onde | O que vale |
|---|---|---|---|
| C1 | IA "com confirmação" (nada sai sem aprovação) × IA atende por padrão e passa para humano | Plano CRM × questionário 4.8 e blueprint | IA atende por padrão. Os limites de autonomia viram um ADR |
| C2 | Brief mostra "pagamento em dia ou pendente" e healthscore × barbeiro só vê "assinante ativo" ou "avulso" | Plano CRM × questionário 6.8 | Só ativo ou avulso. Healthscore no brief fica em aberto (P-12) |
| C3 | Barbeiro registra venda em um toque após o corte × toda venda é registrada no caixa pela atendente | Plano CRM × questionário 6.9 | Cobrar e fechar só no caixa. O barbeiro registra no app o que fez e o que o cliente quer levar, e a atendente confere (D-18). Preferências: P-13 |
| C4 | Cliente em risco: contato do gerente em 48 h × atendente ou IA | Plano CRM × questionário 7.3 e fluxo S8 | **Gerente** (D-07). Os fluxos S5 e S8 mudam: a tarefa vai para a gerente |
| C5 | POPs fora da fase 0 × POPs na fase 0 | Questionário 10 × blueprint | Blueprint, mas o POP já existe (seção 2) |
| C6 | Suporte e manutenção respondido "Dono" × listado como decisão em aberto | Questionário 9.5 × blueprint | Em aberto, como diz o blueprint |
| C7 | Publicação na Cloudflare × POP publicado no GitHub Pages | Blueprint × sistema atual | Resolvido: um só app na Cloudflare Pages (D-10, D-14) |

## 4. Lacunas

Coisas que os documentos não definem e que o desenho precisa:

1. *(Resolvida pela D-09.)* **Ordem do roadmap sem o Cashbarber.** Pela D-05, não haverá ponte com o Cashbarber. Mas o roadmap atual só constrói agenda, assinaturas e caixa na fase 3, depois de marketing (fase 1) e WhatsApp (fase 2). Nessa ordem, até a fase 3 o custo por assinante não tem de onde vir e a IA não consegue agendar. Ver P-19.
2. **Duas classificações de risco.** O questionário usa dias sem visita (15 dias, 1 mês, 2 meses); o plano de CRM usa healthscore de 0 a 100 com faixas. O fluxo S8 usa as faixas, os fluxos S4 a S7 usam os dias. Falta dizer qual define o estado do cliente (saudável, atenção, risco, inativo, cancelado).
3. **O que o assinante tem direito a usar.** "Limites do assinante" é configurável, mas o desenho precisa saber o formato: visitas por mês? serviços incluídos? horários restritos? Isso define a agenda, o caixa (o que é cobrado à parte) e o pote.
4. **Sistema de pote.** Só sabemos que é quinzenal e "tem muitas variáveis". É o cálculo mais sensível do sistema e o que alimenta a nota fiscal do parceiro.
5. **Consentimento e os fluxos de venda.** As retomadas de lead (C1, C2), a oferta pós-visita (C8, C9) e o contato com quem está em risco (S4, S6) estão como "marketing". Se marketing exige opt-in, um lead que nunca aceitou não recebe retomada nenhuma. Falta decidir o que é retomada comercial e o que é campanha.
6. **Quando o assinante passa a contar.** "Só assinou" conta como assinante (7.8). Na assinatura por link, a primeira cobrança pode falhar no mesmo minuto. Conta ou não?
7. *(Resolvida pela D-04: plantão da caixa de entrada.)* **Gerente e recepcionista.** A IA passa para "a recepcionista"; troca de plano vai para "a gerente". A equipe tem "1 gerente/recepcionista" e 2 atendentes. Falta saber quem atende a caixa de entrada e em que horário.
8. **Nota fiscal da Hype.** Ninguém emite nota hoje. Com o Salão-Parceiro, a Hype emite nota só da parte dela; isso muda o financeiro e a exportação para o contador.
9. **Dados de ex-funcionário e conversas antigas.** Prazo de guarda indefinido; o backup do WhatsApp antigo fica com o dono, fora do sistema.

## 5. Riscos que vejo agora

| Risco | Por quê | Primeira mitigação |
|---|---|---|
| Migração dos assinantes (139 ativos em 08/12/2026) | As assinaturas estão no CashPag, a operação de pagamentos do Cashbarber sobre a Celcoin, e não numa conta da Hype ([levantamento do Cashbarber](referencias/levantamentos/cashbarber-levantamento-2026-12.md)) | Perguntar à Celcoin se as assinaturas e os cartões podem ir para uma conta direta da Hype; senão, reassinatura (P-20) |
| Virada grande demais | Sem coexistência (D-05), agenda, cobrança e caixa precisam entrar no mesmo dia | Ensaio completo no ambiente de teste com a base importada; dia de corte com o Cashbarber só para consulta |
| IA errar com cliente | Atende por padrão, sem aprovação | Lista fechada do que ela pode fazer sozinha, passagem para humano por regra, registro de tudo |
| Classificação de modelos pela Meta | Modelo de "utilidade" com tom de oferta vira "marketing" (mais caro e com regras de opt-in) | Separar texto de utilidade e de oferta desde o catálogo de mensagens |
| Mexer no banco do POP em produção | O POP é usado todo dia; uma migração errada para a operação | Todo o SuperApp passa pelo banco de teste antes, como o POP já faz |
| Regras "configuráveis" demais | Tudo editável vira um sistema difícil de operar e testar | Configurar parâmetros (prazos, valores, textos, liga/desliga), não lógica |
| LGPD e IA | Conversas vão para a Claude API; dados sensíveis podem aparecer no chat | Aviso de privacidade, retenção curta, filtro do que vai para o resumo e para o brief |

## 6. O que mudou com as respostas do lote 1

As decisões D-01 a D-08 estão em [decisoes.md](decisoes.md). As que mais mexem no desenho:

- **Um banco, um repositório.** O SuperApp cresce sobre o Hype POP: mesmo Supabase, mesmo login, mesma tabela de pessoas, mesmo processo de teste e produção.
- **Sem Cashbarber em lugar nenhum.** Não há fase de convivência. Isso põe em xeque a ordem do roadmap (P-19).
- **Celcoin fica.** Some a escolha de gateway; entra a verificação da API da Celcoin (assinaturas, webhooks, link de pagamento, Pix) e de quem é dono das assinaturas atuais (P-20).
- **Plantão da caixa de entrada.** A IA passa a conversa para quem está de plantão (hoje a gerente; na ausência dela, uma atendente), não para uma função fixa.
- **Gerente cuida do risco.** Fila de CS, troca de plano e cancelamento ficam todos com a gerente.

### Roadmap revisado (D-09)

| Fase | Entregas | Pronto quando |
|---|---|---|
| 0. Fundação | Núcleo de dados sobre o banco do POP; cinco funções e a marca de sócio; catálogo configurável; importação da base do Cashbarber; landing page com Pixel e tag do Google, já gravando a origem; verificação da API da Celcoin | Clientes importados, catálogo cadastrado pelo dono e Celcoin testada no ambiente de teste |
| 1. Operação | Agenda própria; assinaturas e cobrança na Celcoin com a régua de falha; caixa diário e fechamento; conciliação; contas a pagar e a receber; **comissão pelo pote, metas e ranking no app do barbeiro** (D-16); nota do parceiro com o valor da quinzena | Cashbarber desligado, todos os assinantes cobrados pelo SuperApp e a primeira quinzena depois da virada fechada pelo sistema |
| 2. WhatsApp, IA e automações | Caixa de entrada com WhatsApp e Instagram; IA agendando na agenda própria; plantão; lembretes, cobrança e retomadas; consentimento | Número antigo desligado e nenhuma conversa fora do sistema |
| 3. Marketing e vendas | Funis; gasto da Meta e do Google; conversões enviadas; custo por assinante; parcerias e indicação | O dono vê o custo por assinante de cada canal |
| 4. Relacionamento | Brief pré-corte; healthscore, fila de risco da gerente, NPS, Google; produtos, recompra e campanhas; DRE e exportação completa ao contador | Brief chegando 10 minutos antes de cada corte e fila de risco operando |
| 5. App Hype | Autoatendimento do cliente | Clientes agendando e assinando sem a recepção |

## 7. Próximo passo

A fase de descoberta está completa (etapas 1 a 10). O índice dos documentos está em [README.md](README.md). Antes de desenvolver: responder as perguntas listadas no topo de [10-perguntas-em-aberto.md](10-perguntas-em-aberto.md) e Luis dizer "pode desenvolver".
