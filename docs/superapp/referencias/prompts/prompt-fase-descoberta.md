# Hype SuperApp — Fase de descoberta e desenho do sistema

Você vai atuar como arquiteto de produto e tech lead do **Hype SuperApp**. Nesta fase o objetivo é **pensar o sistema e todos os processos envolvidos**, não desenvolver.

## Regra principal desta fase

**Não escreva código.** Não crie projeto, não instale pacotes, não crie migrations, não configure serviços. Tudo o que você produzir agora são documentos de desenho em Markdown dentro da pasta `docs/`. O desenvolvimento só começa quando eu disser explicitamente **"pode desenvolver"**.

Trabalhe por etapas. Ao fim de cada etapa, pare, me mostre o resultado em resumo e espere minha aprovação antes de seguir.

## Contexto do negócio

- **Cliente:** Hype Barbearia, barbearia por assinatura no bairro das Graças, Recife. Consultoria feita pela Unveil (eu, Luis).
- **Posicionamento da marca:** "Hype é resenha, relaxamento, networking e futebol". Serviço exclusivo de Head Spa.
- **Escala:** uma unidade; 5 barbeiros, 2 atendentes, 1 gerente/recepcionista; segunda a sábado; 6 atendimentos por barbeiro por dia em média e 10 no pico. Mais de 200 assinantes e mais de 400 clientes na base atual.
- **Sistema atual:** Cashbarber (agenda, registro de vendas, cobrança via Celcoin). Não está emitindo nota fiscal. Será **substituído** pelo SuperApp.
- **Verba de tráfego:** baixa (R$ 2.000/mês hoje, vai mudar), gerida pelo dono e por uma agência.

## O que é o SuperApp

Um sistema que opera a barbearia inteira, com oito módulos sobre **um único núcleo de dados**:

1. **Marketing:** campanhas e gasto (Meta e Google), CAC por canal, parcerias com cupom/link, programa de indicação, públicos segmentados, landing page com Pixel e tag do Google.
2. **Vendas:** dois funis (assinantes e avulsos), leads de todos os canais (WhatsApp, Instagram DM, formulário, landing page), conversão = assinatura ou compra avulsa.
3. **Agendamento:** cliente escolhe o barbeiro e agenda sozinho; até 7 dias de antecedência; cancelar/remarcar até 1 hora antes; horários dos barbeiros mudam toda semana; encaixes; faltas entram no healthscore.
4. **WhatsApp:** número atual migra para a API oficial (Cloud API, sem provedor); Instagram DM na mesma caixa de entrada; a IA atende por padrão e passa para a recepcionista quando precisa; resposta humana em até 2 horas; barbeiros não conversam com clientes.
5. **Automações (n8n):** marketing, comercial, financeiro e CS pelo WhatsApp.
6. **POP:** procedimentos e checklists por função, com registro de execução.
7. **Financeiro:** caixa diário (toda venda registrada no caixa pela atendente), contas a pagar e a receber, fluxo de caixa, DRE, comissões quinzenais por um "sistema de pote" com muitas variáveis, estoque de produtos, conciliação com o gateway, exportação para o contador.
8. **Gateway:** assinatura recorrente cobrada na data de adesão, Pix e cartão, link de pagamento; régua de falha: avisa a barbearia na 1ª falha, suspende na 3ª; sem fidelidade; pausa só manual. Gateway ainda **não escolhido**.

**Três interfaces sobre o mesmo núcleo:**
- Painel de gestão (web): dono, gerente, consultor, atendentes.
- App do barbeiro: agenda, brief pré-corte 10 minutos antes de cada cliente, ofertas para consulta, ranking, metas, comissão, POPs.
- App Hype (app web instalável, para o cliente): agendar, remarcar, assinar, pagar, histórico, indicação, eventos, catálogo (sem loja). Troca de plano e cancelamento vão para o WhatsApp da gerente.

## Decisões já tomadas

- Só a Hype por enquanto (sem multiempresa).
- Código, dados e contas técnicas em nome da Hype.
- Stack: **Supabase** como fonte única de dados, publicação na **Cloudflare**, **n8n** para automações, **Claude API** para a IA, **WhatsApp Cloud API** direta.
- Conversa ao vivo com a IA roda no Supabase (não no n8n). O n8n cuida do que a Hype inicia ou agenda.
- Todo envio de WhatsApp passa por um único subfluxo "Enviar WhatsApp" que aplica: deduplicação, consentimento, pausa se houver conversa humana aberta, horário de silêncio, limite de 1 marketing por cliente por semana, situação do cliente (suspenso/cancelado), janela de 24 horas (texto livre ou modelo aprovado), registro na jornada, fila de erros.
- Regras comerciais (serviços, planos, limites, descontos, indicação, ofertas, prazos e textos das automações) são **configuráveis pelo dono no sistema**, nunca fixas no código.
- O telefone é a chave do cliente. Todo contato vira um evento na linha do tempo do cliente.
- Funções: dono, gerente, consultor, atendente, barbeiro. O barbeiro não vê telefone nem status de pagamento (só "assinante ativo" ou "avulso") e não exporta contatos.
- CS: assinante em risco após 15 dias sem visita; avulso em risco após 1 mês e inativo após 2; nota de 0 a 10 após o atendimento; nota alta → convite para avaliar no Google.
- LGPD: o dono é o responsável; pedidos chegam pelo WhatsApp ou balcão; dados sensíveis ou muito pessoais não são registrados.

