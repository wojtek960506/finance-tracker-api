import { FastifyReply, FastifyRequest } from 'fastify';

import { AuthenticatedRequest } from '@shared/http';
import { TransactionDescriptionsQuery } from '@transaction/schema';
import { getTransactionDescriptions } from '@transaction/services';

export async function getTransactionDescriptionsHandler(
  req: FastifyRequest<{ Querystring: TransactionDescriptionsQuery }>,
  res: FastifyReply,
) {
  const userId = (req as AuthenticatedRequest).userId;
  const result = await getTransactionDescriptions(req.query, userId);
  return res.code(200).send(result);
}
