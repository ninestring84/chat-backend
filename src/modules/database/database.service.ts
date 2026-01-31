import {
  Injectable,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';

import {
  Environment,
  NodeEnvironment,
} from '../../common/validators/env.validator';

@Injectable()
export class DatabaseService
  extends PrismaClient
  implements OnModuleInit, OnApplicationShutdown
{
  constructor(readonly configService: ConfigService) {
    super({
      log:
        configService.get(Environment.NODE_ENV) === NodeEnvironment.LOCAL
          ? ['query', 'info', 'warn', 'error']
          : ['error'],
    });
  }

  async onApplicationShutdown(signal: string) {
    console.log('DatabaseService onApplicationShutdown signal: ', signal);
    await new Promise((resolve) => setTimeout(resolve, 1000));

    await this.$disconnect();
  }

  async onModuleInit() {
    await this.$connect();
  }
}
