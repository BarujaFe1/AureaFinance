import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import Database from "better-sqlite3";
import { assertUniqueNumericPrefixes, listMigrationFiles, runMigrations, splitStatements } from "../scripts/migrate";

const repoRoot = path.resolve(__dirname, "..");
const migrationsDir = path.join(repoRoot, "db", "migrations");

const EXPECTED_TABLES = [
  "accounts", "account_balance_snapshots", "categories", "subcategories", "tags",
  "transactions", "transaction_tags", "transfers", "recurring_rules", "recurring_occurrences",
  "credit_cards", "credit_card_bills", "card_purchases", "card_installments", "bill_entries",
  "reminders", "import_batches", "import_raw_rows", "import_mappings", "import_issues",
  "monthly_closings", "net_worth_summaries", "settings",
  "reserves", "stock_positions", "crypto_positions", "asset_trades", "net_worth_snapshots",
  "asset_value_snapshots", "entity_archives", "category_budgets"
];

const EXPECTED_INDEXES = [
  "accounts_slug_unique", "accounts_type_idx",
  "account_balance_snapshots_account_date_unique",
  "categories_slug_unique", "subcategories_category_idx", "subcategories_slug_unique",
  "tags_slug_unique",
  "transactions_account_idx", "transactions_occurred_on_idx", "transactions_competence_month_idx",
  "transactions_source_import_batch_idx",
  "transaction_tags_unique",
  "credit_cards_slug_unique",
  "credit_card_bills_card_month_unique", "credit_card_bills_due_on_idx",
  "card_installments_purchase_number_unique", "card_installments_bill_idx",
  "import_mappings_batch_sheet_unique",
  "monthly_closings_month_unique", "net_worth_summaries_month_unique",
  "recurring_occurrences_rule_due_unique",
  "reserves_name_unique", "stock_positions_ticker_unique", "crypto_positions_name_unique",
  "asset_trades_trade_date_idx", "net_worth_snapshots_date_unique",
  "asset_value_snapshots_type_asset_date_unique", "asset_value_snapshots_snapshot_date_idx",
  "entity_archives_entity_unique", "entity_archives_type_idx",
  "category_budgets_category_month_unique"
];

const tempDirs: string[] = [];

function makeTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aurea-migrations-"));
  tempDirs.push(dir);
  return dir;
}

function newDb(dir: string) {
  return new Database(path.join(dir, "aurea.sqlite"));
}

function tableNames(db: Database.Database) {
  return (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as Array<{ name: string }>)
    .map((row) => row.name)
    .filter((name) => !name.startsWith("sqlite_") && name !== "__migrations")
    .sort();
}

function indexNames(db: Database.Database) {
  return (db.prepare("SELECT name FROM sqlite_master WHERE type = 'index'").all() as Array<{ name: string }>)
    .map((row) => row.name)
    .filter((name) => !name.startsWith("sqlite_"))
    .sort();
}

