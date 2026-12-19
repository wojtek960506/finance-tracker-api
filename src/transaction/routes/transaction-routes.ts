import { FastifyInstance } from 'fastify';
import { z } from 'zod/v4';

import { authorizeAccessToken } from '@auth/services';
import {
  DeleteManyReply,
  DeleteManyReplySchema,
  FilteredResponse,
  ParamsJustId,
  ParamsJustIdSchema,
  UpdateManyReply,
  UpdateManyReplySchema,
} from '@shared/http';
import {
  TestTransactionsCreateDTO,
  TestTransactionsCreateResponse,
  TestTransactionsCreateResponseSchema,
  TestTransactionsCreateSchema,
  TransactionAccountStatisticsQuery,
  TransactionAccountStatisticsQuerySchema,
  TransactionBulkCreateDTO,
  TransactionBulkCreateSchema,
  TransactionDescriptionsQuery,
  TransactionDescriptionsQuerySchema,
  TransactionDescriptionsResponse,
  TransactionDescriptionsResponseSchema,
  TransactionDetailsResponseDTO,
  TransactionDetailsResponseSchema,
  TransactionExchangeDTO,
  TransactionExchangeResponseDTO,
  TransactionExchangeResponseSchema,
  TransactionExchangeSchema,
  TransactionInvestmentDTO,
  TransactionInvestmentResponseDTO,
  TransactionInvestmentResponseSchema,
  TransactionInvestmentSchema,
  TransactionQuery,
  TransactionQuerySchema,
  TransactionsResponseDTO,
  TransactionsResponseSchema,
  TransactionStandardDTO,
  TransactionStandardResponseDTO,
  TransactionStandardResponseSchema,
  TransactionStandardSchema,
  TransactionStatisticsQuery,
  TransactionStatisticsQuerySchema,
  TransactionTotalsQuery,
  TransactionTotalsQuerySchema,
  TransactionTransferDTO,
  TransactionTransferResponseDTO,
  TransactionTransferResponseSchema,
  TransactionTransferSchema,
  TrashedTransactionDetailsResponseDTO,
  TrashedTransactionDetailsResponseSchema,
  TrashedTransactionsResponseDTO,
  TrashedTransactionsResponseSchema,
  TrashTransactionQuery,
  TrashTransactionQuerySchema,
} from '@transaction/schema';
import { validateBody } from '@utils/validation';

import {
  createExchangeTransactionHandler,
  createInvestmentTransactionHandler,
  createStandardTransactionHandler,
  createTestTransactionsHandler,
  createTransactionsHandler,
  createTransferTransactionHandler,
  deleteTransactionHandler,
  deleteTransactionsHandler,
  deleteTrashedTransactionHandler,
  emptyTrashHandler,
  exportTransacionsHandler,
  getAccountStatisticsHandler,
  getTransactionDescriptionsHandler,
  getTransactionHandler,
  getTransactionsHandler,
  getTransactionStatisticsHandler,
  getTransactionTotalsHandler,
  getTrashedTransactionHandler,
  getTrashedTransactionsHandler,
  restoreTransactionHandler,
  restoreTransactionsHandler,
  updateExchangeTransactionHandler,
  updateInvestmentTransactionHandler,
  updateStandardTransactionHandler,
  updateTransferTransactionHandler,
} from './handlers';
import {
  AccountStatisticsResponse,
  TransactionStatisticsResponse,
  TransactionTotalsResponse,
} from './types';

