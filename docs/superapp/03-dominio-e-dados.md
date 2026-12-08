# Domínio e dados (etapa 4)

7/12/2026. Modelo lógico do núcleo de dados: entidades, relações, linha do tempo e configuração. Não é a migração: nomes e campos mostram a intenção, e os tipos finais saem na hora de desenvolver. Os nomes seguem o padrão do banco do POP (português, `snake_case`).

## 1. Princípios

| # | Princípio | Por quê |
|---|---|---|
| 1 | **Um banco só**, o do POP (D-01). As tabelas do POP continuam; as novas se ligam a elas | Equipe, folgas, ausências, dias fechados e notas já existem |
| 2 | **Estado em tabelas, história em eventos.** Cada entidade guarda o estado atual (o agendamento está "confirmado"); a tabela `eventos` guarda o que aconteceu, em ordem | Consultas rápidas para a operação e uma linha do tempo única para jornada, CS, brief e automações |
| 3 | **Estado e evento são gravados juntos**, pela mesma função do banco, na mesma transação | Nunca existe um agendamento sem o evento, nem o contrário |
| 4 | **Origem em colunas** (canal, campanha, criativo, parceria, indicador), para os relatórios de custo por canal filtrarem direto; identificadores técnicos de clique num campo de detalhe (D-17). A campanha pode ficar vazia no cadastro e ser ligada depois, quando a busca diária da Meta e do Google trouxer a campanha | Relatórios simples e origem completa |
| 5 | **Telefone é a chave do cliente**, normalizado no formato internacional (+55…) e único | Decisão de base do blueprint; é o que liga WhatsApp, Celcoin, balcão e importação |
| 6 | **Nada é apagado** na operação: registros são cancelados, desativados ou arquivados | Histórico, comissão e auditoria. A exclusão real só acontece por pedido LGPD ou por prazo de retenção |
| 7 | **Preço e regra ficam gravados no momento do uso.** O item da comanda guarda o preço cobrado; o fechamento guarda a versão do pote usada | Mudar o catálogo amanhã não muda o passado |
| 8 | **Valores em `numeric(12,2)`**, datas em `timestamptz`, fuso `America/Recife` | Mesmo padrão do POP (`nf_valores`, `documentos_fiscais`) |
| 9 | **Configuração é dado**, editado no painel, com registro de quem mudou | O dono configura tudo sem desenvolvedor (blueprint) |

## 2. Mapa de áreas

```mermaid
flowchart LR
    subgraph Núcleo
        CLI[Clientes]
        EV[Eventos<br/>linha do tempo]
        EQ[Equipe<br/>pessoas do POP]
    end
    CAT[Catálogo] --> AG[Agenda]
    CAT --> CX[Caixa]
    CAT --> AS[Assinaturas e cobrança]
    AG --> CX
    AS --> FIN[Financeiro]
    CX --> FIN
    CX --> COM[Comissões]
    AS --> COM
    COM --> NF[Notas do parceiro<br/>já existe]
    VEN[Vendas e marketing] --> CLI
    CON[Conversas e envios] --> CLI
    CS[CS e tarefas] --> CLI
    POP[POP<br/>já existe] --> EQ
    CLI --- EV
    AG -.-> EV
    CX -.-> EV
    AS -.-> EV
    CON -.-> EV
    VEN -.-> EV
    CS -.-> EV
```

| Área | Tabelas novas | Tabelas do POP reaproveitadas |
|---|---|---|
| Núcleo | `clientes`, `consentimentos`, `eventos` | `pessoas` |
| Catálogo | `servicos`, `planos`, `plano_limites`, `produtos`, `descontos`, `ofertas`, `parcerias` | — |
| Agenda | `grades`, `grade_periodos`, `agendamentos`, `agendamento_servicos`, `plantoes` | `ausencias`, `dias_fechados` |
| Caixa | `caixas_dia`, `comandas`, `comanda_itens`, `pagamentos`, `movimentos_estoque` | — |
| Assinaturas | `assinaturas`, `cobrancas`, `tentativas_cobranca`, `links_pagamento` | — |
| Financeiro | `categorias`, `contas`, `lancamentos`, `divergencias` | — |
| Comissões | `quinzenas`, `regras_pote`, `comissoes`, `ajustes_comissao` | `nf_valores`, `documentos_fiscais` |
| Vendas e marketing | `funis`, `funil_etapas`, `oportunidades`, `campanhas`, `gastos_diarios`, `conversoes_enviadas`, `indicacoes`, `beneficios` | — |
| Conversas | `conversas`, `mensagens`, `envios`, `modelos_mensagem` | `notificacoes` (push da equipe) |
| CS | `tarefas`, `notas`, `healthscores`, `eventos_casa`, `presencas` | `ocorrencias` |
| Configuração | `parametros`, `listas`, `campos_cliente`, `fluxos`, `alteracoes_config` | `regras`, `config_textos` |
| Técnica | `webhooks_recebidos`, `importacoes` | `erros_app` |

