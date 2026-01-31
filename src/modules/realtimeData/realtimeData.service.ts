import {
  Injectable,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
// import { ConfigService } from '@nestjs/config/dist/config.service';

// import { CacheService } from '../cache/cache.service';
// import { DatabaseService } from '../database/database.service';

@Injectable()
export class RealtimeDataService
  implements OnModuleInit, OnApplicationShutdown
{
  constructor() {
    console.log('RealtimeDataService initialized');
  }

  onModuleInit() {
    console.log('test', process.pid);
  }

  onApplicationShutdown(signal: string) {
    console.log('test', process.pid);
    console.log('RealtimeDataService onApplicationShutdown signal: ', signal); // e.g. "SIGINT"
  }
}
