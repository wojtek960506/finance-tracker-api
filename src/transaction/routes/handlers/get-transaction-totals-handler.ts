import { FastifyReply, FastifyRequest } from 'fastify';

import { AuthenticatedRequest } from '@shared/http';
import { TransactionTotalsQuery } from '@transaction/schema';
import { getTransactionTotals } from '@transaction/services';

export async function getTransactionTotalsHandler(
  req: FastifyRequest<{ Querystring: TransactionTotalsQuery }>,
  res: FastifyReply,
) {
  const userId = (req as AuthenticatedRequest).userId;
  const result = await getTransactionTotals(req.query, userId);
  return res.code(200).send(result);
}