## 3. Diagramas ER

Só os campos que explicam a relação ou a regra. `pessoas` é a tabela do POP.

### 3.1 Núcleo, catálogo e agenda

```mermaid
erDiagram
    clientes ||--o{ eventos : "linha do tempo"
    clientes ||--o{ consentimentos : aceita
    clientes }o--o| pessoas : "barbeiro preferido"
    clientes }o--o| clientes : "indicado por"
    clientes }o--o| parcerias : "origem"
    clientes ||--o{ agendamentos : marca
    pessoas ||--o{ agendamentos : atende
    agendamentos ||--|{ agendamento_servicos : inclui
    servicos ||--o{ agendamento_servicos : ""
    pessoas ||--o{ grades : "semana"
    grades ||--|{ grade_periodos : "turnos e intervalos"
    pessoas ||--o{ plantoes : "escala da caixa de entrada"
    planos ||--o{ plano_limites : define
    servicos ||--o{ plano_limites : ""
    parcerias }o--o| descontos : aplica
    ofertas }o--o| descontos : usa

    clientes {
        uuid id PK
        text telefone UK "+55..."
        text nome
        text email
        text cpf "se a Celcoin exigir"
        date nascimento
        text profissao
        text instagram_id
        text barbeiro_preferido_id FK
        text situacao "lead, saudavel, atencao, risco, inativo, cancelado"
        smallint healthscore
        text origem_canal "whatsapp, instagram, landing, balcao..."
        uuid origem_campanha_id FK
        text origem_criativo
        uuid parceria_id FK
        uuid indicador_id FK
        jsonb origem_detalhe "utm, gclid, clique de anuncio, cupom"
        jsonb preferencias "campos editáveis"
        text importado_de
    }
    consentimentos {
        uuid cliente_id FK
        text tipo "marketing"
        bool aceito
        text canal
        int texto_versao
        timestamptz em
    }
    agendamentos {
        uuid id PK
        uuid cliente_id FK
        text barbeiro_id FK
        timestamptz inicio
        timestamptz fim
        text tipo "normal, encaixe"
        text status
        text canal "balcao, ia, app"
        uuid recurso_id FK "sala ou maca do SPA (H-91)"
        text criado_por
    }
    servicos {
        uuid id PK
        text nome
        text grupo
        int duracao_min
        numeric preco "mínimo, se preco_variavel"
        bool preco_variavel "a partir de (H-84)"
        int fichas_pote "0 se não gera"
        bool ativo
    }
    planos {
        uuid id PK
        text nome "Essential ou Infinity + cobertura"
        numeric preco
        int[] dias_semana "Essential: seg a qua"
        numeric desconto_fora_dos_dias_pct "Essential: 50"
        numeric desconto_extras_pct "10"
        text celcoin_plano_id
        bool ativo
    }
    plano_limites {
        uuid plano_id FK
        uuid servico_id FK
        int teto_por_ciclo "vazio: hoje não há teto (D-44)"
    }
    produtos {
        uuid id PK
        text nome
        numeric preco
        numeric custo
        int estoque
        int estoque_minimo
        int duracao_uso_dias
    }
    grades {
        text pessoa_id FK
        date semana
        timestamptz publicada_em
    }
```

### 3.2 Caixa, assinaturas, financeiro e comissões

