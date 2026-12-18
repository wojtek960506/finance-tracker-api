import { getCrossRate, roundMoney } from '@currency/services';
import {
  TransactionSubcategoryTotals,
  TransactionTotalsByCurrency,
  TransactionTotalsByCurrencyObjDb,
  TransactionTotalsOverall,
  TransactionTotalsOverallObjDb,
} from '@transaction/routes/types';

type NormalizationOptions = {
  baseCurrency?: string;
  latestRates?: Record<string, string> | null;
};

const createDefaultSubcategoryTotals = (): TransactionSubcategoryTotals => ({
  totalAmount: 0,
  totalItems: 0,
  averageAmount: 0,
  maxAmount: 0,
  minAmount: 0,
});

export const parseTotalsByCurrencyResult = (
  totalsObjDb: TransactionTotalsByCurrencyObjDb[],
  normalization?: NormalizationOptions,
) => {
  const totalsByCurrencies: Record<string, TransactionTotalsByCurrency> = {};
  const { baseCurrency, latestRates } = normalization ?? {};
  const canNormalize = Boolean(baseCurrency && latestRates);
  const ratesCache = new Map<string, number | null>();

  totalsObjDb.forEach(({ _id, ...data }: TransactionTotalsByCurrencyObjDb) => {
    const { currency, transactionType } = _id;

    if (!totalsByCurrencies[currency]) {
      totalsByCurrencies[currency] = {
        totalItems: 0,
        expense: createDefaultSubcategoryTotals(),
        income: createDefaultSubcategoryTotals(),
      };
    }

    const subcategoryTotals: TransactionSubcategoryTotals = {
      ...(data as TransactionSubcategoryTotals),
    };

    if (canNormalize && baseCurrency && latestRates) {
      if (!ratesCache.has(currency)) {
        ratesCache.set(currency, getCrossRate(currency, baseCurrency, latestRates));
      }
      const rate = ratesCache.get(currency);
      if (rate != null) {
        subcategoryTotals.normalizedTotalAmount = roundMoney(
          subcategoryTotals.totalAmount * rate,
        );
      }
    }

    totalsByCurrencies[currency][transactionType as 'expense' | 'income'] =
      subcategoryTotals;

    const tmpTotalItems = totalsByCurrencies[currency].totalItems;
    totalsByCurrencies[currency].totalItems = tmpTotalItems + data.totalItems;
  });

  return totalsByCurrencies;
};

export const parseTotalsOverallResult = (
  totalsObjDb: TransactionTotalsOverallObjDb[],
  normalization?: {
    baseCurrency?: string;
    byCurrency: Record<string, TransactionTotalsByCurrency>;
    canNormalize: boolean;
  },
) => {
  const totalsOverall = {
    totalItems: 0,
    expense: { totalItems: 0 },
    income: { totalItems: 0 },
  } as TransactionTotalsOverall;

  let total = 0;
  totalsObjDb.forEach(({ _id, totalItems }: TransactionTotalsOverallObjDb) => {
    const { transactionType } = _id;

    totalsOverall[transactionType as 'expense' | 'income'] = { totalItems };
    total += totalItems;
  });

  totalsOverall.totalItems = total;

  if (normalization?.canNormalize && normalization.baseCurrency) {
    const currencyEntries = Object.values(normalization.byCurrency);
    if (currencyEntries.length > 0) {
      totalsOverall.normalizedBaseCurrency = normalization.baseCurrency;
      totalsOverall.expense.normalizedTotalAmount = roundMoney(
        currencyEntries.reduce(
          (sum, entry) => sum + (entry.expense.normalizedTotalAmount ?? 0),
          0,
        ),
      );
      totalsOverall.income.normalizedTotalAmount = roundMoney(
        currencyEntries.reduce(
          (sum, entry) => sum + (entry.income.normalizedTotalAmount ?? 0),
          0,
        ),
      );
    }
  }

  return totalsOverall;
};
