/**
 * Duplicate-import experiment (regression).
 *
 * Imports the exact same synthetic workbook twice and asserts the chosen
 * semantics: staging (batches/raw rows) is versioned provenance — it DOES
 * duplicate; committed money NEVER duplicates. Transactions dedupe by natural
 * signature (account|description|amount|date|direction); accounts, cards,
 * bills and net-worth snapshots upsert by their natural keys.
 *
 * Sheet headers avoid current inferTarget quirks: a "Cartões" sheet carrying
 * vencimento/fechamento columns is classified as card_bills, and a
 * transactions sheet with a "Conta" column is classified as accounts. The
 * transactions sheet therefore uses a "Carteira" column (unmapped), which
 * exercises the aggregate cash account fallback.
 *
 * All project modules are imported dynamically AFTER DATABASE_URL points at a
 * temp database, because db/client.ts resolves the path at module load.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Database from "better-sqlite3";
import * as XLSX from "xlsx";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "aurea-import-"));
process.env.DATABASE_URL = path.join(tempDir, "aurea.sqlite");

type ImportService = typeof import("../services/import.service");

let importService: ImportService;
let drizzleDb: typeof import("../db/client")["db"];
let sqlite: import("better-sqlite3").Database;

function buildSyntheticWorkbook(): ArrayBuffer {
  const workbook = XLSX.utils.book_new();

  const contas = [
    ["Nome da Conta", "Tipo", "Instituição", "Saldo Atual"],
    ["Conta Demo A", "checking", "Banco Demo", "100,00"],
    ["Conta Demo B", "savings", "Banco Demo", "250,50"]
  ];
  const cartoes = [
    ["Nome do Cartão", "Bandeira", "Limite", "Conta Pagadora"],
    ["Cartão Demo", "Demo Card", "5.000,00", "Conta Demo A"]
  ];
  const transacoes = [
    ["Data", "Descrição", "Valor", "Tipo", "Carteira"],
    ["2026-01-10", "Mercado Semanal", "50,00", "despesa", "Conta Demo A"],
    ["2026-01-15", "Salário Demo", "1.000,00", "receita", "Conta Demo A"]
  ];
  const faturas = [
    ["Cartão", "Mês", "Vencimento", "Fechamento", "Total", "Pago"],
    ["Cartão Demo", "2026-02", "2026-02-28", "2026-02-20", "300,00", "0,00"]
  ];

  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(contas), "Contas");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(cartoes), "Cartões");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(transacoes), "Transações");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(faturas), "Faturas");

  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
}

function moneyTotals() {
  return {
    accounts: sqlite.prepare("SELECT COUNT(*) AS qty FROM accounts").get() as { qty: number },
    accountSum: sqlite.prepare("SELECT COALESCE(SUM(opening_balance_cents), 0) AS total FROM accounts").get() as { total: number },
    cards: sqlite.prepare("SELECT COUNT(*) AS qty FROM credit_cards").get() as { qty: number },
    bills: sqlite.prepare("SELECT COUNT(*) AS qty, COALESCE(SUM(total_amount_cents), 0) AS total FROM credit_card_bills").get() as { qty: number; total: number },
    txnCount: sqlite.prepare("SELECT COUNT(*) AS qty FROM transactions").get() as { qty: number },
    txnSum: sqlite.prepare("SELECT direction, COALESCE(SUM(amount_cents), 0) AS total FROM transactions GROUP BY direction ORDER BY direction").all() as Array<{ direction: string; total: number }>
  };
}

beforeAll(async () => {
  const migrate = await import("../scripts/migrate");
  const client = await import("../db/client");
  importService = await import("../services/import.service");
  drizzleDb = client.db;
  sqlite = client.sqlite;

  const db = new Database(process.env.DATABASE_URL!);
  migrate.runMigrations(db, path.resolve(__dirname, "..", "db", "migrations"));
  db.close();
});

afterAll(() => {
  // Windows refuses to delete the file while the module-level SQLite
  // connection holds it open; best-effort cleanup only.
  try {
    sqlite?.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch {
    /* temp dir is left for the OS to reap */
  }
});

