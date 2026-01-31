import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { I18nContext } from 'nestjs-i18n';

import { User } from '../../common/decorators/user.decorator';
import { NotificationService } from './notification.service';

@ApiBearerAuth('token')
@ApiTags('notification API')
@UseGuards(ThrottlerGuard)
@Throttle({})
@Controller('notification')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @ApiResponse({
    type: Boolean,
    description: 'send notification',
  })
  @Post()
  async sendNotification(@User() user: Fastify.CurrentUser): Promise<boolean> {
    return this.notificationService.sendNotification(user, {
      title: 'title',
      body: 'body',
    });
  }

  @ApiResponse({
    type: Boolean,
    description: 'send notification',
  })
  @Get()
  test(@User() user: Fastify.CurrentUser): boolean {
    console.log(user);
    console.log('lllll', I18nContext.current()?.lang);
    return this.notificationService.test();
  }
}
