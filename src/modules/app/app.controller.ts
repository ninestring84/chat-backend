import { Controller, Get } from '@nestjs/common';
import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

import { NoAuth } from '../../common/decorators/noAuth.decorator';
import { AppService } from './app.service';
import { LogHealthCheckReply } from './dtos/app.reply';

@NoAuth()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {
    dayjs.extend(utc);
    dayjs.extend(timezone);
  }

  @Get()
  async healthCheck(): Promise<boolean> {
    return this.appService.healthCheck();
  }

  @Get('health')
  logHealthCheck(): LogHealthCheckReply {
    return this.appService.logHealthCheck();
  }
}
