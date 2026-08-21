# Auditoria de Reconciliação, Importação e SQL

**Escopo:** pipeline de importação, semântica de idempotência, regras de reconciliação, invariantes de negócio e qualidade de SQL.
**Método:** leitura do código-fonte + evidência empírica (suite Vitest, bootstrap em banco vazio, `EXPLAIN QUERY PLAN`).
**Data:** 2026-08-21 · Branch `fix/aurea-publication-hardening`.

---

## 1. Pipeline de importação

```text
arquivo (.xlsx/.csv)
  → ingestWorkbook()      limites: 5 MB, 40 abas, 10k linhas/aba, 50k total
     → staging            import_batches + import_raw_rows (payload_json + row_hash)
     → inferTarget()      classificação sugerida por aba (transactions/accounts/cards/bills/net_worth)
  → saveSheetMapping()    mapeamento coluna→campo revisável pelo usuário
  → validateBatch()       dry-run; issues error/warning; lote vira validated | validated_with_issues
  → commitBatch()         sqlite.transaction(): dedupe por assinatura + upsert por chave natural
     → batch.status = committed   (re-commit do mesmo lote é rejeitado)
```

Fonte: `services/import.service.ts`. A ação de UI vive em `features/import/actions.ts`; o dataset sintético de demonstração entra por `bootstrapMoneyIntoDatabase()` (`lib/money-bootstrap.ts`), separado do parser real.

## 2. Contrato de representação monetária

| Camada | Representação |
|---|---|
| DB (`*_cents`) | `INTEGER` centavos exatos; `REAL` somente para quantidades/cotacoes (`crypto_positions.quantity`, `asset_trades.quantity`, percentuais de yield) |
| Domínio (JS) | inteiros centavos; parsing na borda via `parseCurrencyToCents` (fail-loud) e `toSafeCents` (soft) — `lib/currency.ts`, `lib/money.ts` |
| Display | `formatCurrencyFromCents` apenas na borda de UI; gráficos dividem por 100 no ponto de série |
| Arredondamento | `Math.round` exclusivamente na fronteira parse (ex.: `toCents_` do export script); nenhuma soma intermediária arredonda |

Somas são sempre feitas em centavos inteiros na mesma representação persistida — não há conversão float↔int no caminho dos totais.

## 3. Regras de reconciliação

| # | Regra | Input | Condição | Output | Severidade | Semântica money | Teste |
|---|---|---|---|---|---|---|---|
| R1 | Tríade calculado × projetado × conferido | `account_balance_snapshots` vs lançamentos postados | snapshot mais recente ≤ hoje | `reconciliationDiffCents = calculado − conferido` por conta | informativa (divergência visível no dashboard) | centavos inteiros | `tests/invariants.test.ts` |
| R2 | Fechamento mensal imutável | transações do mês + saldos de abertura | mês já fechado ⇒ re-run é no-op; reopen apaga e permite refazer | `monthly_closings` (1 linha/mês, unique) | bloqueante para re-fechamento | centavos inteiros | `tests/invariants.test.ts` |
| R3 | Saldo remanescente de fatura | `credit_card_bills.total/paid` | status ≠ paid | `max(total − paid, 0)` alimenta checklist diário e projeções | — | centavos inteiros | dashboard/daily services |
| R4 | Ocorrência única de recorrência | `recurring_occurrences(rule_id, due_on)` | unique index impede duplicar due date no horizonte | materialização determinística | bloqueante (DB) | centavos inteiros | `tests/invariants.test.ts` |
| R5 | Dedupe de transação importada | assinatura `conta\|slug(descricao)\|valor\|data\|direção` | assinatura já existe no momento do commit | insert pulado (idempotente); dimensões fazem upsert por chave natural (slug; cartão+mês; mês) | — | centavos inteiros | `tests/import-idempotency.test.ts` |
| R6 | Orçado × realizado | `category_budgets` vs transações direção income/expense | agregação SQL por categoria (`budget.service.ts`) | gasto realizado vs limite | — | centavos inteiros | suite |

### Semântica escolhida para idempotência (documentada, não acidental)

- **Staging DUPLICA de propósito**: `import_raw_rows` é proveniência versionada por lote — re-importar grava as raw rows de novo (2 lotes = 2× raw rows).
- **Dinheiro NUNCA duplica**: segundo import idêntico insere **0** transações novas e preserva contas/cartões/faturas/saldos.
- **Estado de negócio após 2º import == estado após 1º** (assertado em `tests/import-idempotency.test.ts`, Testes A/B).
- **Atomicidade**: lote com issue de validação lança erro **antes** de qualquer insert; a primitiva `sqlite.transaction()` demonstradamente faz rollback em throw (violação de unique dentro da tx).

## 4. Invariantes formais

