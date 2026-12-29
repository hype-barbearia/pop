# Banco de dados (Supabase)

Dois ambientes ativos: **Hype Barbearia** (`fwecscsvfxocgjspdsis`, produção) e **Homologação** (`dqnvftaagtmnqmtzqdcx`, branch `dev`). Toda migração nova roda primeiro na homologação e, depois de aprovada, na produção. A homologação parte do esquema de produção com cadastros fictícios, tarefas agendadas desativadas e um segredo próprio para a Edge Function. Segredos e chaves privadas ficam em `privado.config`, fora do repositório.

## Como o banco está organizado

| Grupo | Tabelas |
|---|---|
| Pessoas e acesso | `pessoas` (com `vinculo`), `ausencias`, `privacidade_aceite`, `push_inscricoes`, `dev_acessos`, `recursos` |
| POPs | `pops`, `pop_versoes`, `pop_leituras` |
| Rotina (o que deve acontecer) | `rotinas`, `rotina_janelas`, `rotina_itens`, `rotina_agendamentos`, `rodizio_escala`, `lembretes`, `regras`, `dias_fechados` |
| Operação (o que aconteceu) | `execucoes`, `execucao_itens`, `cobrancas`, `lembretes_feitos`, `ocorrencias`, `ocorrencia_acoes`, `reposicao`, `resumos`, `fotos_estacao` (só a data, sem horário) |
| Notas fiscais | `nf_valores`, `documentos_fiscais` |
| Cultura | `cultura_padroes`, `cultura_registros` (desvio ou destaque por pessoa da equipe CLT; a gestão vê todos, cada pessoa vê os seus) |
| Textos e técnica | `config_textos`, `definicoes`, `notificacoes`, `erros_app` |

- **Leitura:** regras de acesso (RLS) com as funções `eu()`, `sou_membro()`, `sou_socio()`, `sou_gestor()`, `ve_tudo()` e `sou_dev()`. Desde a 023 elas aparecem como `(select sou_socio())`: o resultado é o mesmo, mas o banco calcula uma vez por consulta e não uma vez por linha.
- **Escrita:** a equipe grava só por funções do banco (`marcar_item`, `concluir`, `conferir`, `cobrar`, `lembrar_nf`...), que conferem quem pode fazer o quê. Edição direta de tabela só para o sócio que edita (políticas `socio_insere`, `socio_altera`, `socio_apaga`).

- **Vínculo:** só a equipe CLT recebe rotina; sócio, só reunião (`pode_receber_rotina`, aplicada por gatilho em `execucoes`). O que era de parceiro fica gravado com `acompanha = false` (execuções) ou `historico_parceiro` (ocorrências) e não é lido pelo app. Ação que saiu do app volta com o código `HP001`. Turnos e responsáveis antigos ficam em `privado.arquivo_turnos` e `privado.arquivo_responsaveis`.

- **Profissional de SPA** (`papel = 'spa'`): não lê rotinas, execuções, reposição, ausências nem os POPs de outros cargos (`ve_operacao()`), e não recebe checklist com vínculo nenhum.

## Tarefas automáticas (pg_cron, horário UTC; Recife = UTC−3)

| Tarefa | Quando | O que faz |
|---|---|---|
| `hype_pop_gerar_dia` | 03:05 (00:05 Recife) | Cria os checklists do dia a partir da rotina |
| `hype_pop_notificar` | a cada 2 min | Avisos do momento (hora, atraso, cobrança, conferência) e envio pela função `notificar` |
| `hype_pop_fila` | 03:05 (00:05 Recife) | Apaga a fila de disponibilidade do dia anterior |
| `hype_pop_fiscal` | 13:05 (10:05 Recife) | Lembretes das notas fiscais |
| `hype_pop_limpeza` | 06:30 (03:30 Recife) | Apaga fotos com mais de 90 dias (exceto fotos de referência) |
| `hype_pop_saude` | 09:10, 15:10, 20:10 Recife | Alerta de saúde do sistema aos sócios |
| `hype_pop_limpeza_dados` | 06:40 (03:40 Recife) | `limpar_registros_tecnicos()`: histórico do agendador > 14 dias, avisos enviados > 60 dias, avisos nunca enviados > 7 dias, erros do app > 180 dias, foto da estação > 90 dias |

