import { Module } from '@nestjs/common';

import { CoupleController } from './couple.controller';
import { CoupleService } from './couple.service';

@Module({
  imports: [],
  controllers: [CoupleController],
  providers: [CoupleService],
})
export class CoupleModule {}