| # | Fórmula | Significado de negócio | Tabelas-fonte | Evidência |
|---|---|---|---|---|
| INV-1 | `closing = opening + incomes − expenses + transfers_net` | fechamento determinístico a partir de totais | `transactions`, `accounts.opening_balance_cents` | `closeMonthSnapshot` puro + teste |
| INV-2 | `opening(m+1) = closing(m)` | continuidade entre meses | derivação: opening(m) = Σ openings + todos os lançamentos anteriores postados não-void não-arquivados | `getOpeningBalanceForMonth` |
| INV-3 | `divergência = calculado − conferido` | auditoria contra saldo real do banco | `account_balance_snapshots` | teste dedicado |
| INV-4 | `calculado` conta só `posted`; `projetado = calculado + scheduled`; `void` fora de ambos | previsão nunca menor que realizado | `transactions.status/direction` | teste `projetado ⊇ calculado` |
| INV-5 | patrimônio conceitual = `líquido + reservas + investimentos − dívidas` (dívida inclui fatura aberta) | definição única de net worth | `reserves`, posições, `net_worth_summaries` | teste |
| INV-6 | transferências são neutras no fluxo de caixa: `transfer_in/out` não entram em incomes/expenses KPI | evita double counting entre contas | `transactions.direction` | dashboard/closing services |

## 5. Provenance / lineage

Todo fato importado responde "de onde veio":

- `transactions.source_import_batch_id` + `source_import_row_id`
- `accounts/credit_cards/credit_card_bills/net_worth_summaries.source_import_batch_id`
- `import_raw_rows`: sheet, row_number, `row_hash` (fingerprint 8-hex do payload canônico) e `payload_json` (representação original)
- Lote registra filename, inventário de abas e dry-run report (JSON)

## 6. Qualidade de SQL

**Padrão dominante:** services carregam tabelas inteiras (`select().all()`) e filtram/agregam em JS. Trade-off consciente local-first: datasets pequenos, zero round-trips extras, código auditável. Consequência honesta: os índices de `transactions` não são exercitados pela maioria dos services (sem predicate pushdown).

Agregação SQL real existe apenas em `services/budget.service.ts` (`sql` template + `groupBy(categoryId)`).

### EXPLAIN QUERY PLAN (SQLite no schema real)

```text
Q1 orçamento (range occurred_on + GROUP BY category)
  SEARCH transactions USING INDEX transactions_occurred_on_idx (occurred_on>? AND occurred_on<?)
  USE TEMP B-TREE FOR GROUP BY

Q2 fluxo mensal (competence_month equality)
  SEARCH transactions USING INDEX transactions_competence_month_idx (competence_month=?)

Q3 parcelas da fatura (bill_id)
  SEARCH card_installments USING INDEX card_installments_bill_idx (bill_id=?)

Q4 saldo postado por conta (account_id + GROUP BY direction)
  SEARCH transactions USING INDEX transactions_account_idx (account_id=?)
  USE TEMP B-TREE FOR GROUP BY
```

Todas as consultas representativas usam `SEARCH … USING INDEX`; TEMP B-TREE apenas para GROUP BY (esperado nesta escala). Observação: EQP executado em banco recém-migrado/seedado — os planos são estruturais (existência e elegibilidade de índice).

## 7. KPI contracts (dashboard)

| KPI | Pergunta de negócio | Fórmula | Fonte | Política null |
|---|---|---|---|---|
| `incomeMonthCents` | quanto entrou no mês? | Σ `amount_cents` onde direction=income e competenceMonth=mês atual; se mês sem lançamentos, cai para projetado (recorrências agendadas + faturas) | `transactions`, `recurring_occurrences`, `credit_card_bills` | — |
| `expenseMonthCents` | quanto saiu? | idem, directions `expense+bill_payment+adjustment` | idem | — |
| `savingsRatePct` | quanto sobrei? | `(income−expense)/income` arredondado | derivado | `null` quando income=0 |
| `emergencyFundMonths` | meses de reserva? | `Σ saldos atuais / despesa do mês` (1 casa) | accounts+transactions | `null` quando expense=0 |
| consolidados current/projected/reconciled | tríade somada | Σ por conta dos três saldos | accounts+snapshots | — |
| budget vs actual | estouro de categoria? | Σ posted por categoria vs `limit_cents` | SQL groupBy | — |

Divergências UI/SQL/README conhecidas: nenhuma encontrada nesta passagem — README, docs e testes referem a mesma tríade e política de centavos (ADR-002/003).

## 8. Grain das tabelas principais

```text
transactions          1 linha = 1 evento financeiro normalizado (direction define sinal; status posted/scheduled/void)
card_purchases        1 linha = 1 compra (parcelável)
card_installments     1 linha = 1 parcela de uma compra (unique purchase+número)
credit_card_bills     1 linha = cartão × billMonth (unique)
bill_entries          1 linha = 1 componente lançado numa fatura
recurring_rules       1 linha = 1 regra
recurring_occurrences 1 linha = rule × dueOn (unique)
monthly_closings      1 linha = mês (unique)
account_balance_snapshots 1 linha = conta × dia (unique)
net_worth_snapshots   1 linha = dia (unique, série histórica importada)
import_batches        1 linha = 1 arquivo importado (evento de ingestão)
import_raw_rows       1 linha = 1 linha bruta staging (proveniência, pode repetir entre lotes)
```

## 9. Achados desta auditoria

- **P0 aberto:** nenhum no domínio reconciliação/import (clean bootstrap PASS, idempotência PASS, atomicidade PASS).
- **P1:** nenhum bloqueante. Nota: dedupe R5 usa assinatura normalizada (slug da descrição) — descrições com diferenças cosméticas deduplicam; diferenças de valor/data/direção não deduplicam (correto).
- **P2 (scale-out documentado):** empurrar filtros/agregações dos services para SQL quando o volume crescer (dashboard carrega lista completa de transações por request); hoje é trade-off aceito e explícito.
