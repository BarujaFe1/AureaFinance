import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { accountBalanceSnapshots, accounts, categories, creditCardBills, creditCards, cryptoPositions, netWorthSnapshots, recurringRules, reserves, settings, stockPositions, tags } from "@/db/schema";
import { parseCurrencyToCents } from "@/lib/currency";
import { nowTs } from "@/lib/dates";
import { slugify, uid } from "@/lib/utils";

// Seed 100% sintética: entidades e valores fictícios, determinísticos, alinhados
// ao dataset de demonstração de lib/money-bootstrap.ts. Nenhum dado real.
const now = nowTs();

function ensureMainSettings() {
  if (!db.select().from(settings).where(eq(settings.id, "main")).get()) {
    db.insert(settings).values({
      id: "main",
      baseCurrency: "BRL",
      themePreference: "dark",
      userDisplayName: "Você",
      isOnboarded: false,
      createdAt: now,
      updatedAt: now
    }).run();
  }
}

function ensureCategories() {
  for (const [name, kind, color] of [
    ["Salário", "income", "#2f855a"],
    ["Freelance", "income", "#22543d"],
    ["Moradia", "expense", "#7c83ff"],
    ["Alimentação", "expense", "#6366f1"],
    ["Transporte", "expense", "#4f46e5"],
    ["Assinaturas", "expense", "#71717a"],
    ["Investimentos", "neutral", "#0f766e"]
  ] as const) {
    const slug = slugify(name);
    if (!db.select().from(categories).where(eq(categories.slug, slug)).get()) {
      db.insert(categories).values({ id: uid("cat"), name, slug, kind, color, icon: "circle", createdAt: now, updatedAt: now }).run();
    }
  }
  for (const name of ["fixo", "essencial", "investimento", "familia"]) {
    const slug = slugify(name);
    if (!db.select().from(tags).where(eq(tags.slug, slug)).get()) {
      db.insert(tags).values({ id: uid("tag"), name, slug, color: "#71717a", createdAt: now }).run();
    }
  }
}

function ensureAccount(name: string, institution: string, color: string) {
  const slug = slugify(name);
  const existing = db.select().from(accounts).where(eq(accounts.slug, slug)).get();
  if (existing) return existing;
  const id = uid("acc");
  db.insert(accounts).values({
    id,
    name,
    slug,
    type: "checking",
    institution,
    openingBalanceCents: 0,
    color,
    notes: "Conta sintética de demonstração.",
    includeInNetWorth: true,
    isArchived: false,
    sortOrder: now,
    createdAt: now,
    updatedAt: now
  }).run();
  return db.select().from(accounts).where(eq(accounts.id, id)).get()!;
}

function ensureCard(definition: { name: string; slug: string; color: string; closeDay: number; dueDay: number; settlementAccountName: string; institution: string }) {
  const existing = db.select().from(creditCards).where(eq(creditCards.slug, definition.slug)).get();
  if (existing) return existing;
  const settlement = ensureAccount(definition.settlementAccountName, definition.institution, definition.color);
  const id = uid("card");
  db.insert(creditCards).values({
    id,
    name: definition.name,
    slug: definition.slug,
    brand: definition.name,
    network: definition.name,
    settlementAccountId: settlement.id,
    limitTotalCents: 0,
    closeDay: definition.closeDay,
    dueDay: definition.dueDay,
    color: definition.color,
    isArchived: false,
    createdAt: now,
    updatedAt: now
  }).run();
  return db.select().from(creditCards).where(eq(creditCards.id, id)).get()!;
}

function ensureBill(cardId: string, billMonth: string, closesDay: number, dueDay: number, amount: string) {
  const existing = db.select().from(creditCardBills).all().find((row) => row.creditCardId === cardId && row.billMonth === billMonth);
  if (existing) return;
  db.insert(creditCardBills).values({
    id: uid("bill"),
    creditCardId: cardId,
    billMonth,
    closesOn: `${billMonth}-${String(closesDay).padStart(2, "0")}`,
    dueOn: `${billMonth}-${String(dueDay).padStart(2, "0")}`,
    totalAmountCents: parseCurrencyToCents(amount),
    paidAmountCents: 0,
    status: "open",
    createdAt: now,
    updatedAt: now
  }).run();
}

function ensureAccountSnapshot(accountId: string, snapshotDate: string, amount: string, source = "seed") {
  const existing = db.select().from(accountBalanceSnapshots).all().find((row) => row.accountId === accountId && row.snapshotDate === snapshotDate);
  if (existing) return;
  db.insert(accountBalanceSnapshots).values({
    id: uid("snap"),
    accountId,
    snapshotDate,
    balanceCents: parseCurrencyToCents(amount),
    source,
    createdAt: now
  }).run();
}

function ensureReserve(name: string, amount: string) {
  const existing = db.select().from(reserves).all().find((row) => row.name === name);
  if (existing) return existing;
  const id = uid("res");
  db.insert(reserves).values({
    id,
    name,
    investedCents: parseCurrencyToCents(amount),
    previousValueCents: parseCurrencyToCents(amount),
    currentValueCents: parseCurrencyToCents(amount),
    totalProfitCents: 0,
    monthlyProfitCents: 0,
    accountId: null,
    createdAt: now,
    updatedAt: now
  }).run();
  return db.select().from(reserves).where(eq(reserves.id, id)).get()!;
}