describe("duplicate import — same synthetic workbook committed twice", () => {
  const workbookBuffer = buildSyntheticWorkbook();

  it("Test A — first import commits accounts, cards, transactions and bills", async () => {
    const batchId = await importService.ingestWorkbook("demo.xlsx", workbookBuffer);
    const report = importService.commitBatch(batchId);
    expect(report.summary.issues).toBe(0);

    const totals = moneyTotals();
    // 2 imported accounts + 1 aggregate cash account for the unmapped wallet column.
    expect(totals.accounts.qty).toBe(3);
    expect(totals.cards.qty).toBe(1);
    expect(totals.txnCount.qty).toBe(2);
    expect(totals.bills.qty).toBe(1);
    expect(totals.txnSum).toEqual([
      { direction: "expense", total: 5_000 },
      { direction: "income", total: 100_000 }
    ]);
  });

  it("Test B — re-importing the identical file never duplicates money", async () => {
    const before = moneyTotals();
    const beforeRawRows = (sqlite.prepare("SELECT COUNT(*) AS qty FROM import_raw_rows").get() as { qty: number }).qty;

    const secondBatch = await importService.ingestWorkbook("demo.xlsx", workbookBuffer);
    const report = importService.commitBatch(secondBatch);
    expect(report.summary.issues).toBe(0);

    const after = moneyTotals();
    expect(after.accounts.qty).toBe(before.accounts.qty);
    expect(after.accountSum.total).toBe(before.accountSum.total);
    expect(after.cards.qty).toBe(before.cards.qty);
    expect(after.bills.qty).toBe(before.bills.qty);
    expect(after.bills.total).toBe(before.bills.total);
    expect(after.txnCount.qty).toBe(before.txnCount.qty);
    expect(after.txnSum).toEqual(before.txnSum);

    // Staging is provenance, not money: raw rows are re-recorded per batch.
    const afterRawRows = (sqlite.prepare("SELECT COUNT(*) AS qty FROM import_raw_rows").get() as { qty: number }).qty;
    expect(afterRawRows).toBe(beforeRawRows * 2);

    // Two distinct committed batches document the two import events.
    const batches = sqlite.prepare("SELECT COUNT(*) AS qty FROM import_batches WHERE status = 'committed'").get() as { qty: number };
    expect(batches.qty).toBe(2);
  });

  it("committing the same batch twice is rejected, not silently re-applied", async () => {
    const batchId = await importService.ingestWorkbook("demo-2.xlsx", workbookBuffer);
    importService.commitBatch(batchId);
    expect(() => importService.commitBatch(batchId)).toThrow(/já foi commitado/);
    expect(moneyTotals().txnCount.qty).toBe(2);
  });

  it("rows carry a content-hash fingerprint, not a payload dump", () => {
    const rows = sqlite.prepare("SELECT row_hash FROM import_raw_rows LIMIT 3").all() as Array<{ row_hash: string }>;
    for (const row of rows) {
      expect(row.row_hash).toMatch(/^[0-9a-f]{8}$/);
    }
  });
});

describe("import atomicity — no half-committed state", () => {
  it("a batch with validation issues throws and leaves zero committed rows", async () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet([
        ["Data", "Descrição", "Valor", "Tipo", "Carteira"],
        ["", "Lançamento sem data", "10,00", "despesa", "Conta Demo A"]
      ]),
      "Transações"
    );
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
    const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;

    const before = moneyTotals();
    const batchId = await importService.ingestWorkbook("invalid.xlsx", arrayBuffer);
    expect(() => importService.commitBatch(batchId)).toThrow(/dry-run encontrou/);

    const after = moneyTotals();
    expect(after.txnCount.qty).toBe(before.txnCount.qty);
    expect(after.accounts.qty).toBe(before.accounts.qty);
  });

  it("the transaction primitive commitBatch relies on rolls back on throw", () => {
    const rowBefore = (sqlite.prepare("SELECT COUNT(*) AS qty FROM tags").get() as { qty: number }).qty;

    expect(() =>
      drizzleDb.transaction(() => {
        drizzleDb.run("INSERT INTO tags (id, name, slug, color, created_at) VALUES ('tag_x', 'X', 'x', '#000', 1)");
        // Violates the unique slug of the row inserted above inside the same tx.
        drizzleDb.run("INSERT INTO tags (id, name, slug, color, created_at) VALUES ('tag_y', 'Y', 'x', '#000', 1)");
      })
    ).toThrow();

    const rowAfter = (sqlite.prepare("SELECT COUNT(*) AS qty FROM tags").get() as { qty: number }).qty;
    expect(rowAfter).toBe(rowBefore);
  });
});
