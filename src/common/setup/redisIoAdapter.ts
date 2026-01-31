import { ConfigService } from '@nestjs/config';
import { NestFastifyApplication } from '@nestjs/platform-fastify';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { Server, ServerOptions } from 'socket.io';

import { Environment } from '../validators/env.validator';

export class RedisIoAdapter extends IoAdapter {
  constructor(
    app: NestFastifyApplication,
    private readonly configService: ConfigService,
  ) {
    super(app);
  }

  private adapterConstructor: ReturnType<typeof createAdapter>;

  async connectToRedis(): Promise<void> {
    const pubClient = createClient({
      url: `redis://${this.configService.get(Environment.REDIS_HOST)}:${this.configService.get(Environment.REDIS_PORT)}`,
      password: this.configService.get(Environment.REDIS_PASSWORD),
    });
    const subClient = pubClient.duplicate();

    await Promise.all([pubClient.connect(), subClient.connect()]);

    this.adapterConstructor = createAdapter(pubClient, subClient);

    pubClient.on('error', (err) => {
      console.log('Redis Pub Client Error:', err);
    });
    subClient.on('error', (err) => {
      console.log('Redis Sub Client Error:', err);
    });
  }

  createIOServer(port: number, options?: ServerOptions) {
    const server = super.createIOServer(port, options) as Server;
    server.adapter(this.adapterConstructor);

    return server;
  }
}
