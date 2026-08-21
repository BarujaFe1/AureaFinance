const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

let formatDefaults = { currency: "BRL", locale: "pt-BR" };

/**
 * Money policy: monetary values are INTEGER CENTS end to end (SQLite INTEGER
 * columns, Drizzle integer fields). Parsing from pt-BR decimal strings is
 * exact integer math over the decimal digits — no float multiplication —
 * with half-up rounding on the third decimal. Passing a JS number is still
 * accepted for callers holding computed floats, with the documented residual
 * IEEE-754 representation error; prefer strings at boundaries.
 */
export function configureCurrencyFormat(currency: string, locale: string) {
  formatDefaults = {
    currency: currency || "BRL",
    locale: locale || "pt-BR"
  };
}

export function getCurrencyFormatDefaults() {
  return formatDefaults;
}

const NORMALIZED_DECIMAL = /^([+-]?)(\d*)(?:\.(\d+))?$/;

function exactCentsFromDecimalString(normalized: string): number | null {
  const match = NORMALIZED_DECIMAL.exec(normalized);
  if (!match) return null;
  const [, sign, intPartRaw, decPartRaw] = match;
  if (!intPartRaw && !decPartRaw) return null;
  const units = Number.parseInt(intPartRaw || "0", 10) * 100;
  const decimals = (decPartRaw ?? "").padEnd(3, "0");
  const cents = Number.parseInt(decimals.slice(0, 2), 10);
  const halfUp = decimals.charCodeAt(2) >= 53 ? 1 : 0; // '5'
  const magnitude = units + cents + halfUp;
  return sign === "-" ? -magnitude : magnitude;
}

export function parseCurrencyToCents(input: string | number | null | undefined) {
  if (typeof input === "number") return Math.round(input * 100);
  if (!input) return 0;
  const normalized = input
    .toString()
    .trim()
    .replace(/\./g, "")
    .replace(/,/g, ".")
    .replace(/[^0-9.-]/g, "");
  const exact = exactCentsFromDecimalString(normalized);
  if (exact !== null) return exact;
  const numeric = Number(normalized);
  return Number.isFinite(numeric) ? Math.round(numeric * 100) : 0;
}

export function toSafeCents(input: string | number | null | undefined) {
  return parseCurrencyToCents(input);
}

export function formatCurrencyFromCents(cents: number, currency = formatDefaults.currency, locale = formatDefaults.locale) {
  if (currency === "BRL" && locale === "pt-BR") {
    return brl.format((cents ?? 0) / 100);
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency
  }).format((cents ?? 0) / 100);
}
