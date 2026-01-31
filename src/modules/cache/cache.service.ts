import { InjectRedis } from '@nestjs-modules/ioredis';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import Redis from 'ioredis';
import Redlock from 'redlock';

import { RedLockCacheKey } from '../../common/constants/cacheLabel';

interface PubSubMessage {
  topic: string;
  payload: unknown;
}

@Injectable()
export class CacheService implements OnModuleInit {
  private readonly redlock: Redlock;

  constructor(
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {
    this.redlock = new Redlock([this.redis], { retryCount: 0 });
  }

  // * redis connection 줄이기 위해 아래와 같이 진행
  async onModuleInit() {
    const subscriber = this.redis.duplicate();

    await subscriber.subscribe('PUB/SUB');

    subscriber.on('message', (_, message) => {
      try {
        const parsedMessage = JSON.parse(message) as PubSubMessage;

        if (parsedMessage?.topic) {
          this.eventEmitter.emit(parsedMessage.topic, {
            message: parsedMessage,
          });
        }
      } catch (error) {
        console.error('Failed to parse message:', error);
      }
    });
  }

  async publishMessage({
    message,
  }: {
    message: {
      topic: string;
      payload: unknown;
    };
  }) {
    await this.redis.publish('PUB/SUB', JSON.stringify(message));
  }

  async set({
    key,
    value,
    seconds,
  }: {
    key: string;
    value: string | Buffer | number;
    seconds: number | string;
  }) {
    return await this.redis.set(key, value, 'EX', seconds);
  }

  async get({ key }: { key: string }) {
    return await this.redis.get(key);
  }

  async del({ key }: { key: string }) {
    return await this.redis.del(key);
  }

  async acquireLock({
    key,
    ttl = 5000, // default to 5 seconds
  }: {
    key: RedLockCacheKey | string;
    ttl?: number;
  }) {
    return this.redlock.acquire([key], ttl);
  }
}
