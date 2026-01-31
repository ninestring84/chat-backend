import { MailerAsyncOptions } from '@nestjs-modules/mailer/dist/interfaces/mailer-async-options.interface';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { Environment } from '../validators/env.validator';

export const mailerModuleOption: MailerAsyncOptions = {
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: (configService: ConfigService) => ({
    transport: {
      host: 'smtp.gmail.com',
      port: 587,
      auth: {
        user: configService.get<string>(Environment.MAILER_USER),
        pass: configService.get<string>(Environment.MAILER_PASSWORD),
      },
      tls: {
        rejectUnauthorized: false,
      },
    },
    defaults: {
      from: '"COCOA" <c0c0asong1004@gmail.com>',
    },
  }),
};
