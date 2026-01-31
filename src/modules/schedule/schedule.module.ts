import { Module } from '@nestjs/common';
import { ScheduleModule as nestjsScheduleModule } from '@nestjs/schedule';

import { CacheModule } from '../cache/cache.module';
import { ChatModule } from '../chat/chat.module';
import { RealtimeDataModule } from '../realtimeData/realtimeData.module';
import { SchedulePingService } from './schedule.ping.service';

@Module({
  imports: [
    nestjsScheduleModule.forRoot(),
    ChatModule,
    RealtimeDataModule,
    CacheModule,
  ],
  providers: [SchedulePingService],
})
export class ScheduleModule {}
