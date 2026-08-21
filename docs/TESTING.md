# Testing

## Stack

- **Runner:** Vitest
- **Escopo principal:** domínio puro (`lib/money`, `lib/dates`, `lib/finance`, import mapping/validation, invariants)
- **Comando:** `pnpm test` (CI) · `pnpm test:watch` (dev)

## O que cobrimos hoje

| Arquivo | Foco |
|---|---|
| `tests/money.test.ts` | parse/format/split em centavos |
| `tests/money-golden.test.ts` | política de parsing inteiro-centavos (golden tests) |
| `tests/currency-settings.test.ts` | wiring de locale/currency |
| `tests/dates.test.ts` | ISO civil, add months/days |
| `tests/finance.spec.ts` | balance, installments, recurrence, closing |
| `tests/balance.test.ts` | invariantes de saldo |
| `tests/installments.test.ts` | geração de parcelas |
| `tests/recurrence.test.ts` | materialização |
| `tests/import-mapping.test.ts` | heurísticas de abas/colunas |
| `tests/import-validation.test.ts` | validação de linhas |
| `tests/import-idempotency.test.ts` | import duplicado é idempotente; falha no meio faz rollback atômico |
| `tests/invariants.test.ts` | conciliação / net worth conceitual |
| `tests/migrations.test.ts` | fresh install, replay e schema agreement das migrations SQLite |
| `tests/client-bootstrap.test.ts` | import do client em DB vazia é read-only (sem DDL) |

Suite atual: **14 arquivos / 116 testes** (`pnpm test`).

## Como rodar

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## Política

1. Bugs de domínio (money/dates/import) **devem** ganhar teste de regressão.
2. Preferir testes determinísticos sem SQLite quando o comportamento for puro.
3. Services com DB: preferir fixture temp SQLite em follow-ups (ainda gap consciente).
4. Não commitar dumps reais nem Money.xlsx pessoal para “fixar” import.

## Gaps conscientes

- Cobertura de `services/*` contra SQLite real ainda parcial (migrations/import já cobertos; demais services pendentes)
- Sem e2e Playwright (custo/benefício no MVP local-first)
- Sem testes de componentes React
