import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { CacheModule } from '../cache/cache.module';
import { RealtimeDataModule } from '../realtimeData/realtimeData.module';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';

@Module({
  imports: [CacheModule, JwtModule, RealtimeDataModule],
  controllers: [ChatController],
  providers: [ChatService, ChatGateway],
  exports: [ChatService, ChatGateway],
})
export class ChatModule {}
