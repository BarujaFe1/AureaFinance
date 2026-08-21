# SQL de portfólio — perguntas que o modelo responde

Queries reais validadas contra o dataset sintético (`pnpm db:migrate` + `pnpm db:seed`). Valores em centavos inteiros.

---

## 1 · Fluxo de caixa mensal por competência

**Pergunta:** quanto entrou, saiu e circulou entre contas em cada mês?

```sql
SELECT competence_month,
       SUM(CASE WHEN direction = 'income' THEN amount_cents ELSE 0 END) AS income_cents,
       SUM(CASE WHEN direction IN ('expense','bill_payment','adjustment')
                THEN amount_cents ELSE 0 END)                            AS expense_cents,
       SUM(CASE WHEN direction = 'transfer_in' THEN amount_cents ELSE 0 END)
         - SUM(CASE WHEN direction = 'transfer_out' THEN amount_cents ELSE 0 END) AS transfers_net_cents
FROM transactions
WHERE status <> 'void'
GROUP BY competence_month
ORDER BY competence_month;
```

**Saída (dataset demo):**

```text
2026-06 | 350000 | 155035 | 0
2026-07 | 350000 | 174220 | 0   ← transferência 200↔200 se cancela (neutra por design)
2026-08 | 350000 | 152570 | 0
```

**Por que importa:** transferências nunca viram receita/despesa — o GROUP BY direção-based torna o double counting estruturalmente impossível (INV-6).

## 2 · Breakdown de gastos por categoria

**Pergunta:** onde o dinheiro foi gasto, por categoria?

```sql
SELECT c.name,
       COUNT(*)                AS lancamentos,
       SUM(t.amount_cents)     AS total_cents
FROM transactions t
LEFT JOIN categories c ON c.id = t.category_id
WHERE t.direction IN ('expense','bill_payment')
  AND t.status <> 'void'
GROUP BY c.name
ORDER BY total_cents DESC;
```

**Saída:** `Moradia 360000` · `Alimentação 90355` · `NULL (fatura quitada) 22500` · `Assinaturas 8970`.

**Por que importa:** o LEFT JOIN expõe lançamentos sem categoria em vez de escondê-los — dado não classificado é visível, não silencioso.

## 3 · Reconciliação: calculado × conferido

**Pergunta:** o saldo que o sistema calcula fecha com o saldo real informado?

```sql
SELECT a.name,
       s.snapshot_date,
       s.balance_cents AS conferido_cents,
       a.opening_balance_cents + COALESCE(SUM(CASE
           WHEN t.direction IN ('income','transfer_in') THEN t.amount_cents
           WHEN t.direction IN ('expense','transfer_out','bill_payment','adjustment')
                THEN -t.amount_cents END), 0) AS calculado_cents
FROM accounts a
JOIN account_balance_snapshots s ON s.account_id = a.id
LEFT JOIN transactions t
       ON t.account_id = a.id AND t.status = 'posted' AND t.occurred_on <= s.snapshot_date
GROUP BY a.id, s.id;
```

**Saída (trecho):**

```text
Banco Azul CC    2026-08-21 | conferido 125050 | calculado 908175   ← divergência real, surfaced
Carteira Digital 2026-03-25 | conferido 48050  | calculado 48050    ← fecha exato
Banco Verde CC   2026-08-21 | conferido 0      | calculado -340000
```

**Por que importa:** divergência é tratada como fato auditável (R1/INV-3), não como erro a esconder. O app mostra essa diferença na tríade calculado × projetado × conferido.

## 4 · Composição de faturas (total declarado vs entradas)

**Pergunta:** cada fatura fecha com a soma dos seus componentes?

```sql
SELECT b.bill_month,
       c.name AS cartao,
       b.total_amount_cents,
       COALESCE(SUM(e.amount_cents), 0) AS soma_entradas_cents,
       b.total_amount_cents - COALESCE(SUM(e.amount_cents), 0) AS delta_cents,
       b.status
FROM credit_card_bills b
JOIN credit_cards c ON c.id = b.credit_card_id
LEFT JOIN bill_entries e ON e.bill_id = b.id
GROUP BY b.id
ORDER BY b.bill_month;
```

**Saída:** todas as faturas do dataset com `delta_cents = 0`.

**Por que importa:** total importado da planilha e entradas normalizadas são fontes diferentes; o delta zero prova reconciliação interna do modelo cartão→fatura→entradas.

## 5 · Evolução de saldo acumulado (running total)

**Pergunta:** como o patrimônio líquido de caixa evoluiu mês a mês?

```sql
SELECT competence_month,
       SUM(net_cents) OVER (ORDER BY competence_month) AS saldo_acumulado_cents,
       net_cents
FROM (
  SELECT competence_month,
         SUM(CASE WHEN direction IN ('income','transfer_in') THEN amount_cents
                  WHEN direction IN ('expense','transfer_out','bill_payment','adjustment')
                       THEN -amount_cents END) AS net_cents
  FROM transactions
  WHERE status <> 'void'
  GROUP BY competence_month
);
```

**Saída:** `jun 194965 → jul 370745 → ago 568175`.

**Por que importa:** window function sobre agregação mensal — o mesmo cálculo que alimenta `opening(m+1) = closing(m)` (INV-2), expressível em uma query auditável.

## 6 · Qualidade de importação por lote

**Pergunta:** quantas linhas brutas cada arquivo trouxe e quantos erros sobreviveram ao dry-run?

```sql
SELECT b.filename,
       b.status,
       COUNT(DISTINCT r.id)                                   AS raw_rows,
       SUM(CASE WHEN i.severity = 'error' THEN 1 ELSE 0 END)  AS erros
FROM import_batches b
LEFT JOIN import_raw_rows r ON r.batch_id = b.id
LEFT JOIN import_issues  i ON i.raw_row_id = r.id
GROUP BY b.id
ORDER BY b.created_at DESC;
```

**Por que importa:** staging é proveniência versionada — dá para auditar qualquer lote (o que entrou, o que falhou, o que foi commitado) sem confundir linhas brutas com dinheiro commitado.
