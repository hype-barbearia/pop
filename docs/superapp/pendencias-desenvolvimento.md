# Pendências do desenvolvimento (para Luis resolver)

Lista do que ficou parado porque depende de uma resposta, de uma credencial ou de um acesso que só Luis ou o dono têm. Atualizada em 08/12/2026, ao fim da primeira rodada de desenvolvimento (D-66).

## O que já está pronto no teste

| Parte | Onde | Situação |
|---|---|---|
| Banco do SuperApp | Projeto Supabase "Hype POP Teste", migrações 026 a 034 | Aplicado e testado |
| Rotinas automáticas | `hype_sa_frequente` (a cada 10 min) e `hype_sa_diaria` (9h) | Agendadas no teste |
| Telas | `js/sa.js`, `js/sa-balcao.js`, `js/sa-gestao.js` | Na branch local, testadas com `tests/smoke.js` |
| Produção | Branch `main` e banco de produção | **Nada foi alterado** |

## Precisa de Luis

| # | Pendência | Por que trava | O que fazer |
|---|---|---|---|
| 1 | Publicar no site de teste | A conta do GitHub desta máquina (`somosaponte-boop`) só tem leitura no repositório. O código está commitado e juntado na branch `teste` local, mas não subiu | Dar permissão de escrita a essa conta, ou rodar `git push origin teste` com a sua conta |
| 2 | Supabase CLI na conta errada | O CLI desta máquina está logado em outra organização. As migrações foram aplicadas pelo conector do Supabase | Nada urgente. Para usar o CLI, `supabase login` com a conta da Hype |
| 3 | Credenciais do n8n | Sem `n8n_webhook` e `n8n_segredo` em `privado.config`, os eventos ficam na fila e nenhuma mensagem sai | Cadastrar as duas chaves no banco de teste (SQL Editor) quando o n8n estiver pronto |
| 4 | WhatsApp oficial e modelos | Respostas e lembretes dependem do número aprovado e dos modelos da Meta | Seguir `06-integracoes.md` |
| 5 | Celcoin (P-20, P-27) | Sem conta e chaves do gateway, assinatura nova fica "aguardando 1º pagamento"; a gerência baixa à mão em Assinaturas → "Recebido por fora" | Responder P-20 e P-27 e passar as chaves de sandbox |
| 6 | CSVs do Cashbarber | A importação de clientes, assinaturas e histórico existe (`importar_clientes`), mas os arquivos só saem com autorização do dono | Pedir ao dono a exportação e me passar os arquivos |
| 7 | Automações desligadas | Todas as automações começam desligadas | Em Ajustes do SuperApp → Automações, ligar uma por vez depois de conferir o texto |
| 8 | Datas de pagamento da comissão (P-64) | Os parâmetros `pagamento_dia_1` e `pagamento_dia_2` usam valores provisórios | Responder P-64 |
| 9 | Massagista (H-119) | Não há massagista cadastrada; serviços só da massagista não abrem horário | Cadastrar a pessoa em Equipe e marcar "faz massagem" |
| 10 | Nomes dos papéis (D-19) | A troca de nomes dos papéis ficou para depois, para não mexer no POP no ar | Confirmar quando fazer |
| 11 | Desvio do ADR-007 | As telas foram feitas dentro do POP (ADR-011, D-66) | Só ciência |

## Achado no POP em produção (fora do SuperApp)

- A função `disparar_envio` (migração 008) tem o endereço da produção escrito no código. No banco de teste, ela chama a produção. Não foi alterada. Vale corrigir numa versão do POP, lendo o endereço de `privado.config`.

## Hipóteses novas desta rodada

H-117 (benefício de indicação), H-118 (fórmula do healthscore) e H-119 (massagista como marcação na pessoa), em [10-perguntas-em-aberto.md](10-perguntas-em-aberto.md).
