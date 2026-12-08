# ADR-010 · Limites trabalhistas dos barbeiros parceiros no sistema

**Status:** Recusado em parte em 08/12/2026. O dono manteve metas, ranking, grade da gerente, POPs e rondas (D-61, D-63) e esclareceu que o sócio recebe pró-labore (D-62). O que sobrou continua **proposto** (P-62). Ver "Resposta do dono", no fim.

## Contexto

A P-43 pediu uma revisão do que o sistema mostra e controla dos barbeiros parceiros. A orientação recebida ([resumo](../referencias/levantamentos/parecer-trabalhista-2026-12.md)) diz que várias partes do desenho reforçam subordinação e podem descaracterizar a parceria da Lei 13.352/2016. Ela também aponta que metas e ranking contrariam o próprio contrato de parceria assinado (Cláusula Sexta, §1º).

O ponto mais urgente não é do SuperApp: o **Hype POP em produção** já aplica checklists (POP-01, 05, 06 e 09), rondas surpresa e ocorrências aos barbeiros. A orientação classifica isso como risco alto para parceiros.

## Opções

1. Manter o desenho e esperar o advogado.
2. Adotar já, como regra do desenho, os limites da orientação, e deixar ao advogado só o que ela marca como incerto (adicional por produção, convenção coletiva, tributos).

## Decisão proposta

Opção 2. Para barbeiros parceiros, o sistema:

| Tema | Regra |
|---|---|
| Disponibilidade | O barbeiro propõe a disponibilidade da semana e a gerente aceita, ou a gerente propõe e o barbeiro aceita; o aceite fica registrado com data e hora. Sem intervalo definido pelo sistema. Palavras nas telas: "disponibilidade" e "dia sem atendimento" |
| Agenda | Duração dos serviços configurada pelo próprio barbeiro. Encaixe na agenda dele só com a concordância dele |
| Presença | Não registra chegada, saída, atraso nem pontualidade de parceiro |
| Metas e ranking | Não há metas por parceiro nem ranking entre colegas. Cada barbeiro vê só a própria evolução. Bônus por produção só se vier como tabela por faixa, igual para todos, escrita no contrato ou em aditivo, e depois do advogado (P-65) |
| Cota-parte | Nas telas, "cota-parte" em vez de "comissão". Percentual, valor da ficha e fórmula do pote só mudam com aditivo assinado; o sistema guarda a versão do contrato em vigor para cada cálculo |
| POPs | Checklists, rondas e ocorrências só para CLT. Para parceiros: foto da estação ao fim do dia e reclamação de cliente, com direito de resposta, sem advertência |
| Vendas da casa | O parceiro não recebe tarefa de vender SPA ou plano, nem tem a indicação medida. O brief mostra "sugestões para conversar com o cliente", sem contar ofertas |
| Penalidades | Nenhuma advertência, suspensão, multa ou desconto na cota-parte |
| Documentos | Guarda demonstrativo, NFS-e, DAS e comprovante de cada período; contrato, homologação, aditivos e vencimento (2 anos); lembra DAS e DASN; guarda registros por 5 anos depois da saída |
| Sócio | O sócio não é tratado como parceiro (P-63) |

## O que muda no desenho, se aprovado

| Onde | Hoje | Passa a ser |
|---|---|---|
| D-16 | Pote, metas e ranking na fase 1 | Pote na fase 1; metas e ranking saem (cada barbeiro vê a própria evolução) |
| D-32 | Robson entra no ranking e emite nota como os demais | Depende da P-63 |
| D-35 e D-46 | Metas personalizadas todo mês; metas, bônus e ranking influenciam a comissão | Sem metas personalizadas; bônus só por tabela no contrato (P-65) |
| D-38 | Pagamento até dia 15 e no fim do mês | Seguir as datas do contrato (P-64) |
| D-45 e H-101 | Adicional de +5 pontos no pote e 45% nos avulsos | Só se estiver no contrato daquele parceiro; se for o sócio, sai da parceria (P-63) |
| H-92 e P-58 | Indicação do SPA conta para meta e ranking | Indicação não é medida para o parceiro |
| Processo 01, seção 1, e história 1.1.1 | A gerente monta a grade (entrada, saída, intervalos, folgas) | Disponibilidade proposta e aceita, com registro; vale só para parceiros. Funcionários CLT seguem com escala |
| Processo 01, aviso de espera (D-43) | Fica | Fica; encaixe na agenda do parceiro pede concordância dele |
| Processo 04 e histórias 1.9.4 e 1.9.5 | Metas por barbeiro e ranking | Saem; 1.9.3 vira "minha cota-parte e minha evolução" |
| Processo 10 (POPs) | Checklists, rondas e ocorrências para todos | Só CLT; parceiros com foto da estação e reclamação com direito de resposta |
| Processo 11 e história 0.9.1 | Cadastro do parceiro com MEI e contrato | Mais homologação, aditivos, vencimento, DAS e guarda de 5 anos |
| Processo 12 | Barbeiro oferece o SPA na cadeira | Sugestão de conversa, sem registro de quem indicou |
| Glossário e telas | "Comissão" e "folga" | "Cota-parte" e "dia sem atendimento" para parceiros |

## Consequências

- Some o principal motivo da D-16 (engajamento por metas e ranking). O engajamento passa a vir da transparência da cota-parte e da evolução individual.
- O Hype POP em produção precisa de ajuste próprio, fora do SuperApp, pela branch `teste`: tirar os barbeiros parceiros dos checklists, das rondas e das ocorrências. Isso não depende do desenvolvimento do SuperApp.
- O contrato de parceria passa a ser a fonte das regras de cálculo. Mudar uma regra exige aditivo, e o sistema registra a versão.

## Resposta do dono (08/12/2026)

| Tema | Decisão |
|---|---|
| Metas e ranking | Continuam como no desenho; apresentação menos óbvia (D-61, D-64). As linhas de D-16, D-35, D-46, H-92, P-58, 1.9.4 e 1.9.5 da tabela acima **não mudam** |
| Grade, POPs, rondas, ocorrências, percentual | Acordados com os barbeiros; nada muda no desenho nem no Hype POP (D-63). As linhas do processo 01, da história 1.1.1 e do processo 10 **não mudam** |
| Sócio | Sócio da ME, recebe como pró-labore calculado como a comissão; não emite NFS-e (D-62, `[HIPÓTESE H-116]`) |
| Datas de pagamento | Em aberto (P-64) |

**Continua proposto (P-62):**
- o barbeiro dá "ok" no app à grade da semana e a cada mudança de percentual, ficha ou fórmula do pote; o aceite fica registrado com data e hora, como prova do acordo da D-63;
- guarda de demonstrativo, NFS-e, DAS e comprovante de cada período por 5 anos, e lembrete de vencimento do contrato (2 anos), de aditivos e do DAS;
- registros mantidos quando o parceiro sai.

**Risco aceito pelo dono:** a orientação classifica metas, ranking, grade da gerente e POPs para parceiros como risco alto. Deixar a apresentação menos óbvia não muda esse risco, porque a Justiça do Trabalho olha a prática, e os registros do próprio sistema mostram a prática. O que reduz o risco é ter o acordo escrito e registrado (contrato, aditivos e o "ok" do barbeiro) e a revisão do advogado (P-43).
