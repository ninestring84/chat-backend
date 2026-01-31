import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerAsyncOptions } from '@nestjs/throttler';
import Redis from 'ioredis';

import { Environment, NodeEnvironment } from '../validators/env.validator';

export const throttlerModuleOption: ThrottlerAsyncOptions = {
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: (configService: ConfigService) => ({
    throttlers: [
      {
        ttl: 1000 * 60 * 60, // 1시간
        limit:
          configService.get(Environment.NODE_ENV) === NodeEnvironment.PRODUCTION
            ? 1000 // 1000회
            : 10000,
        blockDuration: 1000 * 60 * 60 * 12, // 12시간
      },
    ],
    storage: new ThrottlerStorageRedisService(
      new Redis({
        host: configService.get(Environment.REDIS_HOST),
        port: Number(configService.get(Environment.REDIS_PORT)),
        password: configService.get(Environment.REDIS_PASSWORD),
      }),
    ),
  }),
};
