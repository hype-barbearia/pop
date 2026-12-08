# Permissões (etapa 6)

7/12/2026. Quem vê e faz o quê, pensado para as regras de acesso (RLS) do Supabase. Parte do que o POP já usa em produção.

## 1. Como o POP controla acesso hoje

| Função do banco | O que responde | Quem passa hoje |
|---|---|---|
| `eu()` | Id da pessoa logada (pelo e-mail, só se ativa) | Todos da equipe |
| `sou_membro()` | É da equipe? | Todos da equipe |
| `sou_socio()` | Pode editar a configuração? | Victor (`papel = 'socio'`) |
| `sou_gestor()` | Gerencia a operação? | Sócio, gerente e quem substitui a gerente numa ausência (`substitui_gerente`) |
| `ve_tudo()` | Lê tudo? | Gestores, Robson (`socio = true`) e o DEV |
| `sou_dev()` | Acesso técnico | DEV (vira `sou_consultor()`, D-12) |

E duas práticas que continuam valendo:
- **Leitura** pelas regras de acesso de cada tabela.
- **Escrita** por funções do banco (`marcar_item`, `conferir`, `cobrar`…), que conferem quem pode fazer o quê. O app não grava direto nas tabelas.

## 2. Princípios para o SuperApp

| # | Princípio |
|---|---|
| 1 | **RLS ligado em toda tabela nova**, sem exceção. Tabela sem regra não é lida por ninguém |
| 2 | **Toda escrita passa por função do banco**, que confere permissão **e** estado (etapa 5) e grava o evento. Assim a mesma regra vale para o painel, o app do barbeiro, a IA e o n8n |
| 3 | **O barbeiro não lê tabelas de cliente.** Ele lê só funções e visões próprias (agenda do dia, brief), que devolvem os campos permitidos. RLS escolhe linhas, não colunas; esconder o telefone exige isso |
| 4 | **Integrações não usam a chave mestra no n8n.** Webhooks rodam em Edge Functions; o n8n chama funções específicas com uma credencial própria e limitada (detalhe no ADR da etapa 8) |
| 5 | **A IA age como um ator com permissões próprias**, mais estreitas que as da atendente, e cada ação dela fica registrada com `ator_tipo = 'ia'` |
| 6 | **Ações sensíveis exigem motivo** e ficam registradas (seção 6) |
| 7 | **Exportar é uma ação**, com permissão e registro, não um efeito colateral de ler |

## 3. Funções no banco

```mermaid
flowchart TD
    D[dono<br/>Victor] --> G[gestor]
    GE[gerente<br/>Jessica] --> G
    SUB[atendente substituindo a gerente] -. só no POP .-> G
    G --> VT[ve_tudo]
    S[marca sócio<br/>Robson, que é barbeiro] --> VT
    S -. também .-> B
    C[consultor<br/>Luis, antigo DEV] --> VT
    A[atendente] --> AT[atendimento]
    GE --> AT
    B[barbeiro] --> BB[app do barbeiro]
    CL[cliente<br/>App Hype, fase 5] --> PR[só os próprios dados]
```

| `papel` | Quem | Hoje no POP | Mudança |
|---|---|---|---|
| `dono` | Victor (CEO) | `papel = 'socio'` | Novo valor; `sou_socio()` passa a se chamar `sou_dono()` |
| marca `socio` (não é papel) | Robson | `papel = 'barbeiro'` e `socio = true` (conferir, 0.2.3) | Continua marca (D-19): ele trabalha como barbeiro, com as regras dos colegas, e a marca dá leitura de tudo, sem alterar (D-03) |
| `consultor` | Luis (conta `sistemas@`) | `dev` | O papel `dev` passa a se chamar `consultor` (D-12): lê tudo, inclusive conversas; ver como e diagnóstico; não opera |
| `gerente` | Jessica | `gerente` | Igual |
| `atendente` | 2 pessoas | `atendente` | Igual |
| `barbeiro` | 5 parceiros | `barbeiro` | Igual |
| `cliente` | clientes no App Hype | — | Novo na fase 5, com login separado do da equipe (por telefone) `[HIPÓTESE H-53]` |

Funções de acesso novas ou alteradas:

| Função | Verdadeira para |
|---|---|
| `sou_dono()` | dono |
| `sou_gestor()` | dono e gerente; no POP também quem substitui a gerente |
| `ve_tudo()` | gestores, quem tem a marca de sócio, consultor |
| `sou_atendimento()` | gerente e atendentes (opera caixa, agenda, conversas) |
| `no_plantao()` | quem está de plantão na caixa de entrada agora (D-04) |
| `sou_barbeiro()` | barbeiro |
| `cliente_eu()` | id do cliente logado no App Hype (fase 5) |

A substituição da gerente (`substitui_gerente`) continua valendo para o POP. No SuperApp, a atendente que substitui a gerente **não** ganha os poderes de gerente sobre assinatura, caixa e financeiro: só registra os pedidos (P-21) `[HIPÓTESE H-54]`.

## 4. Matriz função × entidade × ação

