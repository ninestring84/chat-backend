import { FastifyHelmetOptions } from '@fastify/helmet';

export const helmetOption: FastifyHelmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: [`'self'`],
      styleSrc: [
        `'self'`,
        `'unsafe-inline'`,
        'cdn.jsdelivr.net',
        'fonts.googleapis.com',
      ],
      connectSrc: [`'self'`, `unpkg.com`],
      fontSrc: [`'self'`, 'fonts.gstatic.com'],
      imgSrc: [
        `'self'`,
        'data:',
        'cdn.jsdelivr.net',
        'validator.swagger.io',
        'haru-image.s3.ap-northeast-1.amazonaws.com',
      ],
      scriptSrc: [`'self'`, `https: 'unsafe-inline'`, `cdn.jsdelivr.net`],
    },
  },
};
