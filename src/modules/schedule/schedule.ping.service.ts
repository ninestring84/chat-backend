import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { RedLockCacheKey } from '../../common/constants/cacheLabel';
import { CacheService } from '../cache/cache.service';
import { ChatGateway } from '../chat/chat.gateway';
import { RealtimeDataGateway } from '../realtimeData/realtimeData.gateway';

@Injectable()
export class SchedulePingService {
  constructor(
    private readonly chatGateway: ChatGateway,
    private readonly realtimeGateway: RealtimeDataGateway,
    private readonly cacheService: CacheService,
  ) {}

  @Cron('45 * * * * *')
  async handleCron() {
    try {
      await this.cacheService.acquireLock({
        key: RedLockCacheKey.PING_LOCK,
      });

      this.chatGateway.ping();
      this.realtimeGateway.ping();
    } catch {
      return;
    }

    return;
  }
}
