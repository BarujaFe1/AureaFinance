import { parseCurrencyToCents } from "@/lib/currency";

const NORMALIZED_DECIMAL = /^[+-]?\d*(?:\.\d+)?$/;

export function toCents(value: number | string): number {
  if (typeof value === "number") return Math.round(value * 100);

  const normalized = value
    .replace(/R\$/g, "")
    .replace(/\s/g, "")
    .replace(/\./g, "")
    .replace(/,/g, ".");

  if (!NORMALIZED_DECIMAL.test(normalized)) {
    throw new Error(`Valor monetário inválido: ${value}`);
  }
  return parseCurrencyToCents(value);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function formatCurrency(cents: number, locale = "pt-BR", currency = "BRL") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency
  }).format(fromCents(cents));
}

/**
 * Splits an integer-cents total into `parts` installments preserving the
 * exact sum (remainder cents go to the first installments). Works for
 * negative totals too (refunds/estornos): the remainder is computed by
 * subtraction so it is always in [0, parts).
 */
export function splitEvenly(totalCents: number, parts: number) {
  if (parts <= 0) throw new Error("parts must be greater than zero");
  const base = Math.floor(totalCents / parts);
  const remainder = totalCents - base * parts;

  return Array.from({ length: parts }, (_, index) => base + (index < remainder ? 1 : 0));
}