function ensureStock(ticker: string, fullName: string, quantity: number, amount: string) {
  const existing = db.select().from(stockPositions).all().find((row) => row.ticker === ticker);
  if (existing) return existing;
  const id = uid("stk");
  db.insert(stockPositions).values({
    id,
    ticker,
    fullName,
    quantity,
    investedCents: parseCurrencyToCents(amount),
    previousCents: parseCurrencyToCents(amount),
    currentCents: parseCurrencyToCents(amount),
    resultTotalCents: 0,
    createdAt: now,
    updatedAt: now
  }).run();
  return db.select().from(stockPositions).where(eq(stockPositions.id, id)).get()!;
}

function ensureCrypto(name: string, quantity: number, amount: string) {
  const existing = db.select().from(cryptoPositions).all().find((row) => row.name === name);
  if (existing) return existing;
  const id = uid("cry");
  db.insert(cryptoPositions).values({
    id,
    name,
    quantity,
    investedCents: parseCurrencyToCents(amount),
    previousCents: parseCurrencyToCents(amount),
    currentCents: parseCurrencyToCents(amount),
    totalProfitCents: 0,
    createdAt: now,
    updatedAt: now
  }).run();
  return db.select().from(cryptoPositions).where(eq(cryptoPositions.id, id)).get()!;
}

function ensureDailyNetWorthSnapshot(date: string, totalCents: number) {
  const existing = db.select().from(netWorthSnapshots).where(eq(netWorthSnapshots.date, date)).get();
  if (existing) return;
  db.insert(netWorthSnapshots).values({
    id: uid("nws"),
    date,
    accountBalanceCents: 150_000,
    investment1Cents: 300_000,
    investment2Cents: totalCents - 450_000,
    totalCents,
    variationType: "seed",
    createdAt: now
  }).run();
}

function ensureRecurring(title: string, accountId: string, amount: string, nextRunOn: string, direction: "income" | "expense", notes = "") {
  const exists = db.select().from(recurringRules).all().find((row) => row.title === title);
  if (exists) return;
  db.insert(recurringRules).values({
    id: uid("rr"),
    accountId,
    categoryId: null,
    title,
    direction,
    frequency: "monthly",
    amountCents: parseCurrencyToCents(amount),
    startsOn: nextRunOn,
    endsOn: null,
    nextRunOn,
    autoPost: false,
    notes,
    isActive: true,
    createdAt: now,
    updatedAt: now
  }).run();
}

ensureMainSettings();
ensureCategories();

const bancoAzul = ensureAccount("Banco Azul CC", "Banco Azul", "#0ea5e9");
const bancoVerde = ensureAccount("Banco Verde CC", "Banco Verde", "#22c55e");

const cartaoAzul = ensureCard({ name: "Cartão Azul", slug: "cartao-azul", color: "#0ea5e9", closeDay: 20, dueDay: 28, settlementAccountName: "Banco Azul CC", institution: "Banco Azul" });
const cartaoVerde = ensureCard({ name: "Cartão Verde", slug: "cartao-verde", color: "#22c55e", closeDay: 10, dueDay: 18, settlementAccountName: "Banco Verde CC", institution: "Banco Verde" });

for (const [billMonth, amount] of [
  ["2026-03", "450,00"],
  ["2026-04", "300,00"],
  ["2026-05", "300,00"],
  ["2026-06", "225,00"],
  ["2026-07", "225,00"],
  ["2026-08", "225,00"]
] as const) ensureBill(cartaoAzul.id, billMonth, 20, 28, amount);

for (const [billMonth, amount] of [
  ["2026-03", "120,00"],
  ["2026-04", "90,00"],
  ["2026-05", "90,00"],
  ["2026-06", "90,00"],
  ["2026-07", "60,00"],
  ["2026-08", "60,00"]
] as const) ensureBill(cartaoVerde.id, billMonth, 10, 18, amount);

const currentMonth = new Date().toISOString().slice(0, 7);
ensureRecurring("Bônus Mensal Demo", bancoAzul.id, "1000,00", `${currentMonth}-13`, "income");
ensureRecurring("Internet Demo", bancoVerde.id, "89,90", `${currentMonth}-21`, "expense");
ensureRecurring("Academia Corpo", bancoAzul.id, "119,90", `${currentMonth}-25`, "expense", "CARD_RECURRING");

const today = new Date().toISOString().slice(0, 10);
ensureAccountSnapshot(bancoAzul.id, today, "1250,50");
ensureAccountSnapshot(bancoVerde.id, today, "0,00");
ensureReserve("Reserva de Emergência", "3500,00");
ensureReserve("Equipamentos Demo", "750,00");
ensureStock("DEMO3", "Energia Demo S.A.", 10, "1000,00");
ensureStock("VRDE4", "Varejo Verde Demo", 20, "900,00");
ensureCrypto("Bitcoin", 0.005, "1500,00");
ensureCrypto("Ethereum", 0.05, "1000,00");
ensureDailyNetWorthSnapshot(today, parseCurrencyToCents("15000,00"));

console.log("Seed sintética concluída (dataset de demonstração).");
