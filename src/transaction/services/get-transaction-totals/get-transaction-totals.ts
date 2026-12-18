import {
  fetchLatestRates,
  isValidCurrencyCode,
  USD_CURRENCY_CODE,
} from '@currency/services';
import {
  findTransactionTotalsByCurrency,
  findTransactionTotalsOverall,
} from '@transaction/db';
import { TransactionTotalsQuery } from '@transaction/schema';
import { buildTransactionFilterQuery } from '@transaction/services';

import {
  parseTotalsByCurrencyResult,
  parseTotalsOverallResult,
} from './parse-totals-result';

export async function getTransactionTotals(q: TransactionTotalsQuery, userId: string) {
  const filter = buildTransactionFilterQuery(q, userId);

  const [totalsOverall, totalsByCurrency] = await Promise.all([
    findTransactionTotalsOverall(filter),
    findTransactionTotalsByCurrency(filter),
  ]);

  const normalizedBaseCurrency = isValidCurrencyCode(q.baseCurrency)
    ? q.baseCurrency
    : undefined;

  // TODO: Normalization uses latest exchange rates instead of rates at each
  // transaction's date, so normalized totals are informative approximations.
  const latestRatesResponse =
    normalizedBaseCurrency && totalsByCurrency.length > 0
      ? await fetchLatestRates(
          [
            ...new Set(
              totalsByCurrency
                .map((item) => item._id.currency)
                .concat(normalizedBaseCurrency),
            ),
          ].filter((currency) => currency !== USD_CURRENCY_CODE),
        )
      : null;

  const latestRates = latestRatesResponse?.rates ?? null;
  const byCurrency = parseTotalsByCurrencyResult(totalsByCurrency, {
    baseCurrency: normalizedBaseCurrency,
    latestRates,
  });

  return {
    overall: parseTotalsOverallResult(totalsOverall, {
      baseCurrency: normalizedBaseCurrency,
      byCurrency,
      canNormalize: Boolean(normalizedBaseCurrency && latestRates),
    }),
    byCurrency,
  };
}