```mermaid
erDiagram
    caixas_dia ||--o{ comandas : contém
    comandas ||--|{ comanda_itens : tem
    comandas ||--o{ pagamentos : recebe
    comandas }o--o| agendamentos : "fecha"
    comandas }o--o| clientes : ""
    comanda_itens }o--o| servicos : ""
    comanda_itens }o--o| produtos : ""
    comanda_itens }o--o| pessoas : "barbeiro que fez"
    comanda_itens }o--o| assinaturas : "coberto pelo plano"
    produtos ||--o{ movimentos_estoque : ""
    clientes ||--o{ assinaturas : assina
    planos ||--o{ assinaturas : ""
    assinaturas ||--o{ cobrancas : "uma por mês"
    cobrancas ||--o{ tentativas_cobranca : ""
    assinaturas ||--o{ links_pagamento : ""
    pagamentos ||--o| lancamentos : gera
    cobrancas ||--o| lancamentos : gera
    contas ||--o| lancamentos : gera
    categorias ||--o{ lancamentos : ""
    quinzenas ||--o{ comissoes : ""
    regras_pote ||--o{ quinzenas : "versão usada"
    pessoas ||--o{ comissoes : recebe
    comissoes ||--o{ ajustes_comissao : ""
    comissoes ||--|| nf_valores : "valor da nota (D-08)"

    comandas {
        uuid id PK
        date caixa_data FK
        text status "aberta, fechada, pendente, estornada"
        numeric total
    }
    comanda_itens {
        text tipo "servico, produto, mensalidade"
        text barbeiro_id FK
        numeric preco_tabela
        numeric desconto
        numeric valor_cobrado
        bool coberto_plano
    }
    pagamentos {
        text meio "cartao, pix, dinheiro, celcoin"
        numeric valor
        text recebido_por FK
        text id_externo
    }
    caixas_dia {
        date data PK
        text status "aberto, fechado, conferido"
        jsonb esperado "por meio"
        jsonb contado "por meio"
        text justificativa
    }
    assinaturas {
        uuid id PK
        text status "pendente, ativa, em_falha, suspensa, pausada, cancelada, expirada"
        date data_adesao
        smallint dia_cobranca
        text celcoin_id
        text motivo_cancelamento
        date pausa_ate
    }
    cobrancas {
        date referencia
        numeric valor
        text status
        smallint tentativas
        text celcoin_id UK
    }
    contas {
        text tipo "pagar, receber"
        numeric valor
        date vencimento
        date pago_em
    }
    quinzenas {
        date inicio PK "dia 1 ou 16"
        text status "calculada, conferida, aprovada, publicada"
        int regra_pote_versao FK
    }
    regras_pote {
        int versao PK
        numeric percentual_pote "35"
        jsonb comissao_diferenciada "pontos por barbeiro"
        jsonb avulsos_produtos "35% serviços, 15% produtos (D-49); bônus depois"
        text periodo "pote mensal, avulsos quinzenais (D-38)"
        date vigente_desde
    }
    comissoes {
        text pessoa_id FK
        numeric valor
        jsonb detalhe
    }
```

### 3.3 Vendas, conversas e CS

```mermaid
erDiagram
    funis ||--|{ funil_etapas : ""
    clientes ||--o{ oportunidades : ""
    funis ||--o{ oportunidades : ""
    funil_etapas ||--o{ oportunidades : "etapa atual"
    campanhas ||--o{ gastos_diarios : ""
    campanhas ||--o{ clientes : "origem"
    clientes ||--o{ conversoes_enviadas : ""
    clientes ||--o{ indicacoes : "indicador"
    indicacoes ||--o{ beneficios : libera
    ofertas ||--o{ beneficios : ""
    clientes ||--o{ conversas : ""
    conversas ||--|{ mensagens : ""
    pessoas ||--o{ conversas : "responsável"
    clientes ||--o{ envios : recebe
    modelos_mensagem ||--o{ envios : ""
    clientes ||--o{ tarefas : sobre
    pessoas ||--o{ tarefas : "responsável"
    comandas ||--o| notas : avaliada
    clientes ||--o{ healthscores : "um por mês"
    eventos_casa ||--o{ presencas : ""
    clientes ||--o{ presencas : ""

    oportunidades {
        uuid id PK
        text etapa
        text responsavel_id FK
        text motivo_perda
        text conversao "assinatura, avulso"
        numeric valor
    }
    conversas {
        uuid id PK
        text canal "whatsapp, instagram"
        text estado "ia, aguardando_humano, humano, encerrada"
        text responsavel_id FK
        timestamptz ultima_msg_cliente "janela de 24 h"
        text motivo_passagem
    }
    mensagens {
        text direcao "entrada, saida"
        text autor "cliente, ia, pessoa, automacao"
        text tipo "texto, midia, modelo"
        text status "enviada, entregue, lida, falhou"
        text id_externo UK
    }
    envios {
        text chave UK "fluxo + cliente + referência"
        text fluxo "C4, F2, S1..."
        text categoria "utilidade, marketing"
        text status "agendado, enviado, retido, falhou"
        timestamptz agendado_para
        numeric custo_estimado
    }
    tarefas {
        text tipo "risco, nota_baixa, cobranca, troca_plano, cancelamento, lgpd, ligar"
        text responsavel_funcao "gerente, plantao, dono"
        timestamptz prazo
        text status
        text resultado
    }
    notas {
        smallint nota "0 a 10"
        text comentario
        text barbeiro_id FK
    }
```

