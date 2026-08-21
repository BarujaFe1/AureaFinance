/**
 * db/client.ts bootstrap policy (regression).
 *
 * Module import must be read-only on an EMPTY database: schema bootstrap is
 * owned by `pnpm db:migrate`. Before this policy, `next build` workers each
 * ran the runtime DDL on a fresh DB and raced each other into SQLITE_BUSY,
 * leaving a partial schema that real migrations then had to tolerate.
 *
 * Legacy databases (schema from 0000 but missing runtime-added tables) keep
 * being patched on import — that compatibility behavior is intentional.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import Database from "better-sqlite3";

const repoRoot = path.resolve(__dirname, "..");
const tempDirs: string[] = [];

function makeTempDbPath(name: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aurea-client-"));
  tempDirs.push(dir);
  return path.join(dir, name);
}

async function importClient(dbPath: string) {
  process.env.DATABASE_URL = dbPath;
  vi.resetModules();
  const client = await import("../db/client");
  return client;
}

function domainTables(db: Database.Database) {
  return (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as Array<{ name: string }>)
    .map((row) => row.name)
    .filter((name) => !name.startsWith("sqlite_"))
    .sort();
}

afterAll(() => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

describe("db client bootstrap policy", () => {
  it("importing the client on an empty database creates no tables and no migrations journal", async () => {
    const dbPath = makeTempDbPath("empty.sqlite");
    const client = await importClient(dbPath);
    expect(domainTables(client.sqlite)).toEqual([]);
    client.sqlite.close();
  });

  it("importing the client on a legacy 0000 database still patches runtime tables", async () => {
    const dbPath = makeTempDbPath("legacy.sqlite");
    const raw = new Database(dbPath);
    raw.exec(fs.readFileSync(path.join(repoRoot, "db", "migrations", "0000_init.sql"), "utf8"));
    raw.close();

    const client = await importClient(dbPath);
    expect(client.tableExists("asset_value_snapshots")).toBe(true);
    expect(client.tableExists("entity_archives")).toBe(true);
    expect(client.tableExists("category_budgets")).toBe(true);
    client.sqlite.close();
  });
});
