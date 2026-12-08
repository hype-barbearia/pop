# Como o pote é calculado hoje (Cashbarber, novembro de 2026)

Leitura do relatório "Pote · Novembro de 2026 · Filial Graças" que o dono enviou em 08/12/2026 (PDF do Cashbarber, distribuição salva por Victor em 03/12/2026). Os nomes dos barbeiros foram trocados por letras: este documento descreve a regra, não a comissão de cada um.

O relatório cobre **só a comissão das assinaturas**. Segundo o dono, o Cashbarber também calcula a comissão de **avulsos** e de **produtos** (D-22), que não estão neste PDF: 35% nos cortes e 15% nos produtos (D-49).

## A regra

```mermaid
flowchart TD
    R[Receita das assinaturas no período] --> X[× percentual do pote<br/>35%]
    X --> P[Pote da filial]
    S[Cada serviço feito para assinante<br/>gera fichas conforme o serviço] --> F[Fichas da filial no período]
    P --> V[Valor de 100 fichas =<br/>pote ÷ fichas × 100]
    F --> V
    V --> B[Parte de cada barbeiro =<br/>valor das fichas × fichas dele]
    B --> D[+ comissão diferenciada,<br/>se o barbeiro tiver, paga pela barbearia]
    D --> T[Comissão das assinaturas]
```

| Variável | Valor em novembro | Observação |
|---|---|---|
| Período | 01/11 a 30/11 | **Mensal**; pago no 2º pagamento do mês, junto com os avulsos da 2ª quinzena (D-38) |
| Receita das assinaturas no sistema | R$ 24.862,10 | "Receita dos assinantes pagantes": o que foi efetivamente faturado no mês (D-45). A tela aceita "ajuste de receita" para venda feita por fora |
| Percentual do pote | 35% | Parâmetro |
| Pote da filial | R$ 8.701,74 | 24.862,10 × 35% |
| Serviços feitos para assinantes | 447 | |
| Fichas da filial | 21.260 | |
| Valor de 100 fichas | R$ 40,93 | 8.701,74 ÷ 21.260 × 100 |
| Comissão diferenciada | R$ 385,62 | Paga pela barbearia, fora do pote |
| Pago aos profissionais | R$ 9.087,36 | Pote + diferenciada |
| Fica na empresa | R$ 15.774,74 | Receita − pago aos profissionais |

### Fichas por serviço

| Serviço no Cashbarber | Serviço no catálogo | Fichas |
|---|---|---|
| Acabamento | Acabamento | 15 |
| Barba | Barba | 30 |
| Corte | Cabelo | 40 |
| Combo (cabelo&barba) | Cabelo e Barba | 60 |

Só geram fichas os atendimentos enquadrados no plano, feitos para assinantes (D-45). Serviços extras não geram fichas.

### Comissão diferenciada

Um dos barbeiros tem **+5%**. A conta que bate com o relatório: as fichas dele valem também 5% da receita, dividido pelas fichas da filial.

- 24.862,10 × 5% ÷ 21.260 × 6.595 fichas = **R$ 385,62**.
- Por 100 fichas, isso dá R$ 5,85 a mais, e as fichas dele valem R$ 46,78 em vez de R$ 40,93.
- Na prática, ele recebe como se o pote fosse de 40% para as fichas dele.
- A diferença sai da parte da empresa, não dos colegas.

### Distribuição de novembro

| Barbeiro | Serviços | Fichas | Participação | Comissão |
|---|---|---|---|---|
| A (com +5%) | 144 | 6.595 | 31,02% | R$ 3.084,96 |
| B | 94 | 4.770 | 22,44% | R$ 1.952,37 |
| C | 75 | 3.690 | 17,36% | R$ 1.510,32 |
| D | 68 | 3.390 | 15,95% | R$ 1.387,53 |
| E | 66 | 2.815 | 13,24% | R$ 1.152,18 |
| **Total** | **447** | **21.260** | **100%** | **R$ 9.087,36** |

O valor de cada linha é arredondado em centavos.

## O que o barbeiro recebe no relatório

O relatório individual mostra, para cada barbeiro:
- A comissão do período, as fichas, a participação e quanto valem 100 fichas dele.
- A tabela de serviços feitos para assinantes, com quantidade, fichas por serviço, fichas e valor.
- A conta passo a passo.
- Um espaço para a assinatura do profissional.

O SuperApp deve mostrar ao menos isso, no app do barbeiro (história 1.9.3) e no fechamento.

## O que isso muda no desenho

- O pote é **configurável sem lógica nova**:
  - percentual do pote;
  - fichas por serviço;
  - comissão diferenciada por barbeiro, em pontos percentuais;
  - período.
  Cada mudança gera uma versão nova da regra, e o fechamento guarda a versão usada.
- O relatório fala em **"Filial Graças"**, mas a Hype tem uma unidade só (D-48).
- **Período:** o pote é mensal e entra no 2º pagamento do mês; o 1º pagamento é só dos avulsos (D-38).
- A tela do Cashbarber também tem "reabrir" a distribuição salva e "gerar PDF" por barbeiro. A configuração do pote (base "bruto − estornos", ocultar fichas desligado) está no [levantamento](cashbarber-levantamento-2026-12.md).