A `limpeza_dados` não apaga nada da operação (checklists, ocorrências, notas, POPs): só registros técnicos.

## Migrações

Cada mudança no banco é um arquivo novo e numerado em `migrations/`, aplicado no Supabase (SQL Editor ou MCP) e enviado ao GitHub no mesmo commit do app que depende dele. Nunca edite um arquivo já aplicado: crie o próximo número.

| Arquivo | Situação |
|---|---|
| 001 a 005, 007 a 010, 012 a 017, 019 a 025 | Aplicadas (aparecem no histórico de migrações do Supabase; de 016 em diante, sem o número no nome) |
| 006, 011 | Dados (primeiro sócio, CNPJ), aplicados direto pelo SQL Editor |
| 026, 027, 028 | Só acrescentam: compatíveis com o app v1.8 no ar |
| 029, 030 | **Corte** da entrega 1 (v1.9). Antes delas, rodar `cortes/entrega-1.sql` com os vínculos e responsáveis do ambiente; a 029 para e diz o que falta. A 030 para se a gestão tiver editado um passo que ela troca. Publicar o app v1.9 em seguida, de preferência num domingo |
| 031 | Cargo Profissional de SPA (v1.10): leitura fechada por `ve_operacao()`. Depois dela, o Victor preenche o texto fiscal do SPA e só então cadastra a conta |
| 032, 033 | Aceite de padrões, casos e disponibilidade (v1.11). A 032 congela em `pop_base_parceiro` o texto que os parceiros veem no momento em que roda. **Retenção:** ainda sem definição da gestão e do jurídico para propostas, respostas, casos e notificações de casos; nada disso é apagado automaticamente |
| 034 | Toalhas (v1.12), com o recurso `toalhas` desligado. Para ligar: medidas em Gerência e regras, ordem da fila, POP-13 proposto e aceito, itens `ABR.i9` e `LIM.i6` ativados, e o DEV muda o recurso para liberado |
| 035 | Fila de disponibilidade e DAS publicado pela gestão (v1.13). Cria a tarefa `hype_pop_fila` (00:05 Recife), que na homologação deve ficar desativada |
| 036 | Texto dos avisos de nota apontando para a aba Notas (v1.14) |
| 037 | Grades fora da rotina; limpeza com a Magda, lounge e copa interna com a Suellen |
| 038 | Head Spa e lavatório nos Padrões do SPA. **Não aplicar em produção sem o ok da profissional de SPA** |
| 039 | Toalhas viram só um padrão no POP-13 (substitui o uso da 034: não ligar o recurso). Parceiro recebe por aceite |
| 010b, 012b | Correções pequenas aplicadas só no banco; o efeito está consolidado na 018 |
| 018 | **Referência**, não precisa rodar: guarda a versão final, inteira, das funções alteradas por troca de texto nas 008, 010, 014, 016 e 017. Rodar de novo não muda nada |

Para recriar o banco do zero: rode as migrações em ordem numérica, com `cortes/entrega-1.sql` entre a 028 e a 029 (o banco de teste foi montado assim, até a 025, em 19/11/2026). A 025 grava a versão real da produção de 7 funções que tinham sido ajustadas direto no banco. Depois, em `privado.config`, inclua `url_projeto`, `segredo_cron` e as chaves VAPID do novo projeto, e publique a função `notificar`.

## Funções e envio

- `functions/notificar`: Edge Function que envia as notificações (Web Push). Chamada pelo banco via `pg_net`.
- `templates/`: modelo do e-mail de acesso (código e link) com a identidade da Hype.
- Chaves das notificações ficam em `privado.config`, fora do alcance do app.
