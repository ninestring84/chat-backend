import { FastifyCorsOptions } from '@fastify/cors';

export const coresOption: FastifyCorsOptions = {
  origin: '*',
  credentials: true,
  preflight: true,
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
};
