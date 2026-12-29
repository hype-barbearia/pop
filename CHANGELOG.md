# Histórico de versões

Cada versão tem um número (v1.0, v1.1...). Ela entra primeiro no **teste** (branch `teste`, teste.pop.hypebarbearia.com) e, depois de aprovada, vai para a **produção** (branch `main`, pop.hypebarbearia.com), onde ganha a etiqueta `vX.Y` no GitHub. A página **/versoes.html** de cada site mostra qual versão está em cada ambiente.

Formato de cada versão (a página lê este arquivo): `## vX.Y · DD/MM/AAAA · título (migração NNN)`, seguido das melhorias em linhas começando com `- `. Mudanças no banco ficam em `supabase/migrations/`, com o número indicado.

## v1.15 · 29/12/2026 · Toalhas mais simples (migrações 037 a 039)
- Sai o controle de máquinas e fila de toalhas. Fica um padrão: quem usa a última ou a penúltima toalha repõe, ou pede a um barbeiro mais livre.
- Grades fora da rotina; limpeza com a Magda, lounge e copa interna com a Suellen.
- Head Spa e lavatório nos Padrões do SPA.

## v1.14 · 28/12/2026 · Aba Notas (migração 036)
- O profissional-parceiro tem uma aba Notas, com a nota da quinzena, as anteriores e os comprovantes do DAS. O Perfil fica só com os dados pessoais.
- O número de pendência e os avisos passam a apontar para Notas.

## v1.13 · 28/12/2026 · Estou disponível e comprovante do DAS (migração 035)
- "Estou disponível" e "Pausar": a recepção vê a ordem de quem está livre. Guarda só a ordem de agora, sem hora nem histórico, apagada no fim do dia. Ninguém reordena.
- A gestão publica o comprovante do DAS para o profissional certo, com confirmação do nome, e pode retirar com motivo. O profissional consulta só os próprios.
- O acesso DEV deixa de ler documentos fiscais.

## v1.12 · 28/12/2026 · Bancada e toalhas quentes (migração 034)
- Foto da estação com a referência "Como deve ficar" ao lado; a regra do que fica à vista só aparece para quem já aceitou.
- Toalhas quentes: estado das duas máquinas e fila por carga feita, com "Agora não posso" e chamado da recepção. Sem contagem por pessoa, atraso ou ranking.
- Aviso à gerente quando uma máquina espera carga há 20 minutos, sem citar pessoas.
- O recurso nasce desligado: só liga com capacidade, marca mínima e aquecimento medidos na loja.
- Novo POP-13 (Reposição de toalhas), que vale para o parceiro só depois de proposto e aceito.

## v1.11 · 28/12/2026 · Aceite de padrões e casos (migrações 032 e 033)
- Padrão novo só vale para o parceiro depois de aceito e vigente, com no mínimo 15 dias de antecedência. Sem aceite, o texto atual continua valendo. A equipe CLT segue o texto publicado.
- No editor de POP, "Publicar para a equipe CLT" e "Propor aos parceiros" são ações separadas; os sócios veem quem aceitou, quem não aceitou e quem não respondeu.
- Casos de padrão: conversa, notificação com 10 dias para corrigir e decisão dos sócios, sempre com resposta do profissional. A gerência não vê. Sem multa, suspensão ou desconto.
- Disponibilidade do parceiro muda por proposta, com 7 dias de antecedência e aceite da outra parte.
- Registros de clientes em seção própria, separados das ocorrências.
- Aviso de privacidade atualizado: todos confirmam a leitura de novo.

## v1.10 · 28/12/2026 · Profissional de SPA (migração 031)
- Novo cargo Profissional de SPA: vê os padrões do SPA (POP-12), tira a foto da sala, recebe e responde registros de clientes e cuida das próprias notas fiscais.
- Caixa, rotinas das atendentes e padrões dos barbeiros ficam fechados para esse cargo no banco, não só na tela. Ele não recebe checklist.
- A conta só entra no app com o tipo de contrato confirmado.
- Nas telas, "vínculo" passa a se chamar "Tipo de contrato" (CLT, Parceiro PJ, Sócio), e o campo sai do perfil do parceiro.
- Nota fiscal do SPA tem texto próprio, preenchido em Gerência e regras. Enquanto não for aprovado, o app avisa e não mostra o texto de barbearia.

## v1.9 · 27/12/2026 · Vínculos: parceiros sem controle de rotina (migrações 026 a 030)
- Cada pessoa tem um vínculo (equipe CLT, parceiro, sócio, a confirmar), definido pelos sócios na ficha. Só a equipe CLT recebe checklist; sócio, só reunião.
- Parceiros: saem chegada, grades, bancada com horário, atraso, cobrança, refazer, desvio de cultura, termo de ciência e qualquer número ou comparação. O histórico continua gravado no banco e não aparece mais no app.
- App do parceiro: foto da estação só com a data, POPs para consulta, registros de clientes com direito de resposta, notas fiscais e comprovantes do DAS já enviados. O DAS deixa de ser pedido.
- "Assumir": o substituto de cada horário assume o checklist da titular, sem duplicar. Folga e ausência já mandam o checklist para o substituto.
- Grades e limpeza final passam à equipe CLT; o fechamento vira "Caixa e comandas" e "Limpeza final". POPs revisados e o novo POP-11 (Limpeza); os textos anteriores ficam guardados.
- Marcações antigas guardadas sem internet que saíram do app são avisadas como não registradas, uma vez, sem travar as outras.
- Fotos: cada pessoa vê só as que já pode ver no app.
- Aviso de privacidade novo: todos confirmam a leitura de novo.

