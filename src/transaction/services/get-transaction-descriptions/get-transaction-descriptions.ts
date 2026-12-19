import { findTransactionDescriptions } from '@transaction/db';
import {
  TransactionDescriptionsQuery,
  TransactionDescriptionsResponse,
} from '@transaction/schema';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Returns frequent and recent transaction description suggestions for a user
 * within the requested lookback window.
 */
export async function getTransactionDescriptions(
  q: TransactionDescriptionsQuery,
  userId: string,
): Promise<TransactionDescriptionsResponse> {
  const startDate = new Date(Date.now() - q.days * MS_PER_DAY);

  return findTransactionDescriptions({
    ownerId: userId,
    startDate,
    limit: q.limit,
  });
}