afterAll(() => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

describe("M1 — empty database migrates to latest schema", () => {
  it("applies every migration in order and produces the full domain schema", () => {
    const dir = makeTempDir();
    const db = newDb(dir);
    const result = runMigrations(db, migrationsDir);
    expect(result.applied).toEqual(listMigrationFiles(migrationsDir));
    expect(result.skipped).toEqual([]);

    expect(tableNames(db)).toEqual([...EXPECTED_TABLES].sort());

    const settingsCols = (db.prepare("PRAGMA table_info(settings)").all() as Array<{ name: string }>).map((c) => c.name);
    expect(settingsCols).toContain("locale");
    expect(settingsCols).toContain("projection_months");

    const purchaseCols = (db.prepare("PRAGMA table_info(card_purchases)").all() as Array<{ name: string }>).map((c) => c.name);
    expect(purchaseCols).toContain("purchase_type");
    expect(purchaseCols).toContain("responsible");
    db.close();
  });
});

describe("M2 — migration replay is safe", () => {
  it("second run skips every file, registers nothing new and keeps schema identical", () => {
    const dir = makeTempDir();
    const db = newDb(dir);
    runMigrations(db, migrationsDir);
    const recorded = db.prepare("SELECT COUNT(*) AS qty FROM __migrations").get() as { qty: number };

    const replay = runMigrations(db, migrationsDir);
    expect(replay.applied).toEqual([]);
    expect(replay.skipped).toEqual(listMigrationFiles(migrationsDir));

    const recordedAfter = db.prepare("SELECT COUNT(*) AS qty FROM __migrations").get() as { qty: number };
    expect(recordedAfter.qty).toBe(recorded.qty);
    db.close();
  });
});

describe("M3 — incremental migration reaches latest", () => {
  it("database parked at 0000 migrates to latest without data loss", () => {
    const dir = makeTempDir();
    const partialDir = path.join(makeTempDir(), "migrations");
    fs.mkdirSync(partialDir, { recursive: true });
    for (const file of listMigrationFiles(migrationsDir)) {
      if (file.startsWith("0000")) fs.copyFileSync(path.join(migrationsDir, file), path.join(partialDir, file));
    }

    const db = newDb(dir);
    runMigrations(db, partialDir);

    const now = Date.now();
    db.prepare(
      "INSERT INTO accounts (id, name, slug, type, opening_balance_cents, include_in_net_worth, is_archived, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, 0, 0, ?, ?)"
    ).run("acc_legacy", "Conta Legada", "conta-legada", "checking", 12_345, now, now);

    const result = runMigrations(db, migrationsDir);
    expect(result.applied.length).toBeGreaterThan(1);
    expect(tableNames(db)).toEqual([...EXPECTED_TABLES].sort());

    const preserved = db.prepare("SELECT opening_balance_cents FROM accounts WHERE id = 'acc_legacy'").get() as { opening_balance_cents: number };
    expect(preserved.opening_balance_cents).toBe(12_345);
    db.close();
  });
});

describe("M4 — physical schema agrees with the Drizzle-declared expectations", () => {
  it("creates every index declared in db/schema.ts", () => {
    const dir = makeTempDir();
    const db = newDb(dir);
    runMigrations(db, migrationsDir);
    expect(indexNames(db)).toEqual([...EXPECTED_INDEXES].sort());
    db.close();
  });

  it("ensureRuntimeSchema compatibility targets already exist after migration", () => {
    const dir = makeTempDir();
    const db = newDb(dir);
    runMigrations(db, migrationsDir);
    const runtimeColumns: Array<[string, string]> = [
      ["recurring_rules", "destination_account_id"],
      ["card_purchases", "purchase_type"],
      ["card_purchases", "responsible"],
      ["transactions", "source_import_batch_id"],
      ["accounts", "source_import_batch_id"]
    ];
    for (const [table, column] of runtimeColumns) {
      const cols = (db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>).map((c) => c.name);
      expect(cols, `${table}.${column}`).toContain(column);
    }
    db.close();
  });
});

describe("M5 — migrations preserve committed data", () => {
  it("replay after inserts keeps rows intact", () => {
    const dir = makeTempDir();
    const db = newDb(dir);
    runMigrations(db, migrationsDir);

    const now = Date.now();
    db.prepare(
      "INSERT INTO settings (id, base_currency, theme_preference, user_display_name, is_onboarded, created_at, updated_at) VALUES ('main', 'BRL', 'system', 'Você', 0, ?, ?)"
    ).run(now, now);
    db.prepare(
      "INSERT INTO transactions (id, account_id, direction, status, description, amount_cents, occurred_on, competence_month, is_projected, created_at, updated_at) VALUES ('txn_keep', NULL, 'expense', 'posted', 'Persistir', 4242, '2026-01-15', '2026-01', 0, ?, ?)"
    ).run(now, now);

    runMigrations(db, migrationsDir);

    const txn = db.prepare("SELECT amount_cents, description FROM transactions WHERE id = 'txn_keep'").get() as { amount_cents: number; description: string };
    expect(txn.amount_cents).toBe(4242);
    expect(txn.description).toBe("Persistir");
    const settingsCount = db.prepare("SELECT COUNT(*) AS qty FROM settings WHERE id = 'main'").get() as { qty: number };
    expect(settingsCount.qty).toBe(1);
    db.close();
  });
});

describe("migration identity and ordering guards", () => {
  it("rejects two files sharing the same numeric prefix", () => {
    expect(() => assertUniqueNumericPrefixes(["0001_a.sql", "0001_b.sql"])).toThrow(/Prefixo de migration duplicado/);
    expect(() => assertUniqueNumericPrefixes(["0001_a.sql", "0002_b.sql"])).not.toThrow();
  });

  it("committed migrations keep unique numeric prefixes", () => {
    expect(() => assertUniqueNumericPrefixes(listMigrationFiles(migrationsDir))).not.toThrow();
  });

  it("splitStatements keeps statements that start with a comment", () => {
    const statements = splitStatements("-- header comment\nALTER TABLE t ADD COLUMN x TEXT;\n/* block */\nCREATE TABLE t (id TEXT);\n");
    expect(statements).toEqual(["ALTER TABLE t ADD COLUMN x TEXT", "CREATE TABLE t (id TEXT)"]);
  });

  it("no migration uses PostgreSQL-only ADD COLUMN IF NOT EXISTS", () => {
    for (const file of listMigrationFiles(migrationsDir)) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      expect(sql.includes("ADD COLUMN IF NOT EXISTS"), file).toBe(false);
    }
  });
});

describe("legacy database compatibility", () => {
  it("tolerates columns already added by ensureRuntimeSchema and still records the file", () => {
    const dir = makeTempDir();
    const db = newDb(dir);
    const initSql = fs.readFileSync(path.join(migrationsDir, "0000_init.sql"), "utf8");
    db.exec(initSql);
    db.exec("ALTER TABLE card_purchases ADD COLUMN purchase_type TEXT NOT NULL DEFAULT 'parcelado'");
    db.exec("ALTER TABLE settings ADD COLUMN locale TEXT NOT NULL DEFAULT 'pt-BR'");

    const result = runMigrations(db, migrationsDir);
    expect(result.applied).toContain("0001_csv_import_and_future.sql");
    expect(result.applied).toContain("0006_settings_onboarding_columns.sql");

    const purchaseCols = (db.prepare("PRAGMA table_info(card_purchases)").all() as Array<{ name: string }>).map((c) => c.name);
    expect(purchaseCols).toContain("responsible");
    const settingsCols = (db.prepare("PRAGMA table_info(settings)").all() as Array<{ name: string }>).map((c) => c.name);
    expect(settingsCols).toContain("projection_months");
    db.close();
  });
});