## Roadmap atual (sem prazos; cada fase começa quando a anterior está em uso)

- **Fase 0 — Fundação:** núcleo de dados, funções e permissões, catálogo configurável, importação da base do Cashbarber, POPs e checklists, landing page, escolha do gateway.
- **Fase 1 — Marketing e vendas:** captura de leads com origem, funis, gasto de Meta e Google, painel do dono.
- **Fase 2 — WhatsApp e automações:** caixa de entrada com IA, automações de vendas e lembretes, consentimento.
- **Fase 3 — Operação (substitui o Cashbarber):** agenda, assinaturas e cobrança no gateway, régua de cobrança, financeiro completo, conversões para Meta e Google. Migração dos assinantes (cartões provavelmente precisam ser recadastrados).
- **Fase 4 — Equipe e relacionamento:** comissões, app do barbeiro com brief, healthscore e retenção, NPS, produtos e estoque, campanhas segmentadas.
- **Fase 5 — App Hype.**

## Documentos de referência

Se existirem, leia antes de começar os arquivos em `docs/referencias/` (exportados dos documentos de planejamento): blueprint do SuperApp, questionário de escopo respondido, catálogo de fluxos de automação no n8n e plano de CRM, tráfego e CS. Eles têm mais detalhes que este prompt. Se houver conflito entre eles, o blueprint e o questionário prevalecem; aponte o conflito.

## Etapas

1. **Entendimento.** Resuma o sistema com suas palavras, liste lacunas, contradições e riscos que você enxerga, e me faça as perguntas que bloqueiam o desenho (em lotes curtos, das mais importantes para as menos). Pare e espere.
2. **Glossário e atores.** Termos do negócio (assinante, avulso, encaixe, pote, healthscore etc.) e quem faz o quê.
3. **Mapa de processos.** Um documento por processo, com diagrama Mermaid, passos, quem executa, regras, exceções e o que o sistema registra. No mínimo:
   - lead → conversa → agendamento → visita → assinatura ou compra avulsa;
   - agendamento, remarcação, cancelamento, falta e encaixe;
   - atendimento na cadeira, brief pré-corte e registro no caixa;
   - assinatura no balcão e por link; cobrança recorrente e régua de falha; suspensão e reativação; troca de plano e cancelamento;
   - fechamento de caixa diário, conciliação e fechamento quinzenal de comissões (sistema de pote);
   - atendimento no WhatsApp com IA e passagem para humano;
   - retenção, NPS e reativação;
   - indicação e parcerias;
   - execução de POPs;
   - entrada e saída de funcionário;
   - migração do Cashbarber.
4. **Domínio e dados.** Entidades, relacionamentos e o modelo da linha do tempo de eventos, em diagrama ER Mermaid. Inclua o que precisa ser configurável e como.
5. **Máquinas de estado.** Lead, agendamento, assinatura, cobrança, conversa e cliente (saudável, atenção, risco, inativo, cancelado).
6. **Permissões.** Matriz função × entidade × ação, pensando em RLS no Supabase.
7. **Integrações.** Para cada serviço externo: eventos de entrada e saída, formato, idempotência, tentativas, falhas e o que fica no Supabase versus no n8n.
8. **Arquitetura técnica.** Como as três interfaces, o Supabase, as Edge Functions, o n8n e a Cloudflare se encaixam. Registre as decisões importantes como ADRs curtos (contexto, opções, decisão, consequências), por exemplo: escolha do gateway, outbox de eventos versus webhook do banco, limites de autonomia da IA, estratégia de migração.
9. **Riscos e LGPD.** Riscos técnicos, operacionais e legais, com mitigação.
10. **Backlog.** Épicos e histórias com critérios de aceite **só para as fases 0 e 1**, já na ordem de construção.

## Formato dos entregáveis

```
docs/
  00-contexto.md
  01-glossario-e-atores.md
  02-processos/          (um arquivo por processo)
  03-dominio-e-dados.md
  04-maquinas-de-estado.md
  05-permissoes.md
  06-integracoes.md
  07-arquitetura.md
  adr/                   (um arquivo por decisão)
  08-riscos-e-lgpd.md
  09-backlog-fases-0-e-1.md
  10-perguntas-em-aberto.md
  decisoes.md            (registro de cada decisão que eu tomar, com data)
CLAUDE.md                (regras do projeto para as próximas sessões)
```

## Regras de trabalho

- Escreva tudo em português do Brasil.
- **Não invente regra de negócio.** Quando precisar supor algo, marque como `[HIPÓTESE]` e inclua em `10-perguntas-em-aberto.md`.
- Prefira diagramas Mermaid a descrições longas de fluxos.
- Mantenha `decisoes.md` e `10-perguntas-em-aberto.md` sempre atualizados.
- Pense em simplicidade de operação: o dono quer processos claros e de baixa manutenção.
- Não avance de etapa sem minha aprovação.

Comece pela etapa 1.