## v1.8 · 30/11/2026 · Dias anteriores na Linha do dia
- Linha do dia dos sócios com navegação entre os dias: anterior, próximo, escolher uma data e voltar para hoje.
- O dia passado aparece como dia encerrado: resumo (no prazo, com atraso, não feitos, conferidos), barras por pessoa, lista de checklists e ocorrências do dia.
- Cada checklist abre com os itens marcados, os horários, as fotos, os motivos de "Não deu", as cobranças, a conferência e os combinados das reuniões, só para leitura.
- Fotos ficam disponíveis por 90 dias (limpeza automática); depois, o checklist continua com horários e itens, sem a imagem.
- Painel DEV: os blocos voltam a usar a largura da página no computador, sem sobrepor o título e a lista de pessoas.

## v1.7 · 23/11/2026 · Página de versões
- Página /versoes.html em cada site: mostra a versão que está na produção e a que está no teste, e as melhorias de cada versão, marcando o que já foi para a equipe e o que ainda está só no teste.
- Cada publicação grava a ficha da versão (número, commit, data); a produção ganha a etiqueta `vX.Y` no GitHub.
- README: o que conferir no site de teste antes de promover para a produção.

## v1.6 · 19/11/2026 · Ambiente de teste e versões (migração 025)
- Ambiente de teste em teste.pop.hypebarbearia.com, com banco próprio ("Hype POP Teste") montado pelas migrações e comparado com a produção objeto por objeto.
- Branch `teste` publica no teste; `main` publica na produção e cria uma tag `producao-…` por versão.
- Migração 025: 7 funções da produção que não estavam nas migrações agora estão; envio de notificações com endereço do projeto configurável.

## v1.5 · 19/11/2026 · Tipos de atividade e cultura (migração 024)
- Tipos separados na Rotina: checklist, ronda, reunião, lembrete, instrução e cultura, com um quadro explicando cada um.
- Reunião (gestão, alinhamento, técnicas, one-on-ones): "Aconteceu / Não aconteceu" e campo de combinados e presença. No one-on-one, o resumo de cultura da semana ao lado de cada nome.
- Instrução ("como fazer") em cada item, editada no checklist; a pessoa lê e não marca.
- Cultura por exceção: padrões de comportamento em Informações da casa; a gerente e os sócios registram só o destaque ou o desvio, por pessoa. A pessoa vê os próprios registros no Perfil. "Sorriso e gentileza" e "Postura" saíram da ronda.
- Rotina: toda linha da tabela abre o editor completo ali mesmo.
- Semana de aprendizado até 28/11.

## v1.4 · 17/11/2026 · Desempenho e manutenção (migração 023)
- Carregamento em duas partes: configuração relida no máximo a cada 60 s, histórico uma vez por dia; atualizações em tempo real com 18 consultas em vez de 33.
- Ações das ocorrências limitadas aos mesmos 30 dias das ocorrências.
- Banco: índices, regras de acesso calculadas uma vez por consulta, limpeza diária de registros técnicos.
- CSS sem as 240 regras que nenhuma tela usava (86 KB → 69 KB).
- Publicação: versão da cópia offline automática e conferência das listas de arquivos.
- Documentação do banco em `supabase/README.md`.

## v1.3 · 17/11/2026 · Gestão e notas fiscais (migrações 020 a 022)
- Acesso DEV (`sistemas@`): ver como cada pessoa, diagnóstico, registro de acessos, liga/desliga de recursos e simulador.
- Painel de gestão redesenhado; tema claro, escuro ou automático.
- Notas fiscais em três passos, na gestão e no Perfil do barbeiro; lembrete enviado pela gestão.
- Login aceita o código do e-mail de qualquer tamanho.

## v1.2 · 17/11/2026 · Lançamento da operação (migrações 014 a 019)
- Tudo editável pelo Victor; nova experiência visual e responsiva.
- Semana de aprendizado, pauta do alinhamento, reposição, registro de cliente, treino, conferência em lote, uso sem internet, aviso de privacidade.
- Modo TV para a reunião; publicação só depois dos testes.

## v1.1 · 16/11/2026 · Operação real (migrações 007 a 013)
- Folgas, sábado, ausências, revezamentos, notificações no celular.
- Perfil do colaborador e notas fiscais quinzenais do Salão-Parceiro.
- Início da operação em 17/11/2026, 09:00.

## v1.0 · 13/11/2026 · Primeira versão (migrações 001 a 006)
- App de POPs e checklists ligado ao Supabase, domínio pop.hypebarbearia.com e e-mail de acesso com a identidade da Hype.
