# Orientação trabalhista sobre os parceiros (08/12/2026)

Resumo do documento "Parceiros no sistema HYPE — riscos de vínculo e ajustes", gerado pelo dono no agente trabalhista a partir do [prompt da P-43](../prompts/prompt-revisao-trabalhista.md). O próprio documento avisa: é **orientação, não parecer jurídico**, e deve ser levado a um advogado trabalhista de Recife antes de o sistema ir ao ar. O original fica com o dono.

A proposta de como o desenho absorve isto está no [ADR-010](../../adr/010-limites-trabalhistas-dos-parceiros.md).

## Os dois pontos que pesam mais

1. **Metas e ranking contradizem o contrato de parceria assinado.** A Cláusula Sexta, §1º, proíbe usar o app para metas e para comparar o desempenho entre profissionais. Se o sistema fizer isso, o contrato vira prova de que a prática é outra (STF, ADI 5625: o contrato vale se corresponder aos fatos).
2. **O barbeiro sócio não pode ser profissional-parceiro** (Lei 12.592/2012, art. 1º-A, §11). O certo é tirá-lo da parceria e pagar pró-labore com INSS mais distribuição de lucros. Sócio de outra empresa também não pode ser MEI (LC 123/2006, art. 18-A, §4º). Confirmar com o contador.

## Tabela de risco, item por item

| Item do desenho | Risco | Como reduzir |
|---|---|---|
| Grade montada pela gerente (entrada, saída, intervalos, folgas) | **Alto** | O barbeiro propõe a disponibilidade e a Hype aceita (ou o contrário), com aceite registrado. O sistema não define intervalo nem trata entrada e saída como compromisso. Nas telas: "disponibilidade" e "dia sem atendimento", nunca "jornada", "folga" ou "escala" |
| Agenda de 15 em 15 minutos com aviso de espera | Baixo | Duração de cada serviço configurada pelo próprio barbeiro. Encaixe na agenda dele só com a concordância dele |
| App com resumo do cliente e ofertas sugeridas | Baixo a médio | Texto como "sugestões para conversar com o cliente". Sem cota de oferta e sem medir quantas ofertas cada barbeiro fez. Saúde do cliente só com consentimento e visível só durante o atendimento |
| Registro do atendimento pelo barbeiro | Baixo | Lançamento na comanda, não relatório de produtividade |
| Comissão no app | Baixo, boa prática | Chamar de **"cota-parte"**, não "salário" nem "comissão de vendas" |
| Metas mensais personalizadas | **Alto** | Na forma atual, não lançar. Forma segura: regra no contrato, igual para todos, que só o barbeiro acompanha |
| Ranking entre barbeiros | **Alto** | Não lançar com posição entre colegas. No máximo, cada barbeiro vê a própria evolução |
| Simulação de ganhos | Baixo | Pode ficar, como ferramenta do barbeiro |
| POPs, checklists, rondas e ocorrências | **Alto para parceiros** | Só para funcionários CLT. Para parceiros: foto da estação ao fim do dia e reclamação de cliente, com direito de resposta. Sem advertência e sem prazo dado pela gerente |
| Entrada e saída do parceiro | Baixo, boa prática | Na saída, bloquear o acesso e guardar os registros |
| Pote por fichas | Baixo a médio | Compatível, desde que a fórmula, o valor da ficha e quais atendimentos geram fichas estejam no contrato. Mudança só por aditivo |
| Adicional de 5 pontos para um barbeiro | Médio | Se for o sócio, sai da parceria. Se for parceiro, precisa estar no contrato dele, com critério objetivo |
| Percentual que "pode mudar" | **Alto se a Hype mudar sozinha** | Só por termo aditivo assinado pelas duas partes |
| Pagamento em duas parcelas | Baixo | A lei não fixa prazo; vale o que o contrato diz. **O contrato atual diz: avulsos nos dias 16 e 01, pote no dia 01** |
| Metas e bônus mudando a comissão | **Alto** | Só como tabela de percentual por faixa de produção, escrita no contrato ou em aditivo, igual para todos (ex.: acima de X fichas no mês, +2 pontos). Nunca reduzir abaixo do contratado, advertir, tirar horário ou cliente, expor em ranking ou chamar para conversa de desempenho |

Meta de venda de massagem ou de plano é ainda mais arriscada: vender serviços da casa não é função de barbeiro, e função diferente da prevista no contrato gera vínculo (art. 1º-C, II).

## O que o sistema não deve fazer de jeito nenhum

- Ser usado pela gerente para definir horários, intervalos ou folgas do parceiro.
- Registrar chegada e saída, atraso ou "pontualidade" do parceiro.
- Ter metas por parceiro, ranking entre colegas ou cobrança de venda.
- Deixar a Hype mudar sozinha o percentual, o valor das fichas ou a fórmula do pote.
- Ter checklists, rondas ou ocorrências disciplinares voltados aos parceiros.
- Aplicar advertência, suspensão, multa ou desconto na cota-parte.
- Atribuir ao parceiro tarefas da loja: abrir, fechar, servir bebida, vender massagem.
- Tratar o sócio como parceiro.
- Apagar registros do parceiro quando ele sai.

## O que o sistema deve guardar ou lembrar

| Item | Detalhe |
|---|---|
| Por período | Demonstrativo da cota-parte, NFS-e do parceiro (Hype como tomadora), comprovante do DAS-MEI retido e comprovante de pagamento |
| Contrato | Cláusulas obrigatórias (percentual, retenção de tributos, periodicidade de pagamento, uso de bens, rescisão com 30 dias de aviso, higiene e atendimento, regularidade fiscal); homologação no sindicato com duas testemunhas; vencimento em 2 anos; aditivos |
| MEI | DAS mensal e DASN anual em dia |
| Saída | Aviso de 30 dias; registros guardados por pelo menos 5 anos |

## O que fica para o advogado e o contador

- Convenção coletiva de PE (SinBeleza / Sindesbe-PE): homologação, documentos e cláusulas próprias, como percentual mínimo.
- Decisões do TRT da 6ª Região sobre metas, ranking ou aplicativos em salões (não encontradas).
- Se um adicional por produção escrito no contrato é regra comercial ou bônus de empregado: **o ponto que mais vale levar ao advogado antes de implantar metas e bônus**.
- Efeito da reforma tributária (IBS/CBS a partir de 2026) na retenção do MEI.
- Enquadramento do sócio (MEI, pró-labore).