## 4. Linha do tempo

A tabela `eventos` é o coração do núcleo. Tudo o que acontece com um cliente entra nela, e é dela que saem a ficha, o brief, o healthscore e os gatilhos das automações.

```mermaid
erDiagram
    eventos {
        bigint id PK
        uuid cliente_id FK "nulo para eventos sem cliente"
        text tipo "agendamento.criado, pagamento.aprovado..."
        timestamptz ocorrido_em "quando aconteceu"
        timestamptz registrado_em "quando entrou no banco"
        text ator_tipo "cliente, pessoa, ia, sistema, integracao"
        text ator_id
        text ref_tabela "agendamentos, cobrancas..."
        uuid ref_id
        jsonb dados "resumo do fato"
        text visivel_barbeiro "sim ou nao"
        text chave UK "idempotência"
    }
```

Regras:
- **Só se acrescenta.** Evento não é editado nem apagado. Correção vira um novo evento (ex.: `comanda.estornada`).
- **`ocorrido_em` e `registrado_em` separados**, porque o lançamento feito depois de uma queda do sistema (H-13) ou a importação do Cashbarber registram fatos do passado.
- **`chave` única** evita evento duplicado quando um webhook chega duas vezes.
- **`visivel_barbeiro`** marca o que pode aparecer no brief. Pagamento, cobrança, telefone e conversa nunca são visíveis (questionário 6.8 e 8.8).
- **Dados sensíveis não entram** em `dados` (8.12).
- Eventos sem cliente (grade publicada, caixa fechado, quinzena aprovada) ficam na mesma tabela com `cliente_id` nulo, ou em tabelas próprias. A escolha sai no ADR de eventos (etapa 8).
- O mesmo registro serve de fila para o n8n (outbox) ou não. Isso também é ADR da etapa 8 (pendência do documento de fluxos).

Tipos de evento por área (lista inicial, nomes `area.fato`):

| Área | Tipos |
|---|---|
| Cliente | `cliente.criado`, `cliente.unido`, `cliente.atualizado`, `consentimento.aceito`, `consentimento.retirado`, `situacao.mudou` |
| Agenda | `agendamento.criado`, `.remarcado`, `.cancelado`, `.confirmado`, `checkin`, `falta`, `encaixe` |
| Caixa | `atendimento.concluido`, `compra`, `pagamento.balcao`, `comanda.estornada` |
| Assinatura | `assinatura.criada`, `.ativada`, `.falhou`, `.suspensa`, `.reativada`, `.trocada`, `.pausada`, `.cancelada`, `cancelamento.pedido`, `retencao.aceita` |
| Cobrança | `cobranca.aprovada`, `cobranca.falhou`, `link.aberto`, `link.pago` |
| Vendas | `oportunidade.aberta`, `.etapa`, `.perdida`, `conversao`, `indicacao.feita`, `beneficio.liberado`, `beneficio.usado` |
| Conversa | `mensagem.recebida`, `mensagem.enviada`, `conversa.passada`, `conversa.assumida`, `conversa.encerrada`, `envio.automatico` |
| CS | `nota.recebida`, `tarefa.criada`, `tarefa.concluida`, `healthscore.mudou`, `evento_casa.presenca` |

Volume esperado: cerca de 1.300 atendimentos por mês geram, com mensagens e cobranças, algo como 20 a 40 mil eventos por mês. É pouco para o Postgres do Supabase; um índice por `(cliente_id, ocorrido_em)` atende a ficha e o brief.

## 5. Estados que ficam nas entidades

As máquinas de estado completas são a etapa 5. Aqui, só onde cada estado mora:

