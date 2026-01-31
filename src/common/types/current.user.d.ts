import { FastifyRequest } from 'fastify/types/request';

import { Gender } from '../constants/userLabel';

global {
  namespace Fastify {
    interface Request extends FastifyRequest<any> {
      user?: CurrentUser;
    }

    interface CurrentUser {
      id: number;
      gender?: Gender | null;
    }
  }
}
