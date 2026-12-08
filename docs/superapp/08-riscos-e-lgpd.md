# Riscos e LGPD (etapa 9)

7/12/2026. Riscos técnicos, operacionais, legais e de negócio, com mitigação e responsável. Depois, como o SuperApp trata dados pessoais. Os pontos legais marcados **(conferir com advogado)** são a leitura do desenho, não parecer jurídico.

## 1. Mapa de riscos

Probabilidade (P) e impacto (I): alto, médio, baixo.

```mermaid
quadrantChart
    title Riscos por probabilidade e impacto
    x-axis Baixa probabilidade --> Alta probabilidade
    y-axis Baixo impacto --> Alto impacto
    quadrant-1 Tratar já
    quadrant-2 Plano de contingência
    quadrant-3 Acompanhar
    quadrant-4 Reduzir
    R01 Celcoin: [0.55, 0.9]
    R02 Virada: [0.5, 0.85]
    R03 POP quebrar: [0.3, 0.8]
    R04 IA errar: [0.6, 0.6]
    R05 WhatsApp: [0.4, 0.75]
    R07 Pote: [0.7, 0.75]
    R08 Dependência de Luis: [0.7, 0.8]
    R09 Adoção: [0.5, 0.6]
    R06 n8n fora: [0.5, 0.5]
    R10 Vazamento: [0.2, 0.9]
    R11 Custos: [0.4, 0.4]
    R12 Webhook perdido: [0.45, 0.5]
    R13 Importação: [0.5, 0.55]
    R14 Escopo: [0.75, 0.55]
    R15 Reassinatura: [0.45, 0.85]
    L03 Marketing sem opt-in: [0.2, 0.5]
    L04 Incidente: [0.15, 0.8]
    L05 Dado de saúde: [0.5, 0.45]
    L01 Salão-Parceiro: [0.4, 0.85]
    L02 Nota fiscal: [0.8, 0.7]
```

### Técnicos

| # | Risco | P | I | Mitigação | Quem |
|---|---|---|---|---|---|
| R01 | A API da Celcoin não faz o que o desenho supõe (assinatura recorrente, webhooks, link, Pix, assumir as assinaturas atuais) | Média | Alto | Documentação pública lida ([celcoin-api](referencias/levantamentos/celcoin-api.md)); responder P-20 e P-27 (sandbox) antes de iniciar a fase 1; chamadas pela saída de IP fixo (D-39); adaptar a régua ao que existir | Luis |
| R03 | Uma migração do SuperApp quebra o POP em uso | Baixa | Alto | Banco de teste primeiro (já é o processo), testes do POP a cada publicação, migrações pequenas e reversíveis | Luis |
| R05 | Número do WhatsApp perde qualidade ou é bloqueado (bloqueios de clientes, modelos de marketing em excesso) | Média | Alto | Limite semanal de marketing, consentimento, separação utilidade e marketing, qualidade do número no painel | Luis, dono |
| R06 | n8n fora do ar silencia lembretes e cobrança | Média | Médio | Tabela de saída (ADR-003): nada se perde; painel mostra eventos não consumidos | Luis |
| R10 | Vazamento ou acesso indevido a dados de clientes | Baixa | Alto | RLS em toda tabela, escrita por funções, barbeiro sem acesso a contato, exportação só do dono, cópia mensal protegida (D-20), registro de acessos, segredos fora do código | Luis |
| R12 | Webhook perdido gera cobrança não registrada | Média | Médio | Conciliação diária e consulta no vencimento | Sistema, gerente |

### Operacionais

