import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { CacheModule } from '../cache/cache.module';
import { RealtimeDataGateway } from './realtimeData.gateway';

@Module({
  imports: [CacheModule, JwtModule],
  controllers: [],
  providers: [RealtimeDataGateway],
  exports: [RealtimeDataGateway],
})
export class RealtimeDataModule {}
