# ADR-006 · Migração do Cashbarber em virada única com ensaio

**Status:** Aceito em parte: sem convivência (D-05). Data e critérios propostos.

## Contexto
O Cashbarber é desligado; não há ponte de dados (D-05). Agenda, assinaturas, caixa e comissões precisam passar ao SuperApp ao mesmo tempo.

## Opções
1. Virada única, depois de ensaio completo no ambiente de teste.
2. Convivência por módulo (descartada pela D-05).

## Decisão
Opção 1, com:
- importação da base na fase 0 e conferência pelo dono;
- treino e um dia de ensaio completo no ambiente de teste;
- virada num dia 1 ou 16, para a quinzena não ficar dividida (H-26);
- Cashbarber só para consulta por 30 dias, depois desligado com exportação final arquivada.

## Consequências
- O dia da virada é crítico: Luis e a gerente acompanham a abertura.
- Se as assinaturas não puderem ser assumidas na Celcoin (P-20), a virada inclui a campanha de reassinatura.
- Critérios de virada no processo 05.
