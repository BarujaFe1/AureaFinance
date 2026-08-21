# Leitura da planilha de origem observada

> **Nota de privacidade:** a planilha original continha dados financeiros pessoais.
> Este documento descreve apenas a estrutura observada; nenhum valor, saldo,
> instituição ou identificador real é reproduzido. O dataset público do repositório
> (`lib/money-bootstrap.ts`) é 100% sintético e mantém apenas os mesmos grãos e formatos.

Abas identificadas na base observada:

1. Acompanhamento Mensal
2. Visão Geral
3. Contas
4. Transações
5. Cartões
6. Planejamento Mensal (aba de planner pessoal; nome original removido)
7. Resumo do Investimento
8. Registro Diário
9. Registro Diário de Investimentos

## Interpretação sugerida

- **Acompanhamento Mensal** → visão projetada por mês
- **Visão Geral** → snapshot consolidado de saldos e investimentos
- **Contas** → ledger misto de contas, entradas e saídas
- **Transações** → histórico de operações de investimento
- **Cartões** → compras parceladas, vencimentos e agrupamento por cartão
- **Planejamento Mensal** → planner pessoal com contas do mês
- **Resumo do Investimento** → visão textual consolidada
- **Registro Diário** → série temporal de saldo diário
- **Registro Diário de Investimentos** → série temporal de patrimônio/investimentos

## Conclusão

A origem tem sinais fortes de uso híbrido: fluxo de caixa, cartões e investimentos convivendo em formatos diferentes. Por isso a importação em etapas é a decisão correta.
