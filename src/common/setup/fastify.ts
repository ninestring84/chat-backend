import { FastifyAdapter } from '@nestjs/platform-fastify';

import { NodeEnvironment } from '../validators/env.validator';

export const fastifyAdapter: InstanceType<typeof FastifyAdapter> =
  new FastifyAdapter({
    logger: process.env.NODE_ENV === NodeEnvironment.LOCAL ? true : false,
    trustProxy: true,
  });
