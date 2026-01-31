import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import admin from 'firebase-admin';
import { I18nContext, I18nService } from 'nestjs-i18n';

import { Environment } from '../../common/validators/env.validator';
import { I18nTranslations } from '../../localization/generated/i18n.generated';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class NotificationService {
  constructor(
    private readonly database: DatabaseService,
    private readonly configService: ConfigService,
    private readonly i18n: I18nService<I18nTranslations>,
  ) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: this.configService.get(Environment.FIREBASE_PROJECT_ID),
        clientEmail: this.configService.get(Environment.FIREBASE_CLIENT_EMAIL),
        privateKey: this.configService
          .get<string>(Environment.FIREBASE_PRIVATE_KEY)
          ?.replace(/~/gm, '\n'),
      }),
    });
  }

  readonly NOTIFICATION_TEMPLATES = {
    NEW_MATCH: ({ lang }: { lang: string }) => ({
      title: this.i18n.t(`notification.NEW_MATCH_TITLE`, {
        lang,
      }),
      body: this.i18n.t(`notification.NEW_MATCH_BODY`, {
        lang,
      }),
    }),
    NEW_MESSAGE: ({
      lang,
      senderName,
      senderNickname,
    }: {
      lang: string;
      senderName: string;
      senderNickname: string;
    }) => ({
      title: this.i18n.t(`notification.NEW_MESSAGE_TITLE`, {
        lang,
      }),
      body: this.i18n.t(`notification.NEW_MESSAGE_BODY`, {
        lang,
        args: { senderName, senderNickname },
      }),
    }),
    SYSTEM_ANNOUNCEMENT: () => ({
      title: '시스템 공지',
      body: '{{announcementTitle}}',
    }),
  };

  test() {
    const notification = this.NOTIFICATION_TEMPLATES.NEW_MESSAGE({
      lang: I18nContext.current()?.lang || 'en',
      senderName: 'John Doe',
      senderNickname: 'Johnny',
    });

    console.log('ddd', notification);
    console.log('lllll', I18nContext.current()?.lang);

    return true;
  }

  async sendNotification(
    { id }: Fastify.CurrentUser,
    { title, body }: { title?: string; body: string },
  ): Promise<boolean> {
    const user = await this.database.user.findFirst({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });

    console.log('user', user);

    const result = await admin
      .messaging()
      .send({
        notification: {
          title,
          body,
        },
        android: {
          priority: 'high',
        },
        apns: {
          headers: {
            'apns-priority': '10',
          },
        },
        data: {},
        token:
          'cXt5VxZL9UuIuxkZBK99ef:APA91bELBUQOAv8Wd0V7uuQIYTt9VG1HQjzsA8fqvrNxXo_lJJ_EW26QQl9owD_NKEIUM8nkNTrqNSLp3ePCBaJeQiqx5Amb1nJ54qt70MNguqXnHgFXXoOZzsC5hh-X0hOG0nJutwu-',
      })
      .catch((error: unknown) => {
        console.log(error instanceof Error ? error.message : 'Unknown error');
        // Requested entity was not found.

        if (
          typeof error === 'object' &&
          error !== null &&
          'errorInfo' in error &&
          typeof error.errorInfo === 'object' &&
          error.errorInfo !== null &&
          'code' in error.errorInfo
        ) {
          return error.errorInfo.code as string;
        }

        return error instanceof Error ? error.message : 'Unknown error';
      });

    console.log('result', result);
    // success : projects/xxxx-app/messages/1747719556542235
    // failed : messaging/registration-token-not-registered
    return true;
  }
}