| Entidade | Campo | Valores |
|---|---|---|
| Cliente | `situacao` | lead, saudável, atenção, risco, inativo, cancelado (regra na P-07) |
| Oportunidade | `etapa` | etapas configuráveis do funil, mais "convertido" e "perdido" |
| Agendamento | `status` | marcado, confirmado, em atendimento, concluído, faltou, cancelado |
| Assinatura | `status` | pendente, ativa, em falha, suspensa, pausada, cancelada, expirada |
| Cobrança | `status` | prevista, aprovada, falhou, perdida, cancelada, estornada |
| Conversa | `estado` | IA, aguardando humano, humano, encerrada |
| Comanda | `status` | aberta, fechada, pendente, estornada |
| Caixa do dia | `status` | aberto, fechado, conferido |
| Quinzena | `status` | calculada, conferida, aprovada, publicada |

## 6. O que é configurável e como

O dono configura tudo pelo painel (blueprint). Para o sistema continuar simples, existem só cinco formas de configuração:

| Forma | Onde fica | Exemplos | Quem edita |
|---|---|---|---|
| **Catálogo** | Tabelas próprias | Serviços, planos e limites, produtos, descontos, ofertas, parcerias, benefícios de indicação | Dono |
| **Parâmetros** | `parametros` (chave, valor, tipo, mínimo, máximo, módulo) | Prazos de risco, antecedência da agenda, janela de envio, limite semanal, prazo de resposta humana, tolerância de atraso | Dono |
| **Listas** | `listas` (tipo, valor, ordem, ativo) | Motivos de perda, de cancelamento e de passagem; categorias de despesa; meios de pagamento; canais de origem | Dono e gerente |
| **Textos e modelos** | `config_textos` (já existe) e `modelos_mensagem` | Mensagens das automações, texto de consentimento, modelos aprovados pela Meta | Dono; Luis submete à Meta |
| **Liga e desliga** | `fluxos` (código, ligado) | Cada fluxo M, C, F, S do n8n | Dono |

Regras:
- **Configura-se valor, não lógica.** Ninguém escreve fórmula no painel. O pote cabe em parâmetros (D-22): percentual, fichas por serviço, comissão diferenciada por barbeiro e período, numa regra versionada em `regras_pote`.
- **Toda alteração é registrada** em `alteracoes_config` (o quê, antes, depois, quem, quando).
- **Campos editáveis da ficha** (6.6, 6.7): o dono cria o campo em `campos_cliente` (nome, tipo, se aparece no brief), e o valor fica em `clientes.preferencias`.
- **Preço novo vale para o futuro.** Itens de comanda, assinaturas e comissões já gravados mantêm o valor da época.
- `parametros` é novo e não reaproveita `regras` do POP, porque `regras` tem uma coluna por parâmetro e exige migração a cada parâmetro novo `[HIPÓTESE H-45]`. As regras do POP podem migrar para `parametros` depois.

## 7. Equipe: o que muda em `pessoas`

| Hoje | No SuperApp |
|---|---|
| `papel`: socio, gerente, barbeiro, atendente, dev; `socio` booleano | Cinco funções (D-12, D-19): dono, consultor (o antigo dev), gerente, atendente, barbeiro. `socio` continua booleano: a marca que dá leitura de tudo (Robson, que é barbeiro). Victor passa a dono |
| `parceiro` booleano | Mais dados do parceiro: CNPJ do MEI, contrato anexado, data de início e de saída |
| `ativo` | Continua; saída de funcionário desativa (processo 11) |
| `folga`, `ausencias` | Passam a valer para agenda e plantão |

O detalhe de acesso por função é a etapa 6.

## 8. Integrações: o que fica guardado

| Tabela | Para quê |
|---|---|
| `webhooks_recebidos` | Todo webhook (WhatsApp, Instagram, Celcoin) é gravado com o id externo antes de ser processado. Repetido é ignorado |
| `importacoes` | Lotes de importação do Cashbarber: arquivo, contagens, rejeitados |
| `conversoes_enviadas` | O que foi mandado a Meta e Google, com a resposta |
| `gastos_diarios` | Gasto, cliques e resultados por campanha e dia |

O detalhe por serviço é a etapa 7.

## 9. Retenção e LGPD no modelo

- O cliente pode ser anonimizado: nome, telefone, e-mail, CPF e preferências são apagados, e os registros financeiros ficam com "cliente removido" (obrigação contábil) `[HIPÓTESE H-46]`.
- Mensagens e mídias de conversa têm prazo de retenção configurável (P-15).
- O consentimento guarda a versão do texto aceito.
- O detalhe é a etapa 9.