Legenda: **L** lê · **C** cria · **A** altera · **X** cancela, estorna ou desativa · **E** exporta · **p** parcial (ver nota) · — nada.

A coluna **Sócio** é o que a marca de sócio dá, somada à função da pessoa. Robson é barbeiro com a marca (D-19): no app do barbeiro vale a coluna Barbeiro; no painel, lê tudo.

### Clientes e jornada

| Entidade | Dono | Sócio | Consultor | Gerente | Atendente | Barbeiro | IA | Cliente (fase 5) |
|---|---|---|---|---|---|---|---|---|
| Clientes (dados de contato) | L C A X E | L | L | L C A | L C A | — | L C Ap¹ | Lp Ap² |
| Clientes (preferências, profissão) | L A | L | L | L A | L A | Lp³ Ap⁴ | L | L |
| Linha do tempo | L | L | L | L | L | Lp⁵ | Lp | Lp⁶ |
| Consentimento | L | L | L | L | L C | — | C | L A |
| Unir clientes duplicados | X | — | — | X | — | — | — | — |
| Anonimizar (LGPD) | X | — | — | — | — | — | — | — |

1. A IA atualiza nome e e-mail informados pelo cliente; não muda telefone.
2. O cliente vê e corrige os próprios dados.
3. Só pela função do brief: nome, assinante ativo ou avulso, tempo de casa, visitas, preferências, profissão, campos marcados "aparece no brief". Nunca telefone, e-mail, CPF ou pagamento (6.8, 8.8).
4. Se a P-13 permitir que o barbeiro registre preferências.
5. Só eventos marcados como visíveis ao barbeiro, e só dos clientes da agenda dele.
6. Histórico de visitas, compras e benefícios.

### Catálogo e configuração

| Entidade | Dono | Sócio | Consultor | Gerente | Atendente | Barbeiro | IA | Cliente |
|---|---|---|---|---|---|---|---|---|
| Serviços, planos, produtos (preço) | L C A X | L | L | L | L | Lp⁷ | L | Lp⁷ |
| Descontos, ofertas, parcerias | L C A X | L | L | L | L | Lp⁸ | L | — |
| Parâmetros, listas, textos, fluxos | L C A | L | L | Lp⁹ | — | — | — | — |
| Regras do pote | L C A | L | L | L | — | — | — | — |
| Histórico de alterações | L | L | L | L | — | — | — | — |

7. Catálogo para consulta (sem custo de produto).
8. Ofertas para consulta na cadeira (6.11).
9. A gerente edita só as listas operacionais (motivos, categorias de despesa) `[HIPÓTESE H-55]`.

### Agenda e atendimento

| Entidade | Dono | Sócio | Consultor | Gerente | Atendente | Barbeiro | IA | Cliente |
|---|---|---|---|---|---|---|---|---|
| Grade semanal | L A | L | L | L C A | L | Lp¹⁰ | L | — |
| Agendamentos | L C A X | L | L | L C A X | L C A X | Lp¹¹ | L C A X¹² | Lp C A X¹² |
| Check-in, falta, encaixe | L C | L | L | L C | L C | — | — | — |
| Plantão da caixa de entrada | L A | L | — | L C A | L | — | L | — |

10. A própria grade.
11. A própria agenda, com o nome do cliente e o serviço.
12. Dentro das regras (7 dias, 1 hora, limites do plano); fora delas, só recepção.

### Caixa, assinaturas e financeiro

| Entidade | Dono | Sócio | Consultor | Gerente | Atendente | Barbeiro | IA | Cliente |
|---|---|---|---|---|---|---|---|---|
| Comandas e pagamentos | L X | L | L | L C A X | L C A¹³ | Cp³⁰ | — | Lp¹⁴ |
| Desconto fora do catálogo | C | — | — | C | — | — | — | — |
| Caixa do dia (fechar) | L | L | L | L A | L C | — | — | — |
| Caixa do dia (conferir, reabrir) | L A | L | L | L A | — | — | — | — |
| Estoque (ajuste manual) | L A | L | L | L A | L | — | — | — |
| Estoque (contagem) | L A | L | L | L C A | L C³¹ | — | — | — |
| Assinaturas (criar, link) | L C | L | L | L C | L C | — | C¹⁵ | C |
| Assinaturas (trocar, pausar, cancelar) | L A X | L | L | L A X | L¹⁶ | — | —¹⁶ | —¹⁶ |
| Cobranças e régua | L | L | L | L A X¹⁷ | L | — | — | Lp¹⁴ |
| Contas a pagar e a receber | L C A X | L | L | L C A X | — | — | — | — |
| Conciliação e divergências | L A | L | L | L A | — | — | — | — |
| Relatórios financeiros e DRE | L E | L E | L E | L E | — | — | — | — |

13. A atendente não estorna nem cancela comanda fechada.
14. Os próprios pagamentos e mensalidades.
15. A IA só envia o link de assinatura.
16. Atendente, IA e cliente só **pedem**; a tarefa vai para a gerente.
17. Estorno.

### Comissões e equipe