| # | Risco | P | I | Mitigação | Quem |
|---|---|---|---|---|---|
| R02 | Virada do Cashbarber dá errado (agenda incompleta, assinantes sem cobrança, cobrança em dobro) | Média | Alto | Ensaio completo, critérios de virada, virada em dia 1 ou 16, Cashbarber só leitura por 30 dias (ADR-006) | Luis, gerente |
| R04 | IA responde errado, promete o que não pode ou irrita o cliente | Alta no início | Médio | Lista fechada de ações (ADR-005), interruptor geral, testes antes de ligar, amostra semanal revisada no primeiro mês | Luis |
| R07 | Regras do pote não chegam ou são complexas demais para configurar, atrasando a comissão que o time espera (D-16) | Alta | Alto | Tabela do pote e metas pedidas na fase 0 (0.1.4), com quinzenas reais calculadas à mão para conferir; se não couber em parâmetros, definição versionada montada com Luis | Dono, Luis |
| R08 | Tudo depende de Luis (desenho, código, testes, suporte) | Alta | Alto | Documentação em `docs/superapp/`, CLAUDE.md, testes automáticos, Luis fixo na barbearia como suporte (D-37) | Dono, Luis |
| R09 | Equipe não adota ou volta a controles paralelos (caderno, WhatsApp pessoal) | Média | Médio | Treino no ambiente de teste, telas do balcão rápidas, POP com checklist do caixa, números antigos desligados (4.2) | Gerente |
| R13 | Importação ruim (telefones errados, duplicados, sem data da última visita) | Média | Médio | Relatório de importação, conferência de amostra pelo dono, automações de risco desligadas nos primeiros 30 dias se faltar a última visita | Luis, dono |
| R14 | Escopo da fase 1 cresce demais (operação inteira de uma vez) | Alta | Médio | Backlog da fase 1 limitado ao que o Cashbarber faz hoje; o resto vai para as fases seguintes | Luis |

### Negócio e custo

| # | Risco | P | I | Mitigação | Quem |
|---|---|---|---|---|---|
| R11 | Custos de WhatsApp e Claude crescem sem controle (sem teto definido) | Média | Baixo | Custo estimado por envio e por conversa no painel; alerta de gasto mensal | Luis |
| R15 | Migração dos assinantes derruba a base (se houver reassinatura) | Alta | Alto | As assinaturas estão no CashPag, do Cashbarber (levantamento de 08/12/2026); depende da P-20; se precisar, campanha com prazo, incentivo e acompanhamento diário | Dono, gerente |

### Legais

| # | Risco | P | I | Mitigação | Quem |
|---|---|---|---|---|---|
| L01 | **Salão-Parceiro e vínculo de emprego.** Metas, ranking, checklists e controle de agenda dos barbeiros parceiros podem ser lidos como subordinação, o que descaracteriza a parceria. A [orientação trabalhista de 08/12/2026](referencias/levantamentos/parecer-trabalhista-2026-12.md) classifica como risco alto a grade montada pela gerente, metas por parceiro, ranking, POPs e rondas para parceiros, e mudança de percentual sem aditivo. **Risco que já existe:** o Hype POP em produção aplica aos barbeiros checklists (POP-01, 05, 06 e 09), a ronda dos 10 inegociáveis e ocorrências ([docs/CONCEITO.md](../CONCEITO.md)) | Alta | Alto | **Risco aceito pelo dono** (D-61, D-63): está tudo acordado com os barbeiros. O que reduz o risco: contrato e aditivos com fórmula do pote, ficha e percentuais; registrar no app o "ok" do barbeiro à grade e às mudanças (P-62, [ADR-010](adr/010-limites-trabalhistas-dos-parceiros.md)); revisão do advogado trabalhista de Recife antes de metas e ranking irem ao ar (P-43) | Dono |
| L02 | **A Hype não emite nota fiscal hoje** (2.7) | Alta | Alto | Decisão à parte (P-16) com o contador; o SuperApp guarda os dados para emissão quando for decidido | Dono |
| L03 | Mensagens de marketing sem consentimento | Baixa | Médio | Regra 2 do envio; consentimento registrado com versão do texto | Sistema |
| L04 | Incidente de dados sem plano de resposta | Baixa | Alto | Plano de incidente (seção 2.8) | Dono, Luis |
| L05 | Dados de saúde registrados sem querer (ex.: alergia, couro cabeludo no Head Spa) | Média | Médio | Permitido com cuidado (D-33): campo próprio e consentimento específico (H-81); campos livres com aviso; a IA não registra assunto sensível | Dono |

