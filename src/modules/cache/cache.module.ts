import { RedisModule } from '@nestjs-modules/ioredis';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { Environment } from '../../common/validators/env.validator';
import { CacheService } from './cache.service';

@Module({
  imports: [
    RedisModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'single',
        url: `redis://${configService.get(Environment.REDIS_HOST)}:${configService.get(Environment.REDIS_PORT)}`,
        options: {
          password: configService.get(Environment.REDIS_PASSWORD),
          readOnly: false, // Explicitly disable read-only mode
          retryStrategy: (times: number) => {
            // Retry connection with exponential backoff
            return Math.min(times * 50, 2000);
          },
        },
      }),
    }),
  ],
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheModule {}