| Entidade | Dono | Sócio | Consultor | Gerente | Atendente | Barbeiro | IA | Cliente |
|---|---|---|---|---|---|---|---|---|
| Fechamento quinzenal | L A¹⁸ | L | L | L A¹⁹ | — | Lp²⁰ | — | — |
| Ajuste de comissão | C | — | — | C | — | — | — | — |
| Ranking e metas | L A | L | L | L | — | Lp²¹ | — | — |
| Nota do parceiro (já existe) | L A | L | L | L A | — | Lp C²⁰ | — | — |
| Pessoas, funções e acessos | L C A X | L | L | Lp | — | Lp²² | — | — |

18. Aprova.
19. Confere.
20. Só a própria.
21. O próprio desempenho detalhado e o ranking de todos (posição e indicador, sem o valor da comissão dos colegas) `[HIPÓTESE H-56]`.
22. O próprio perfil (já existe no POP).

### Vendas, conversas e CS

| Entidade | Dono | Sócio | Consultor | Gerente | Atendente | Barbeiro | IA | Cliente |
|---|---|---|---|---|---|---|---|---|
| Oportunidades e funis | L C A X | L | L | L C A X | L C A X | — | L C A | — |
| Campanhas e gasto de mídia | L | L | L | L | — | — | — | — |
| Indicações e benefícios | L A | L | L | L A | L A²³ | — | L | Lp²⁴ |
| Conversas e mensagens | L | L²⁵ | L²⁵ | L C A | L C A²⁶ | — | L C | — |
| Envios automáticos e fila de erros | L | L | L | L A | — | — | — | — |
| Tarefas | L A | L | L | L A | Lp A²⁷ | — | C | — |
| Notas (NPS) | L | L | L | L | L | Lp²⁸ | C | C |
| Healthscore e situação | L | L | L | L | L | —²⁹ | — | — |

23. Aplica o benefício no caixa.
24. Os próprios indicados e benefícios.
25. Sócio e consultor leem as conversas (D-12, D-13), sem responder. A leitura fica registrada, porque conversa é o dado mais pessoal do sistema.
26. A atendente lê todas as conversas, para poder assumir o plantão.
27. As próprias tarefas e as do plantão.
28. As próprias notas, sem o nome do cliente `[HIPÓTESE H-58]`.
29. Depende da P-12.
30. Só no próprio atendimento em andamento: registra os serviços que fez e os produtos que o cliente quer levar (D-18). Não vê pagamento, não dá desconto, não fecha.
31. A atendente lança a contagem; a gerente aprova, e só então as diferenças viram ajuste de estoque `[HIPÓTESE H-74]`.

### POP

Continua como hoje. A única mudança é a troca de `sou_socio()` por `sou_dono()` nas regras de edição.

## 5. Regras especiais do barbeiro

- Não lê `clientes`, `conversas`, `mensagens`, `assinaturas`, `cobrancas`, `pagamentos` nem `comandas`. Tudo o que vê passa por funções: `minha_agenda(dia)`, `brief(agendamento)`, `minha_quinzena()`, `meu_ranking()`, `ofertas_vigentes()`. O que grava também: `registrar_atendimento(agendamento, itens)` (D-18).
- Robson é barbeiro com a marca de sócio (D-19): no app do barbeiro tem as mesmas regras dos colegas; a leitura ampla vem só pelo painel, e a leitura de conversas fica registrada.
- `brief` só responde para agendamentos dele, do dia, e a partir de `{brief_antecedencia_min}` (10) antes do horário `[HIPÓTESE H-59]`.
- Nenhuma função do barbeiro devolve lista de clientes, então não há o que exportar (8.8).

## 6. Ações sensíveis

Exigem motivo, ficam registradas com quem fez e aparecem num relatório para o dono.

| Ação | Quem pode |
|---|---|
| Desconto fora do catálogo | Gerente, dono |
| Estorno ou cancelamento de comanda fechada | Gerente, dono |
| Reabrir caixa conferido | Gerente, dono |
| Ajuste de estoque | Gerente, dono |
| Ajuste de comissão | Gerente, dono |
| Cancelar, pausar ou trocar plano | Gerente, dono |
| Remarcar ou cancelar fora do prazo | Recepção |
| Unir clientes | Gerente, dono |
| Exportar clientes ou relatórios com dados pessoais | Dono `[HIPÓTESE H-60]` |
| Anonimizar cliente (LGPD) | Dono |
| Mudar função ou desativar pessoa | Dono |

## 7. Atores técnicos

| Ator | Como acessa | O que pode |
|---|---|---|
| Edge Functions de webhook (WhatsApp, Instagram, Celcoin) | Chave de serviço, dentro do Supabase | Gravar webhook recebido e chamar as funções de cada evento |
| IA de atendimento | Edge Function, com as permissões do ator IA | As ações da seção 4, coluna IA |
| n8n | Credencial própria, só funções liberadas para ele | Ler filas e varreduras, registrar envios, gravar gasto de mídia |
| Tarefas agendadas do banco (`pg_cron`, já usado no POP) | Dentro do banco | Recalcular situação, gerar cobranças previstas, fechar quinzena |

O desenho fino (credenciais, segredos, rotação) é a etapa 7 e o ADR correspondente da etapa 8.
