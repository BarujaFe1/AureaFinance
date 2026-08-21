/**
 * Synthetic bootstrap dataset for the public demo.
 *
 * Every account, card, bill, position and amount below is fictional and was
 * authored from scratch for this repository. It mirrors the structure of the
 * original "Money" spreadsheet (sheet inventory, entities and grains) so the
 * bootstrap flow exercises the same code paths, but no real financial data is
 * reproduced. Bills reconcile with their entries and dashboard hints reconcile
 * with the dataset sums.
 */

export type MoneyAccountSeed = {
  name: string;
  institution: string;
  type: "checking" | "savings" | "cash" | "investment" | "reserve" | "credit_card_settlement";
  openingBalanceCents: number;
  includeInNetWorth: boolean;
  notes: string;
};

export type MoneyCardSeed = {
  name: string;
  brand: string;
  network: string;
  limitAmountCents: number;
  closeDay: number;
  dueDay: number;
  settlementAccountName: string;
};

export type MoneyRecurringSeed = {
  title: string;
  amountCents: number;
  direction: "income" | "expense";
  frequency: "weekly" | "monthly" | "yearly";
  startsOn: string;
  nextRunOn: string;
  accountName: string;
  notes: string;
};

export type MoneyBillSeed = {
  cardSlug: string;
  billMonth: string;
  dueOn: string;
  closesOn: string;
  totalAmountCents: number;
};

export type MoneyBillEntrySeed = {
  cardSlug: string;
  dueOn: string;
  description: string;
  amountCents: number;
  entryType: "installment" | "recurring";
};

export type MoneyReserveSeed = {
  name: string;
  investedCents: number;
  previousValueCents: number;
  currentValueCents: number;
  totalProfitCents: number;
  yieldTotalPercent: number;
  monthlyProfitCents: number;
  yieldMonthlyPercent: number;
};

export type MoneyStockSeed = {
  ticker: string;
  fullName: string;
  quantity: number;
  investedCents: number;
  previousCents: number;
  currentCents: number;
  resultTotalCents: number;
  rentabilityTotalPercent: number | null;
};

export type MoneyCryptoSeed = {
  name: string;
  quantity: number;
  investedCents: number;
  previousCents: number;
  currentCents: number;
  totalProfitCents: number;
};

export type MoneyAssetTradeSeed = {
  action: "compra" | "venda";
  assetName: string;
  quantity: number;
  tradeDate: string;
  totalInitialCents: number;
  pricePerUnitInitialCents: number;
  totalCurrentCents: number;
  pricePerUnitCurrentCents: number;
  yieldPercent: number | null;
  descriptionText: string;
  isCompleted: boolean;
};

export type MoneySheetInventoryEntry = {
  name: string;
  rows: number;
  columns: number;
  sampleHeaders: string[];
};

export type MoneyNetWorthSummarySeed = {
  month: string;
  reservesCents: number;
  investmentsCents: number;
  debtsCents: number;
};

export type MoneyDashboardHints = {
  consolidatedAccountsCents: number;
  openBillsCents: number;
  nextRecurringWindowCents: number;
};

export type MoneyBootstrapDataset = {
  generatedAt: string;
  currency: string;
  locale: string;
  sheetInventory: MoneySheetInventoryEntry[];
  accounts: MoneyAccountSeed[];
  cards: MoneyCardSeed[];
  recurring: MoneyRecurringSeed[];
  cardBills: MoneyBillSeed[];
  cardEntries: MoneyBillEntrySeed[];
  reserves: MoneyReserveSeed[];
  stockPositions: MoneyStockSeed[];
  cryptoPositions: MoneyCryptoSeed[];
  assetTrades: MoneyAssetTradeSeed[];
  netWorthSummary: MoneyNetWorthSummarySeed;
  dashboardHints: MoneyDashboardHints;
};

