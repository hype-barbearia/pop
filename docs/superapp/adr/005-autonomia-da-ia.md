# ADR-005 · Limites de autonomia da IA

**Status:** Aceito em 07/12/2026 (D-10)

## Contexto
A IA atende por padrão e passa para humano quando precisa. Sem limites claros, ela pode prometer o que a Hype não cumpre ou agir fora das regras.

## Opções
1. IA só sugere; tudo é aprovado por uma pessoa (plano de CRM, substituído pelo questionário).
2. IA livre, com revisão posterior.
3. IA com uma lista fechada de ações, executadas por funções do banco que conferem as regras, e passagem obrigatória nos casos listados.

## Decisão
Opção 3:
- **Pode:** informar catálogo, preços, horário e endereço; consultar e marcar, remarcar ou cancelar horário dentro das regras; enviar link de assinatura ou pagamento; registrar consentimento, SAIR e nota.
- **Passa para humano:** troca de plano e cancelamento (gerente); reclamação e nota baixa (gerente); pedido fora das regras; problema de cobrança; LGPD (dono); pedido do cliente; falta de entendimento; assunto sensível.
- **Nunca:** cria preço ou desconto, promete exceção, fala de outro cliente, registra dado sensível.
- Cada ação é uma ferramenta com permissão própria (etapa 6) e fica registrada com `ator_tipo = 'ia'`.
- Um parâmetro desliga a IA de uma vez (tudo vai ao plantão), e outro desliga só o agendamento pela IA.

## Consequências
- O comportamento da IA é testável: cada ferramenta tem regra no banco.
- Antes de ligar: conversas de teste com casos reais anonimizados. No primeiro mês, Luis revisa uma amostra por semana.
- Ampliar a autonomia é uma decisão nova, registrada aqui.
