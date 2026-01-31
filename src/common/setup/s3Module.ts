import { ConfigModule, ConfigService } from '@nestjs/config';
import { S3ModuleAsyncOptions } from 'nestjs-s3';

import { Environment } from '../validators/env.validator';

export const s3ModuleOption: S3ModuleAsyncOptions = {
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: (configService: ConfigService) => ({
    config: {
      credentials: {
        accessKeyId: configService.get(Environment.S3_ACCESS_KEY_ID)!,
        secretAccessKey: configService.get(Environment.S3_SECRET_ACCESS_KEY)!,
      },
      region: configService.get(Environment.S3_REGION)!,
    },
  }),
};
