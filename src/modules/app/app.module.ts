import { MailerModule } from '@nestjs-modules/mailer';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ThrottlerModule } from '@nestjs/throttler';
import { I18nModule } from 'nestjs-i18n';
import { S3Module } from 'nestjs-s3';

import { i18nModuleOption } from '../../common/setup/i18nModule';
import { mailerModuleOption } from '../../common/setup/mailerModule';
import { s3ModuleOption } from '../../common/setup/s3Module';
import { throttlerModuleOption } from '../../common/setup/throttlerModule';
import { validate } from '../../common/validators/env.validator';
import { AuthModule } from '../auth/auth.module';
import { CacheModule } from '../cache/cache.module';
import { ChatModule } from '../chat/chat.module';
import { CoupleModule } from '../couple/couple.module';
import { DatabaseModule } from '../database/database.module';
import { MatchingModule } from '../matching/matching.module';
import { NotificationModule } from '../notification/notification.module';
import { QuestionnaireModule } from '../questionnaire/questionnaire.module';
import { RealtimeDataModule } from '../realtimeData/realtimeData.module';
import { ScheduleModule } from '../schedule/schedule.module';
import { SearchingModule } from '../searching/searching.module';
import { UserModule } from '../user/user.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    AuthModule,
    UserModule,
    ChatModule,
    CacheModule,
    CoupleModule,
    MatchingModule,
    DatabaseModule,
    ScheduleModule,
    SearchingModule,
    NotificationModule,
    RealtimeDataModule,
    QuestionnaireModule,

    EventEmitterModule.forRoot(),
    S3Module.forRootAsync(s3ModuleOption),
    I18nModule.forRootAsync(i18nModuleOption),
    MailerModule.forRootAsync(mailerModuleOption),
    ConfigModule.forRoot({ isGlobal: true, validate }),
    ThrottlerModule.forRootAsync(throttlerModuleOption),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
