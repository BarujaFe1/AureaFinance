import fs from "node:fs";
import path from "node:path";
import type Database from "better-sqlite3";
import { DB_PATH } from "@/lib/constants";

export type MigrationResult = {
  applied: string[];
  skipped: string[];
};

function log(step: string, message: string) {
  process.stdout.write(`${step} ${message}\n`);
}

/**
 * SQLite has no block comments or `--` line comments inside statements in our
 * migration files, and no string literal carries a `;`, so stripping comments
 * before splitting keeps every statement reachable (the old splitter silently
 * dropped statements that started with a comment).
 */
export function splitStatements(sql: string): string[] {
  const withoutComments = sql
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.replace(/--.*$/, ""))
    .join("\n");
  return withoutComments
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function listMigrationFiles(migrationsDir: string): string[] {
  return fs.readdirSync(migrationsDir).filter((file) => file.endsWith(".sql")).sort();
}

/** Guard against ambiguous ordering: two files sharing the same numeric prefix. */
export function assertUniqueNumericPrefixes(files: string[]) {
  const seen = new Map<string, string>();
  for (const file of files) {
    const match = /^(\d+)_/.exec(file);
    if (!match) continue;
    const previous = seen.get(match[1]);
    if (previous) {
      throw new Error(`Prefixo de migration duplicado "${match[1]}_": ${previous} e ${file}. Renomeie para restaurar a ordem unívoca.`);
    }
    seen.set(match[1], file);
  }
}

export function ensureMigrationsTable(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS __migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL UNIQUE,
      applied_at INTEGER NOT NULL
    );
  `);
}

export function runMigrations(db: Database.Database, migrationsDir: string): MigrationResult {
  const files = listMigrationFiles(migrationsDir);
  assertUniqueNumericPrefixes(files);

  ensureMigrationsTable(db);
  const appliedSet = new Set(
    (db.prepare("SELECT filename FROM __migrations").all() as Array<{ filename: string }>).map((row) => row.filename)
  );

  const result: MigrationResult = { applied: [], skipped: [] };

  for (const file of files) {
    if (appliedSet.has(file)) {
      result.skipped.push(file);
      continue;
    }
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    const statements = splitStatements(sql);

    const tx = db.transaction(() => {
      for (const statement of statements) {
        try {
          db.exec(statement);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          // SQLite has no `ADD COLUMN IF NOT EXISTS`; re-running a migration whose
          // column already exists (legacy databases patched by ensureRuntimeSchema)
          // surfaces as "duplicate column name" and is safe to skip.
          if (/duplicate column name/i.test(message)) {
            log("↷", `${file}: ${message}`);
            continue;
          }
          throw error;
        }
      }
      db.prepare("INSERT INTO __migrations (filename, applied_at) VALUES (?, ?)").run(file, Date.now());
    });
    tx();
    result.applied.push(file);
  }

  return result;
}

async function main() {
  const resolved = path.resolve(process.cwd(), DB_PATH);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const { default: Database } = await import("better-sqlite3");
  const db = new Database(resolved);
  const migrationsDir = path.resolve(process.cwd(), "db/migrations");

  log("⏳", `Abrindo banco em ${resolved}`);
  const result = runMigrations(db, migrationsDir);
  for (const file of result.skipped) log("↷", `Pulando ${file} (já aplicada)`);
  for (const file of result.applied) log("✅", `Aplicada ${file}`);
  db.close();
  log("✅", `Banco pronto em ${resolved}`);
}

const isDirectRun = process.argv[1] && fs.existsSync(process.argv[1]) && path.resolve(process.argv[1]).endsWith(path.join("scripts", "migrate.ts"));
if (isDirectRun) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    process.stderr.write(`❌ Falha ao aplicar migrações: ${message}\n`);
    process.exit(1);
  });
}
