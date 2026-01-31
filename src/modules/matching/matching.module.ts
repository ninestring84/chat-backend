import { Module } from '@nestjs/common';

import { RealtimeDataModule } from '../realtimeData/realtimeData.module';
import { MatchingController } from './matching.controller';
import { MatchingService } from './matching.service';

@Module({
  imports: [RealtimeDataModule],
  controllers: [MatchingController],
  providers: [MatchingService],
})
export class MatchingModule {}
