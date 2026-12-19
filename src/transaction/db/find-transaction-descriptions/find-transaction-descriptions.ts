import { Types } from 'mongoose';

import { TransactionModel } from '@transaction/model';
import { TransactionDescriptionSuggestion } from '@transaction/schema';

export interface FindTransactionDescriptionsParams {
  ownerId: string;
  startDate: Date;
  limit: number;
}

/**
 * Aggregates distinct non-empty transaction descriptions for a user since `startDate`,
 * grouped case-insensitively and ordered by frequency then recency, with the most
 * common `(categoryId, transactionType)` pair for each description.
 */
export const findTransactionDescriptions = async ({
  ownerId,
  startDate,
  limit,
}: FindTransactionDescriptionsParams): Promise<TransactionDescriptionSuggestion[]> => {
  return TransactionModel.aggregate<TransactionDescriptionSuggestion>([
    {
      $match: {
        ownerId: new Types.ObjectId(ownerId),
        deletion: null,
        date: { $gte: startDate },
        description: { $type: 'string' },
        // Paired transactions (transfer, exchange) create two legs with the same
        // description; keep only the expense leg so each pair is counted once.
        $or: [
          { kind: { $nin: ['transfer', 'exchange'] } },
          { transactionType: 'expense' },
        ],
      },
    },
    {
      $addFields: {
        trimmedDescription: { $trim: { input: '$description' } },
      },
    },
    {
      $match: {
        trimmedDescription: { $ne: '' },
      },
    },
    {
      $sort: { date: -1, createdAt: -1 },
    },
    {
      $group: {
        _id: {
          normalizedDescription: { $toLower: '$trimmedDescription' },
          categoryId: '$categoryId',
          transactionType: '$transactionType',
        },
        pairCount: { $sum: 1 },
        latestDescription: { $first: '$trimmedDescription' },
        maxDate: { $max: '$date' },
        maxCreatedAt: { $max: '$createdAt' },
      },
    },
    {
      $sort: { pairCount: -1, maxDate: -1, maxCreatedAt: -1 },
    },
    {
      $group: {
        _id: '$_id.normalizedDescription',
        count: { $sum: '$pairCount' },
        description: { $first: '$latestDescription' },
        categoryId: { $first: '$_id.categoryId' },
        transactionType: { $first: '$_id.transactionType' },
        maxDate: { $max: '$maxDate' },
        maxCreatedAt: { $max: '$maxCreatedAt' },
      },
    },
    {
      $sort: { count: -1, maxDate: -1, maxCreatedAt: -1 },
    },
    {
      $limit: limit,
    },
    {
      $project: {
        _id: 0,
        description: 1,
        categoryId: {
          $cond: {
            if: { $ifNull: ['$categoryId', false] },
            then: { $toString: '$categoryId' },
            else: null,
          },
        },
        transactionType: { $ifNull: ['$transactionType', null] },
      },
    },
  ]);
};
