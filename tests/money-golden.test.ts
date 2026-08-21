import { describe, expect, it } from "vitest";
import { formatCurrencyFromCents, parseCurrencyToCents } from "@/lib/currency";
import { formatCurrency, splitEvenly, toCents } from "@/lib/money";

describe("money policy — integer cents, exact string parsing", () => {
  it("parseia formato brasileiro com separador de milhar e decimal", () => {
    expect(parseCurrencyToCents("1.234,56")).toBe(123_456);
    expect(parseCurrencyToCents("0,10")).toBe(10);
    expect(parseCurrencyToCents("0,1")).toBe(10);
    expect(parseCurrencyToCents("10")).toBe(1_000);
    expect(parseCurrencyToCents("1.000")).toBe(100_000);
    expect(parseCurrencyToCents("R$ 90,50")).toBe(9_050);
  });

  it("parseia negativos (estornos/refunds) simetricamente", () => {
    expect(parseCurrencyToCents("-1.234,56")).toBe(-123_456);
    expect(parseCurrencyToCents("-0,01")).toBe(-1);
    expect(toCents("-50,00")).toBe(-5_000);
  });

  it("0,1 + 0,2 == 0,3 em centavos — sem erro de ponto flutuante no caminho string", () => {
    expect(parseCurrencyToCents("0,1") + parseCurrencyToCents("0,2")).toBe(parseCurrencyToCents("0,3"));
    expect(parseCurrencyToCents("0,3")).toBe(30);
  });

  it("somar dez '0,1' preserva centavos exatamente", () => {
    const sum = Array.from({ length: 10 }, () => parseCurrencyToCents("0,1")).reduce((acc, cents) => acc + cents, 0);
    expect(sum).toBe(100);
  });

  it("arredonda meio a cima na terceira casa decimal via matemática inteira", () => {
    // "1,005" é 100.5 centavos -> half-up -> 101 (o caminho float antigo dava 100).
    expect(parseCurrencyToCents("1,005")).toBe(101);
    expect(parseCurrencyToCents("1,004")).toBe(100);
    expect(parseCurrencyToCents("0,005")).toBe(1);
    expect(parseCurrencyToCents("0,004")).toBe(0);
  });

  it("número JS é aceito como fallback documentado (erro residual do IEEE-754)", () => {
    expect(parseCurrencyToCents(1234.56)).toBe(123_456);
    expect(parseCurrencyToCents(0.1 + 0.2)).toBe(30);
  });

  it("entradas vazias/inválidas: parser lenitivo retorna 0; toCents estrito lança", () => {
    expect(parseCurrencyToCents("")).toBe(0);
    expect(parseCurrencyToCents(null)).toBe(0);
    expect(parseCurrencyToCents(undefined)).toBe(0);
    expect(parseCurrencyToCents("abc")).toBe(0);
    expect(() => toCents("abc")).toThrow(/inválido/i);
  });

  it("roundtrip parse -> formato -> parse preserva centavos", () => {
    const cases = ["1.234,56", "0,01", "999.999,99", "-42,00"];
    for (const value of cases) {
      const cents = parseCurrencyToCents(value);
      const formatted = formatCurrencyFromCents(cents);
      const digits = formatted.replace(/\D/g, "");
      const roundTripped = Number.parseInt(digits, 10);
      expect(Math.abs(roundTripped) - Math.abs(cents)).toBe(0);
    }
    expect(formatCurrency(123_456)).toContain("1.234,56");
  });
});

describe("installments — every split reconciles to the purchase total", () => {
  it("divide preservando a soma exata com resto nas primeiras parcelas", () => {
    expect(splitEvenly(1_000, 3)).toEqual([334, 333, 333]);
    expect(splitEvenly(100_000, 3)).toEqual([33_334, 33_333, 33_333]);
    expect(splitEvenly(101, 2)).toEqual([51, 50]);
  });

  it("soma das parcelas sempre reconcilia com o total", () => {
    for (const total of [99, 100, 101, 9_999, 123_457]) {
      for (const parts of [1, 2, 3, 6, 12]) {
        const installments = splitEvenly(total, parts);
        expect(installments.reduce((acc, cents) => acc + cents, 0)).toBe(total);
      }
    }
  });

  it("parcelamento de total negativo (estorno) também reconcilia", () => {
    const installments = splitEvenly(-1_000, 3);
    expect(installments.reduce((acc, cents) => acc + cents, 0)).toBe(-1_000);
    expect(installments).toEqual([-333, -333, -334]);

    const even = splitEvenly(-900, 3);
    expect(even).toEqual([-300, -300, -300]);
  });

  it("rejeita divisor inválido", () => {
    expect(() => splitEvenly(100, 0)).toThrow();
  });
});