export async function transactionRoutes(
  app: FastifyInstance & { withTypeProvider: <_T>() => any },
) {
  const FilteredTransactionsResponseSchema = z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number(),
    items: TransactionsResponseSchema,
  });

  const TransferResponseSchema = z.tuple([
    TransactionTransferResponseSchema,
    TransactionTransferResponseSchema,
  ]);

  const ExchangeResponseSchema = z.tuple([
    TransactionExchangeResponseSchema,
    TransactionExchangeResponseSchema,
  ]);

  const TransactionSubcategoryTotalsSchema = z.object({
    totalAmount: z.number(),
    totalItems: z.number(),
    averageAmount: z.number(),
    maxAmount: z.number(),
    minAmount: z.number(),
    normalizedTotalAmount: z.number().optional(),
  });

  const TransactionTotalsByCurrencySchema = z.object({
    totalItems: z.number(),
    expense: TransactionSubcategoryTotalsSchema,
    income: TransactionSubcategoryTotalsSchema,
  });

  const TransactionTotalsOverallSchema = z.object({
    totalItems: z.number(),
    expense: z.object({
      totalItems: z.number(),
      normalizedTotalAmount: z.number().optional(),
    }),
    income: z.object({
      totalItems: z.number(),
      normalizedTotalAmount: z.number().optional(),
    }),
    normalizedBaseCurrency: z.string().optional(),
  });

  const TransactionTotalsResponseSchema = z.object({
    byCurrency: z.record(z.string(), TransactionTotalsByCurrencySchema),
    overall: TransactionTotalsOverallSchema,
  });

  const TotalAmountAndItemsSchema = z.object({
    totalAmount: z.number(),
    totalItems: z.number(),
  });

  const TransactionStatisticsResponseSchema = z.union([
    TotalAmountAndItemsSchema,
    z.object({
      allTime: TotalAmountAndItemsSchema,
      monthly: z.record(z.string(), TotalAmountAndItemsSchema),
    }),
    z.object({
      allTime: TotalAmountAndItemsSchema,
      yearly: z.record(z.string(), TotalAmountAndItemsSchema),
    }),
  ]);

  const AccountStatisticsResponseSchema = z.object({
    currencies: z.array(
      z.object({
        currency: z.string(),
        totalAmount: z.number(),
        totalItems: z.number(),
        normalizedTotalAmount: z.number().optional(),
        accounts: z.array(
          z.object({
            accountId: z.string(),
            accountName: z.string(),
            accountType: z.enum(['user', 'system']),
            totalAmount: z.number(),
            totalItems: z.number(),
            normalizedTotalAmount: z.number().optional(),
          }),
        ),
      }),
    ),
    normalizedBaseCurrency: z.string().optional(),
    normalizedTotalAmount: z.number().optional(),
  });

  app.get<{
    Querystring: TransactionQuery;
    Reply: FilteredResponse<TransactionsResponseDTO>;
  }>(
    '/',
    {
      preHandler: [authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'List transactions',
        description: 'Return paginated transactions for the authenticated user.',
        querystring: TransactionQuerySchema,
        response: {
          200: FilteredTransactionsResponseSchema,
        },
      },
    },
    getTransactionsHandler,
  );

  app.get<{
    Querystring: TransactionDescriptionsQuery;
    Reply: TransactionDescriptionsResponse;
  }>(
    '/descriptions',
    {
      preHandler: [authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Get transaction descriptions',
        description:
          'Return distinct transaction descriptions ordered by frequency and recency.',
        querystring: TransactionDescriptionsQuerySchema,
        response: {
          200: TransactionDescriptionsResponseSchema,
        },
      },
    },
    getTransactionDescriptionsHandler,
  );

  app.get<{
    Querystring: TrashTransactionQuery;
    Reply: FilteredResponse<TrashedTransactionsResponseDTO>;
  }>(
    '/trash',
    {
      preHandler: [authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'List trashed transactions',
        description: 'Return paginated trashed transactions for the authenticated user.',
        querystring: TrashTransactionQuerySchema,
        response: {
          200: z.object({
            page: z.number(),
            limit: z.number(),
            total: z.number(),
            totalPages: z.number(),
            items: TrashedTransactionsResponseSchema,
          }),
        },
      },
    },
    getTrashedTransactionsHandler,
  );

  app.get(
    '/export',
    {
      preHandler: authorizeAccessToken(),
      schema: {
        tags: ['Transactions'],
        summary: 'Export transactions',
        description:
          'Export filtered transactions to CSV. Pagination parameters are accepted but ignored.',
        querystring: TransactionQuerySchema,
        response: {
          200: z.string(),
        },
      },
    },
    exportTransacionsHandler,
  );

  app.get<{
    Querystring: TransactionTotalsQuery;
    Reply: TransactionTotalsResponse;
  }>(
    '/totals',
    {
      preHandler: [authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Get transaction totals',
        description: 'Return totals grouped by currency and transaction type.',
        querystring: TransactionTotalsQuerySchema,
        response: {
          200: TransactionTotalsResponseSchema,
        },
      },
    },
    getTransactionTotalsHandler,
  );

  app.get<{
    Querystring: TransactionAccountStatisticsQuery;
    Reply: AccountStatisticsResponse;
  }>(
    '/statistics/accounts',
    {
      preHandler: [authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Get account balance statistics',
        description: 'Return transaction balances grouped by account and currency.',
        querystring: TransactionAccountStatisticsQuerySchema,
        response: {
          200: AccountStatisticsResponseSchema,
        },
      },
    },
    getAccountStatisticsHandler,
  );

  app.get<{
    Querystring: TransactionStatisticsQuery;
    Reply: TransactionStatisticsResponse;
  }>(
    '/statistics',
    {
      preHandler: [authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Get transaction statistics',
        description: 'Return statistics grouped by time period.',
        querystring: TransactionStatisticsQuerySchema,
        response: {
          200: TransactionStatisticsResponseSchema,
        },
      },
    },
    getTransactionStatisticsHandler,
  );

  app.get<{ Params: ParamsJustId; Reply: TrashedTransactionDetailsResponseDTO }>(
    '/trash/:id',
    {
      preHandler: authorizeAccessToken(),
      schema: {
        tags: ['Transactions'],
        summary: 'Get trashed transaction by id',
        description: 'Return a single trashed transaction by id.',
        params: ParamsJustIdSchema,
        response: {
          200: TrashedTransactionDetailsResponseSchema,
        },
      },
    },
    getTrashedTransactionHandler,
  );

  app.post<{ Params: ParamsJustId; Reply: UpdateManyReply }>(
    '/trash/:id/restore',
    {
      preHandler: authorizeAccessToken(),
      schema: {
        tags: ['Transactions'],
        summary: 'Restore trashed transaction',
        description:
          'Restore a trashed transaction by id. Linked transaction is restored as well.',
        params: ParamsJustIdSchema,
        response: {
          200: UpdateManyReplySchema,
        },
      },
    },
    restoreTransactionHandler,
  );

  app.post<{ Reply: UpdateManyReply }>(
    '/trash/restore',
    {
      preHandler: authorizeAccessToken(),
      schema: {
        tags: ['Transactions'],
        summary: 'Restore all trashed transactions',
        description: 'Restore all trashed transactions for the authenticated user.',
        response: {
          200: UpdateManyReplySchema,
        },
      },
    },
    restoreTransactionsHandler,
  );

  app.delete<{ Params: ParamsJustId; Reply: DeleteManyReply }>(
    '/trash/:id',
    {
      preHandler: authorizeAccessToken(),
      schema: {
        tags: ['Transactions'],
        summary: 'Delete trashed transaction permanently',
        description:
          'Permanently delete a trashed transaction by id. Linked transaction is deleted as well.',
        params: ParamsJustIdSchema,
        response: {
          200: DeleteManyReplySchema,
        },
      },
    },
    deleteTrashedTransactionHandler,
  );

  app.delete<{ Reply: DeleteManyReply }>(
    '/trash',
    {
      preHandler: authorizeAccessToken(),
      schema: {
        tags: ['Transactions'],
        summary: 'Empty trash',
        description:
          'Permanently delete all trashed transactions for the authenticated user.',
        response: {
          200: DeleteManyReplySchema,
        },
      },
    },
    emptyTrashHandler,
  );

  app.get<{ Params: ParamsJustId; Reply: TransactionDetailsResponseDTO }>(
    '/:id',
    {
      preHandler: authorizeAccessToken(),
      schema: {
        tags: ['Transactions'],
        summary: 'Get transaction by id',
        description: 'Return a single transaction by id.',
        params: ParamsJustIdSchema,
        response: {
          200: TransactionDetailsResponseSchema,
        },
      },
    },
    getTransactionHandler,
  );

  app.post<{ Body: TransactionStandardDTO; Reply: TransactionStandardResponseDTO }>(
    '/standard',
    {
      preHandler: [validateBody(TransactionStandardSchema), authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Create standard transaction',
        description: 'Create a standard transaction.',
        body: TransactionStandardSchema,
        response: {
          201: TransactionStandardResponseSchema,
        },
      },
    },
    createStandardTransactionHandler,
  );

  app.post<{ Body: TransactionBulkCreateDTO; Reply: TransactionsResponseDTO }>(
    '/bulk',
    {
      preHandler: [validateBody(TransactionBulkCreateSchema), authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Create transactions in bulk',
        description:
          'Create multiple transactions at once. Standard transactions create one entry, ' +
          'exchange and transfer transactions create linked pairs.',
        body: TransactionBulkCreateSchema,
        response: {
          201: TransactionsResponseSchema,
        },
      },
    },
    createTransactionsHandler,
  );

  app.post<{
    Body: TransactionExchangeDTO;
    Reply: [TransactionExchangeResponseDTO, TransactionExchangeResponseDTO];
  }>(
    '/exchange',
    {
      preHandler: [validateBody(TransactionExchangeSchema), authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Create exchange transaction',
        description: 'Create an exchange transaction (two linked entries).',
        body: TransactionExchangeSchema,
        response: {
          201: ExchangeResponseSchema,
        },
      },
    },
    createExchangeTransactionHandler,
  );

  app.post<{
    Body: TransactionTransferDTO;
    Reply: [TransactionTransferResponseDTO, TransactionTransferResponseDTO];
  }>(
    '/transfer',
    {
      preHandler: [validateBody(TransactionTransferSchema), authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Create transfer transaction',
        description: 'Create a transfer transaction (two linked entries).',
        body: TransactionTransferSchema,
        response: {
          201: TransferResponseSchema,
        },
      },
    },
    createTransferTransactionHandler,
  );

  app.post<{
    Body: TransactionInvestmentDTO;
    Reply: TransactionInvestmentResponseDTO;
  }>(
    '/investment',
    {
      preHandler: [validateBody(TransactionInvestmentSchema), authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Create investment transaction',
        description: 'Create an investment transaction linked to an instrument.',
        body: TransactionInvestmentSchema,
        response: {
          201: TransactionInvestmentResponseSchema,
        },
      },
    },
    createInvestmentTransactionHandler,
  );

  app.put<{
    Params: ParamsJustId;
    Body: TransactionStandardDTO;
    Reply: TransactionStandardResponseDTO;
  }>(
    '/standard/:id',
    {
      preHandler: [validateBody(TransactionStandardSchema), authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Update standard transaction',
        description: 'Update a standard transaction by id.',
        params: ParamsJustIdSchema,
        body: TransactionStandardSchema,
        response: {
          200: TransactionStandardResponseSchema,
        },
      },
    },
    updateStandardTransactionHandler,
  );

  app.put<{
    Params: ParamsJustId;
    Body: TransactionInvestmentDTO;
    Reply: TransactionInvestmentResponseDTO;
  }>(
    '/investment/:id',
    {
      preHandler: [validateBody(TransactionInvestmentSchema), authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Update investment transaction',
        description: 'Update an investment transaction by id.',
        params: ParamsJustIdSchema,
        body: TransactionInvestmentSchema,
        response: {
          200: TransactionInvestmentResponseSchema,
        },
      },
    },
    updateInvestmentTransactionHandler,
  );

  app.put<{
    Params: ParamsJustId;
    Body: TransactionTransferDTO;
    Reply: [TransactionTransferResponseDTO, TransactionTransferResponseDTO];
  }>(
    '/transfer/:id',
    {
      preHandler: [validateBody(TransactionTransferSchema), authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Update transfer transaction',
        description: 'Update a transfer transaction by id.',
        params: ParamsJustIdSchema,
        body: TransactionTransferSchema,
        response: {
          200: TransferResponseSchema,
        },
      },
    },
    updateTransferTransactionHandler,
  );

  app.put<{
    Params: ParamsJustId;
    Body: TransactionExchangeDTO;
    Reply: [TransactionExchangeResponseDTO, TransactionExchangeResponseDTO];
  }>(
    '/exchange/:id',
    {
      preHandler: [validateBody(TransactionExchangeSchema), authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Update exchange transaction',
        description: 'Update an exchange transaction by id.',
        params: ParamsJustIdSchema,
        body: TransactionExchangeSchema,
        response: {
          200: ExchangeResponseSchema,
        },
      },
    },
    updateExchangeTransactionHandler,
  );

  app.delete<{ Params: ParamsJustId; Reply: UpdateManyReply }>(
    '/:id',
    {
      preHandler: authorizeAccessToken(),
      schema: {
        tags: ['Transactions'],
        summary: 'Delete transaction',
        description: 'Move a transaction to trash by id.',
        params: ParamsJustIdSchema,
        response: {
          200: UpdateManyReplySchema,
        },
      },
    },
    deleteTransactionHandler,
  );

  // move all transactions of an authenticated user to trash
  app.delete<{ Reply: UpdateManyReply }>(
    '/',
    {
      preHandler: authorizeAccessToken(),
      schema: {
        tags: ['Transactions'],
        summary: 'Move all transactions to trash',
        description: 'Move all active transactions for the authenticated user to trash.',
        response: {
          200: UpdateManyReplySchema,
        },
      },
    },
    deleteTransactionsHandler,
  );

  // create test transactions for authenticated user (only when it has no transactions)
  app.post<{ Body?: TestTransactionsCreateDTO; Reply: TestTransactionsCreateResponse }>(
    '/test',
    {
      preHandler: [validateBody(TestTransactionsCreateSchema), authorizeAccessToken()],
      schema: {
        tags: ['Transactions'],
        summary: 'Create test transactions',
        description:
          'Create test transactions for the authenticated user (only if none exist).',
        body: TestTransactionsCreateSchema,
        response: {
          201: TestTransactionsCreateResponseSchema,
        },
      },
    },
    createTestTransactionsHandler,
  );
}
