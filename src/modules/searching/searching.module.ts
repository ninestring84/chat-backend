import { Module } from '@nestjs/common';

import { ChatModule } from '../chat/chat.module';
import { SearchingController } from './searching.controller';
import { SearchingService } from './searching.service';

@Module({
  imports: [ChatModule],
  controllers: [SearchingController],
  providers: [SearchingService],
})
export class SearchingModule {}