export const moneyBootstrapDataset = {
  generatedAt: "2026-03-25",
  currency: "BRL",
  locale: "pt-BR",
  sheetInventory: [
    {
      name: "1. Acompanhamento Mensal",
      rows: 320,
      columns: 17,
      sampleHeaders: [
        "Data:",
        "Saldo de Hoje (25/03/2026)",
        "4930.50",
        "-1665.00",
        "Realidade do Dia (25/03) nos Próximos Meses",
        "2026-03-25 00:00:00",
        "12000.00",
        "0"
      ]
    },
    {
      name: "2. Visão Geral",
      rows: 210,
      columns: 21,
      sampleHeaders: [
        "Total",
        "Banco Azul",
        "Banco Verde",
        "Carteira Digital",
        "Corretora Demo",
        "Ações:"
      ]
    },
    {
      name: "3. Contas",
      rows: 90,
      columns: 68,
      sampleHeaders: [
        "Energia Demo",
        "DEMO3",
        "2026-03-25 00:00:00",
        "HOJE",
        "-125.00",
        "R",
        "2026-01-01 00:00:00",
        "CDBInvest"
      ]
    },
    {
      name: "4. Transações",
      rows: 40,
      columns: 12,
      sampleHeaders: [
        "Ação:",
        "CriptoMoeda:",
        "Quantidade:",
        "Data:",
        "Horário:",
        "Valor Inicial:",
        "Valor Inicial p/Unid",
        "Valor Final:"
      ]
    },
    {
      name: "5. Cartões",
      rows: 30,
      columns: 16,
      sampleHeaders: [
        "Cartão Azul",
        "Cartão Verde",
        "Cartão Azul",
        "Cartão Verde"
      ]
    },
    {
      name: "6. Planejamento Mensal",
      rows: 17,
      columns: 12,
      sampleHeaders: [
        "Incluir no Mês Atual?",
        "Incluir no Mês Seguinte?",
        "Incluir no Mês Posterior ao seguinte?",
        "Emoji",
        "Nome da Conta:",
        "Valor",
        " *Março*\n\n Cartão Azul: *R$ 450,00*\n - Notebook Demo (1/6) R$ 75,00\n - Academia Corpo R$ 120,00\n - Streaming Filmes R$ 30,00\n\n Cartão Verde: *R$ 120,00*\n - Streaming Música R$ 40,00\n - Jantar Demo R$ 80,00\n\n *Total Março: R$ 570,00*",
        " *Abril*\n\n Cartão Azul: *R$ 300,00*\n - Notebook Demo (2/6) R$ 75,00\n - Academia Corpo R$ 120,00\n - Streaming Filmes R$ 30,00\n\n Cartão Verde: *R$ 90,00*\n - Streaming Música R$ 40,00\n - Delivery Demo R$ 50,00\n\n *Total Abril: R$ 390,00*"
      ]
    },
    {
      name: "7. Resumo do Investimento",
      rows: 1,
      columns: 1,
      sampleHeaders: [
        "Resumo do Investimento:\n--- Ações ---\nEnergia Demo - DEMO3: Investido R$ 3.000,00 | Atual R$ 3.300,00\nVarejo Verde - VRDE4: Investido R$ 2.500,00 | Atual R$ 2.600,00\nFundo Demo - AZLQ11: Investido R$ 2.000,00 | Atual R$ 2.080,00\nTotal Ações: R$ 7.500,00 R$ 7.980,00\n--- Criptomoedas ---\nBitcoin: Investido R$ 1.500,00 | Atual R$ 1.650,00\nEthereum: Investido R$ 1.000,00 | Atual R$ 1.080,00\nTotal Cripto: R$ 2.500,00 R$ 2.730,00\n--- Reservas ---\nReserva de Emergência: Investido R$ 7.500,00 | Atual R$ 8.000,00\nViagem Demo: Investido R$ 2.000,00 | Atual R$ 2.100,00\nEquipamentos Demo: Investido R$ 1.200,00 | Atual R$ 1.300,00\nTotal Reservas: R$ 10.700,00 R$ 11.400,00\n--- Investimento Geral ---\nTotal Investido: R$ 20.700,00 | Total Atual: R$ 22.110,00"
      ]
    },
    {
      name: "8. Registro Diário",
      rows: 300,
      columns: 8,
      sampleHeaders: [
        "2026-01-05 00:00:00",
        "09:12:30",
        "4800.00"
      ]
    },
    {
      name: "9. Registro Diário de Investime",
      rows: 320,
      columns: 12,
      sampleHeaders: [
        "2026-01-05 00:00:00",
        "09:15:00",
        "9500.00",
        "8000.00",
        "1200.00",
        "18700.00",
        "19500.00"
      ]
    }
  ],
  accounts: [
    {
      name: "Banco Azul CC",
      institution: "Banco Azul",
      type: "checking",
      openingBalanceCents: 25_000,
      includeInNetWorth: true,
      notes: "Conta corrente para demonstração."
    },
    {
      name: "Banco Verde CC",
      institution: "Banco Verde",
      type: "checking",
      openingBalanceCents: 120_000,
      includeInNetWorth: true,
      notes: "Conta corrente para demonstração."
    },
    {
      name: "Carteira Digital CC",
      institution: "Carteira Digital",
      type: "checking",
      openingBalanceCents: 48_050,
      includeInNetWorth: true,
      notes: "Conta digital para demonstração."
    },
    {
      name: "Banco Verde CDB",
      institution: "Banco Verde",
      type: "investment",
      openingBalanceCents: 300_000,
      includeInNetWorth: true,
      notes: "Investimento rendendo na base da planilha demo."
    }
  ],
  cards: [
    {
      name: "Cartão Azul",
      brand: "Demo Card",
      network: "Clássico",
      limitAmountCents: 800_000,
      closeDay: 20,
      dueDay: 28,
      settlementAccountName: "Banco Azul CC"
    },
    {
      name: "Cartão Verde",
      brand: "Demo Card",
      network: "Essencial",
      limitAmountCents: 400_000,
      closeDay: 10,
      dueDay: 18,
      settlementAccountName: "Carteira Digital CC"
    }
  ],
  recurring: [
    {
      title: "Salário Demo",
      amountCents: 500_000,
      direction: "income",
      frequency: "monthly",
      startsOn: "2026-01-05",
      nextRunOn: "2026-04-05",
      accountName: "Banco Azul CC",
      notes: "Renda fictícia do dataset de demonstração."
    },
    {
      title: "Streaming Filmes",
      amountCents: 3_000,
      direction: "expense",
      frequency: "monthly",
      startsOn: "2026-01-10",
      nextRunOn: "2026-04-10",
      accountName: "Banco Azul CC",
      notes: "CARD_RECURRING"
    },
    {
      title: "Academia Corpo",
      amountCents: 12_000,
      direction: "expense",
      frequency: "monthly",
      startsOn: "2026-01-12",
      nextRunOn: "2026-04-12",
      accountName: "Banco Azul CC",
      notes: "CARD_RECURRING"
    },
    {
      title: "Streaming Música",
      amountCents: 4_000,
      direction: "expense",
      frequency: "monthly",
      startsOn: "2026-01-08",
      nextRunOn: "2026-04-08",
      accountName: "Carteira Digital CC",
      notes: "CARD_RECURRING"
    },
    {
      title: "Aluguel Demo",
      amountCents: 150_000,
      direction: "expense",
      frequency: "monthly",
      startsOn: "2026-01-06",
      nextRunOn: "2026-04-06",
      accountName: "Banco Verde CC",
      notes: ""
    },
    {
      title: "Internet Demo",
      amountCents: 9_990,
      direction: "expense",
      frequency: "monthly",
      startsOn: "2026-01-20",
      nextRunOn: "2026-04-20",
      accountName: "Banco Verde CC",
      notes: ""
    }
  ],
  cardBills: [
    { cardSlug: "cartao-azul", billMonth: "2026-03", dueOn: "2026-03-28", closesOn: "2026-03-20", totalAmountCents: 45_000 },
    { cardSlug: "cartao-azul", billMonth: "2026-04", dueOn: "2026-04-28", closesOn: "2026-04-20", totalAmountCents: 30_000 },
    { cardSlug: "cartao-azul", billMonth: "2026-05", dueOn: "2026-05-28", closesOn: "2026-05-20", totalAmountCents: 30_000 },
    { cardSlug: "cartao-azul", billMonth: "2026-06", dueOn: "2026-06-28", closesOn: "2026-06-20", totalAmountCents: 22_500 },
    { cardSlug: "cartao-azul", billMonth: "2026-07", dueOn: "2026-07-28", closesOn: "2026-07-20", totalAmountCents: 22_500 },
    { cardSlug: "cartao-azul", billMonth: "2026-08", dueOn: "2026-08-28", closesOn: "2026-08-20", totalAmountCents: 22_500 },
    { cardSlug: "cartao-verde", billMonth: "2026-03", dueOn: "2026-03-18", closesOn: "2026-03-10", totalAmountCents: 12_000 },
    { cardSlug: "cartao-verde", billMonth: "2026-04", dueOn: "2026-04-18", closesOn: "2026-04-10", totalAmountCents: 9_000 },
    { cardSlug: "cartao-verde", billMonth: "2026-05", dueOn: "2026-05-18", closesOn: "2026-05-10", totalAmountCents: 9_000 },
    { cardSlug: "cartao-verde", billMonth: "2026-06", dueOn: "2026-06-18", closesOn: "2026-06-10", totalAmountCents: 9_000 },
    { cardSlug: "cartao-verde", billMonth: "2026-07", dueOn: "2026-07-18", closesOn: "2026-07-10", totalAmountCents: 6_000 },
    { cardSlug: "cartao-verde", billMonth: "2026-08", dueOn: "2026-08-18", closesOn: "2026-08-10", totalAmountCents: 6_000 }
  ],
  cardEntries: [
    { cardSlug: "cartao-azul", dueOn: "2026-03-28", description: "Notebook Demo (1/6)", amountCents: 7_500, entryType: "installment" },
    { cardSlug: "cartao-azul", dueOn: "2026-03-28", description: "Academia Corpo", amountCents: 12_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-03-28", description: "Streaming Filmes", amountCents: 3_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-03-28", description: "Supermercado Demo", amountCents: 22_500, entryType: "installment" },
    { cardSlug: "cartao-azul", dueOn: "2026-04-28", description: "Notebook Demo (2/6)", amountCents: 7_500, entryType: "installment" },
    { cardSlug: "cartao-azul", dueOn: "2026-04-28", description: "Academia Corpo", amountCents: 12_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-04-28", description: "Streaming Filmes", amountCents: 3_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-04-28", description: "Farmácia Demo", amountCents: 7_500, entryType: "installment" },
    { cardSlug: "cartao-azul", dueOn: "2026-05-28", description: "Notebook Demo (3/6)", amountCents: 7_500, entryType: "installment" },
    { cardSlug: "cartao-azul", dueOn: "2026-05-28", description: "Academia Corpo", amountCents: 12_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-05-28", description: "Streaming Filmes", amountCents: 3_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-05-28", description: "Presente Demo", amountCents: 7_500, entryType: "installment" },
    { cardSlug: "cartao-azul", dueOn: "2026-06-28", description: "Notebook Demo (4/6)", amountCents: 7_500, entryType: "installment" },
    { cardSlug: "cartao-azul", dueOn: "2026-06-28", description: "Academia Corpo", amountCents: 12_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-06-28", description: "Streaming Filmes", amountCents: 3_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-07-28", description: "Notebook Demo (5/6)", amountCents: 7_500, entryType: "installment" },
    { cardSlug: "cartao-azul", dueOn: "2026-07-28", description: "Academia Corpo", amountCents: 12_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-07-28", description: "Streaming Filmes", amountCents: 3_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-08-28", description: "Notebook Demo (6/6)", amountCents: 7_500, entryType: "installment" },
    { cardSlug: "cartao-azul", dueOn: "2026-08-28", description: "Academia Corpo", amountCents: 12_000, entryType: "recurring" },
    { cardSlug: "cartao-azul", dueOn: "2026-08-28", description: "Streaming Filmes", amountCents: 3_000, entryType: "recurring" },
    { cardSlug: "cartao-verde", dueOn: "2026-03-18", description: "Streaming Música", amountCents: 4_000, entryType: "recurring" },
    { cardSlug: "cartao-verde", dueOn: "2026-03-18", description: "Jantar Demo", amountCents: 8_000, entryType: "installment" },
    { cardSlug: "cartao-verde", dueOn: "2026-04-18", description: "Streaming Música", amountCents: 4_000, entryType: "recurring" },
    { cardSlug: "cartao-verde", dueOn: "2026-04-18", description: "Delivery Demo", amountCents: 5_000, entryType: "installment" },
    { cardSlug: "cartao-verde", dueOn: "2026-05-18", description: "Streaming Música", amountCents: 4_000, entryType: "recurring" },
    { cardSlug: "cartao-verde", dueOn: "2026-05-18", description: "Delivery Demo", amountCents: 5_000, entryType: "installment" },
    { cardSlug: "cartao-verde", dueOn: "2026-06-18", description: "Streaming Música", amountCents: 4_000, entryType: "recurring" },
    { cardSlug: "cartao-verde", dueOn: "2026-06-18", description: "Delivery Demo", amountCents: 5_000, entryType: "installment" },
    { cardSlug: "cartao-verde", dueOn: "2026-07-18", description: "Streaming Música", amountCents: 4_000, entryType: "recurring" },
    { cardSlug: "cartao-verde", dueOn: "2026-07-18", description: "Delivery Demo", amountCents: 2_000, entryType: "installment" },
    { cardSlug: "cartao-verde", dueOn: "2026-08-18", description: "Streaming Música", amountCents: 4_000, entryType: "recurring" },
    { cardSlug: "cartao-verde", dueOn: "2026-08-18", description: "Delivery Demo", amountCents: 2_000, entryType: "installment" }
  ],
  reserves: [
    {
      name: "Reserva de Emergência",
      investedCents: 750_000,
      previousValueCents: 780_000,
      currentValueCents: 800_000,
      totalProfitCents: 50_000,
      yieldTotalPercent: 0.0667,
      monthlyProfitCents: 20_000,
      yieldMonthlyPercent: 0.0256
    },
    {
      name: "Viagem Demo",
      investedCents: 200_000,
      previousValueCents: 200_000,
      currentValueCents: 210_000,
      totalProfitCents: 10_000,
      yieldTotalPercent: 0.05,
      monthlyProfitCents: 10_000,
      yieldMonthlyPercent: 0.05
    },
    {
      name: "Equipamentos Demo",
      investedCents: 120_000,
      previousValueCents: 125_000,
      currentValueCents: 130_000,
      totalProfitCents: 10_000,
      yieldTotalPercent: 0.0833,
      monthlyProfitCents: 5_000,
      yieldMonthlyPercent: 0.04
    }
  ],
  stockPositions: [
    {
      ticker: "DEMO3",
      fullName: "Energia Demo S.A.",
      quantity: 30,
      investedCents: 300_000,
      previousCents: 310_000,
      currentCents: 330_000,
      resultTotalCents: 30_000,
      rentabilityTotalPercent: 0.1
    },
    {
      ticker: "VRDE4",
      fullName: "Varejo Verde Demo",
      quantity: 50,
      investedCents: 250_000,
      previousCents: 245_000,
      currentCents: 260_000,
      resultTotalCents: 10_000,
      rentabilityTotalPercent: 0.04
    },
    {
      ticker: "AZLQ11",
      fullName: "Fundo Imobiliário Demo",
      quantity: 20,
      investedCents: 200_000,
      previousCents: 205_000,
      currentCents: 208_000,
      resultTotalCents: 8_000,
      rentabilityTotalPercent: 0.04
    }
  ],
  cryptoPositions: [
    {
      name: "Bitcoin",
      quantity: 0.005,
      investedCents: 150_000,
      previousCents: 155_000,
      currentCents: 165_000,
      totalProfitCents: 15_000
    },
    {
      name: "Ethereum",
      quantity: 0.05,
      investedCents: 100_000,
      previousCents: 102_000,
      currentCents: 108_000,
      totalProfitCents: 8_000
    }
  ],
  assetTrades: [
    {
      action: "compra",
      assetName: "DEMO3",
      quantity: 10,
      tradeDate: "2025-11-10",
      totalInitialCents: 100_000,
      pricePerUnitInitialCents: 10_000,
      totalCurrentCents: 110_000,
      pricePerUnitCurrentCents: 11_000,
      yieldPercent: 0.1,
      descriptionText: "Compra de demonstração de 10 DEMO3 em 10/11/2025 por R$ 100,00 por unidade.",
      isCompleted: true
    },
    {
      action: "compra",
      assetName: "Bitcoin",
      quantity: 0.002,
      tradeDate: "2026-01-15",
      totalInitialCents: 60_000,
      pricePerUnitInitialCents: 3_000_000,
      totalCurrentCents: 66_000,
      pricePerUnitCurrentCents: 3_300_000,
      yieldPercent: 0.1,
      descriptionText: "Compra de demonstração de 0,002 Bitcoin em 15/01/2026.",
      isCompleted: true
    },
    {
      action: "venda",
      assetName: "VRDE4",
      quantity: 5,
      tradeDate: "2026-02-20",
      totalInitialCents: 25_000,
      pricePerUnitInitialCents: 5_000,
      totalCurrentCents: 26_000,
      pricePerUnitCurrentCents: 5_200,
      yieldPercent: 0.04,
      descriptionText: "Venda de demonstração de 5 VRDE4 em 20/02/2026.",
      isCompleted: true
    },
    {
      action: "compra",
      assetName: "Ethereum",
      quantity: 0.01,
      tradeDate: "2026-03-01",
      totalInitialCents: 22_000,
      pricePerUnitInitialCents: 2_200_000,
      totalCurrentCents: 21_600,
      pricePerUnitCurrentCents: 2_160_000,
      yieldPercent: -0.0182,
      descriptionText: "Compra de demonstração de 0,01 Ethereum em 01/03/2026.",
      isCompleted: true
    }
  ],
  netWorthSummary: {
    month: "2026-03",
    reservesCents: 800_000,
    investmentsCents: 1_200_000,
    debtsCents: 166_500
  },
  dashboardHints: {
    consolidatedAccountsCents: 493_050,
    openBillsCents: 166_500,
    nextRecurringWindowCents: 179_990
  }
} as const satisfies MoneyBootstrapDataset;

export function getMoneySheetByName(name: string) {
  return moneyBootstrapDataset.sheetInventory.find((sheet) => sheet.name === name) ?? null;
}
