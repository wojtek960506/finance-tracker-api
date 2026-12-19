import { z } from 'zod/v4';

import { CurrencyCodeSchema } from '@currency/schema';
import { OBJECT_ID_REGEX, TRANSACTION_TYPES } from '@utils/consts';

const parseObjectIdList = (fieldName: string) =>
  z
    .string()
    .transform((value) => value.split(','))
    .refine(
      (values) => values.every((v) => OBJECT_ID_REGEX.test(v)),
      `Some value from \`${fieldName}\` doesn't have format of ObjectId`,
    );

const TransactionCommonQuerySchema = z.object({
  categoryIds: parseObjectIdList('categoryIds').optional(),
  paymentMethodIds: parseObjectIdList('paymentMethodIds').optional(),
  accountIds: parseObjectIdList('accountIds').optional(),
  excludeCategoryIds: parseObjectIdList('excludeCategoryIds').optional(),
  excludePaymentMethodIds: parseObjectIdList('excludePaymentMethodIds').optional(),
  excludeAccountIds: parseObjectIdList('excludeAccountIds').optional(),
});

export const TransactionFiltersQuerySchema = TransactionCommonQuerySchema.extend({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  minAmount: z.coerce.number().min(0).optional(),
  maxAmount: z.coerce.number().min(0).optional(),
  transactionType: z.enum([...TRANSACTION_TYPES]).optional(),
  currency: CurrencyCodeSchema.optional(),
});

export const TransactionQuerySchema = TransactionFiltersQuerySchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),

  sortBy: z.enum(['date', 'amount']).optional().default('date'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const TrashTransactionQuerySchema = TransactionFiltersQuerySchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z
    .enum(['deletedAt', 'purgeAt', 'date', 'amount'])
    .optional()
    .default('deletedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const TransactionStatisticsQuerySchema = TransactionCommonQuerySchema.extend({
  year: z.coerce.number().min(0).optional(),
  month: z.coerce.number().min(1).max(12).optional(),
  transactionType: z.enum([...TRANSACTION_TYPES]),
  currency: CurrencyCodeSchema,
});

const baseCurrencyField = z.preprocess((value) => {
  if (value == null) return undefined;

  const trimmed = String(value).trim().toUpperCase();
  return trimmed.length > 0 ? trimmed : undefined;
}, z.string().optional());

export const TransactionTotalsQuerySchema = TransactionFiltersQuerySchema.extend({
  baseCurrency: baseCurrencyField,
});

export const TransactionAccountStatisticsQuerySchema = TransactionFiltersQuerySchema.pick(
  {
    startDate: true,
    endDate: true,
    transactionType: true,
    currency: true,
  },
).extend({
  baseCurrency: baseCurrencyField,
});

export const TransactionDescriptionsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

export type TransactionQuery = z.infer<typeof TransactionQuerySchema>;
export type TransactionFiltersQuery = z.infer<typeof TransactionFiltersQuerySchema>;
export type TransactionTotalsQuery = z.infer<typeof TransactionTotalsQuerySchema>;
export type TrashTransactionQuery = z.infer<typeof TrashTransactionQuerySchema>;
export type TransactionStatisticsQuery = z.infer<typeof TransactionStatisticsQuerySchema>;
export type TransactionAccountStatisticsQuery = z.infer<
  typeof TransactionAccountStatisticsQuerySchema
>;
export type TransactionDescriptionsQuery = z.infer<
  typeof TransactionDescriptionsQuerySchema
>;