## 2. LGPD

### 2.1 Papéis

| Papel | Quem |
|---|---|
| Controlador | Hype Barbearia; o dono responde (8.10) |
| Canal do titular | WhatsApp e balcão (8.11). Agentes de pequeno porte podem ter regras simplificadas para o encarregado, mas precisam de um canal de atendimento ao titular **(conferir com advogado)** |
| Operadores | Supabase (banco e arquivos), Celcoin (cobrança), Meta (WhatsApp, Instagram, anúncios), Anthropic (Claude API), n8n, Cloudflare, Google |

Os operadores tratam dados em nome da Hype. Vários estão fora do Brasil: isso é transferência internacional e precisa constar no aviso de privacidade **(conferir com advogado; conferir a região do projeto Supabase de produção)**.

### 2.2 Dados e bases legais

| Dado | Para quê | Base legal proposta **(conferir com advogado)** |
|---|---|---|
| Nome, telefone, e-mail | Atender, agendar, lembrar, cobrar | Execução de contrato e procedimentos preliminares |
| CPF (só se a Celcoin exigir) | Cobrança | Execução de contrato |
| Histórico de visitas, compras, pagamentos | Operar, cobrar, comissionar, contabilizar | Execução de contrato; obrigação legal (registros fiscais) |
| Preferências, profissão, time | Atendimento personalizado e brief | Legítimo interesse, com aviso e opção de pedir exclusão |
| Origem (campanha, clique) e envio de conversões | Medir e otimizar anúncios | Legítimo interesse (H-64) |
| Mensagens de relacionamento e ofertas | Marketing | **Consentimento** (já no desenho) |
| Conversas | Atendimento e histórico | Execução de contrato e legítimo interesse |
| Nota pós-atendimento | Qualidade | Legítimo interesse |
| Dados da equipe (incluindo fotos do POP e notas dos parceiros) | Operação e obrigações | Execução de contrato; obrigação legal |

### 2.3 O que não é registrado

Pela regra do questionário (8.12), dados sensíveis ou muito pessoais não entram: saúde, religião, política, orientação sexual, dados de terceiros citados na conversa. Na prática:
- A IA não leva esses assuntos para o resumo, a ficha ou o brief.
- Campos livres de preferência mostram o aviso "não registre saúde ou assuntos pessoais".
- Mídias recebidas (fotos, áudios) ficam só na conversa, com retenção curta.

**O que "não registrar" significa para as conversas:** a mensagem que o cliente manda fica guardada como chegou, na tabela de mensagens, porque é o histórico do atendimento. A regra vale para o que o sistema produz a partir dela: ficha, preferências, resumo da IA, brief e linha do tempo nunca recebem dado sensível. O texto bruto é apagado no prazo de retenção das conversas (H-69), e quem lê conversas (atendimento, gerente, dono, sócio e consultor) tem a leitura registrada.

Exceção decidida (D-33): alergia, psoríase, doenças e condições parecidas podem ser registradas, porque importam para a segurança do cliente no corte, nos tratamentos e no Head Spa. É dado sensível, então segue a `[HIPÓTESE H-81]`: campo próprio, consentimento específico com a versão do texto, o barbeiro vê o conteúdo só no atendimento dele, do dia, cada leitura fica registrada e a IA não registra nem lê. **(conferir com advogado)**

Menores de idade são atendidos (D-34). `[HIPÓTESE H-82]`: o cadastro do menor tem o nome e o telefone do responsável, que dá o consentimento, e o menor não recebe mensagem de marketing. Dado de saúde de menor só com o consentimento do responsável. **(conferir com advogado)**

### 2.4 Retenção

