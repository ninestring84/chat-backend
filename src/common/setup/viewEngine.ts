import { FastifyViewOptions } from '@nestjs/platform-fastify/interfaces/external';
import * as handlebars from 'handlebars';
import { join } from 'path';

export const viewOption: FastifyViewOptions = {
  engine: {
    handlebars: handlebars,
  },
  templates: join(__dirname, '../../../views'),
};