| Dado | Prazo proposto | Depois |
|---|---|---|
| Cliente ativo | Enquanto houver relação | — |
| Cliente inativo ou cancelado | `{retencao_cliente_anos}` sem nenhuma interação `[HIPÓTESE H-68]`: 5 anos | Anonimização |
| Registros financeiros e fiscais | Prazo legal de guarda **(conferir com o contador)** | Ficam, ligados a "cliente removido" |
| Conteúdo das conversas e mídias | `[HIPÓTESE H-69]`: 2 anos para texto, 90 dias para mídia | Apagados; o evento resumido fica |
| Webhooks brutos | 90 dias | Apagados |
| Fotos do POP | 90 dias (já é assim) | Apagadas |
| Ex-funcionário | P-15 | Acesso cortado na hora; dados guardados pelo prazo |
| Consentimentos | Enquanto o cliente existir, mais o prazo de prova | — |

As limpezas rodam como tarefas agendadas no banco, como o POP já faz com as fotos.

### 2.5 Consentimento

- Pedido em três momentos (proposta do questionário 4.10): ao assinar, na primeira conversa com a IA e no cadastro do App Hype.
- Guarda data, canal e versão do texto aceito.
- Toda mensagem de marketing traz como sair; "SAIR" retira o consentimento na hora (S12).
- Mensagens de utilidade (confirmação, lembrete, cobrança, nota) não dependem dele.
- O texto do consentimento é o da proposta do questionário (4.10), aprovado (D-42).

### 2.6 Direitos do titular

```mermaid
flowchart LR
    P[Pedido no WhatsApp ou balcão] --> T[Tarefa para o dono S13]
    T --> V[Confirma a identidade:<br/>mensagem do mesmo telefone]
    V --> A{Tipo}
    A -- acesso ou portabilidade --> E[Exporta os dados do cliente]
    A -- correção --> C[Corrige na ficha]
    A -- exclusão --> X[Anonimiza o cliente<br/>mantém registros fiscais]
    A -- revogar consentimento --> R[Retira o consentimento]
    E & C & X & R --> F[Responde ao cliente e registra]
```

| Direito | Como o sistema atende |
|---|---|
| Confirmação e acesso | Exportação da ficha e da linha do tempo do cliente (ação do dono) |
| Correção | Edição da ficha |
| Anonimização ou eliminação | Função de anonimização (etapa 4, H-46) |
| Portabilidade | Mesma exportação, em formato aberto |
| Informação sobre compartilhamento | Aviso de privacidade lista os operadores |
| Revogação do consentimento | SAIR ou pedido à recepção |

Prazo de resposta: o desenho adota 15 dias **(conferir com advogado)**; a tarefa do dono nasce com esse prazo.

### 2.7 Aviso de privacidade

Um aviso para clientes (na landing page, no App Hype e em link na primeira mensagem) e o da equipe (já existe no POP, `privacidade_aceite`). O aviso de clientes diz: quais dados, para quê, com quem são compartilhados (operadores, inclusive fora do Brasil), por quanto tempo, como pedir acesso ou exclusão, e o uso de IA no atendimento.

### 2.8 Incidentes

| Passo | Quem |
|---|---|
| Detectar (alerta técnico, relato da equipe ou de cliente) | Luis, equipe |
| Conter: revogar chaves, bloquear acessos, corrigir a falha | Luis |
| Avaliar: quais dados, quantos titulares, risco | Luis e dono |
| Comunicar à ANPD e aos titulares quando houver risco relevante, no prazo da regulamentação **(conferir com advogado)** | Dono |
| Registrar o incidente e o que mudou | Luis |

### 2.9 Equipe e IA

- Barbeiros não veem contato de cliente nem exportam (8.8, etapa 6).
- A cópia mensal dos dados (D-20) tem dados pessoais: fica num arquivo protegido por senha, só na conta da Hype, e é apagada no fim do prazo de guarda (H-75). Assim, um dado apagado ou anonimizado no sistema some também das cópias dentro desse prazo.
- Ex-funcionário perde o acesso na hora (processo 11).
- Sócio e consultor podem ler conversas (D-12, D-13); cada leitura fica registrada.
- O cliente é informado de que é atendido por IA e pode pedir uma pessoa a qualquer momento.
- Só o necessário vai para a Claude API; telefone, CPF e pagamento não são enviados.
