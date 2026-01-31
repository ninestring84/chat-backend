import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nContext, I18nService } from 'nestjs-i18n';

import { I18nTranslations } from '../../localization/generated/i18n.generated';
import { DatabaseService } from '../../modules/database/database.service';
import {
  CustomError,
  CustomErrorCode,
  customStatusCode,
} from '../error/custom.error';
import { AuthenticatedSocket } from '../types/socket';
import { Environment, NodeEnvironment } from '../validators/env.validator';

@Catch()
export class WebsocketExceptionsFilter implements ExceptionFilter {
  constructor(
    private readonly database: DatabaseService,
    private readonly i18n: I18nService<I18nTranslations>,
    private readonly configService: ConfigService,
    // private readonly httpAdapterHost: HttpAdapterHost,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    try {
      const client = host.switchToWs().getClient<AuthenticatedSocket>();

      console.log('::::::::::::::::::::filter::::::::::::::::::::');

      // const { httpAdapter } = this.httpAdapterHost;
      // const { body, params, query, method, ip, user } =

      console.log(222, client?.data);
      console.log(333, client.handshake.query);

      const appVersion = Array.isArray(
        client?.handshake?.headers?.['X-App-Version'],
      )
        ? client.handshake.headers['X-App-Version'].at(0)
        : client?.handshake?.headers?.['X-App-Version'];

      const httpStatusCode =
        exception instanceof CustomError &&
        exception.code === CustomErrorCode.INTERNAL_SERVER_ERROR
          ? HttpStatus.BAD_REQUEST
          : exception instanceof HttpException
            ? exception.getStatus()
            : HttpStatus.INTERNAL_SERVER_ERROR;
      const statusCode =
        exception instanceof CustomError
          ? (customStatusCode[
              exception.code as keyof typeof customStatusCode
            ] ?? httpStatusCode)
          : httpStatusCode;

      const errorReply = {
        success: false,
        statusCode,
        message:
          exception instanceof CustomError
            ? this.i18n.t(`error.${exception.code}`, {
                lang: I18nContext.current()?.lang,
              })
            : HttpStatus[httpStatusCode],
      };

      client.emit(
        'exception', // 이벤트 이름
        errorReply,
      );

      if (
        this.configService.get(Environment.NODE_ENV) ===
          NodeEnvironment.LOCAL ||
        !(
          (exception instanceof CustomError &&
            exception.code !== CustomErrorCode.INTERNAL_SERVER_ERROR) ||
          exception instanceof NotFoundException
        )
      ) {
        console.log('❌ Filter::', '\x1b[33m', exception);
      }

      (async () => {
        if (
          exception instanceof CustomError &&
          exception.code !== CustomErrorCode.INTERNAL_SERVER_ERROR
        ) {
          await this.database.failLog.create({
            data: {
              ip: client?.handshake?.address,
              appVersion,
              status: statusCode,
              method: 'websocket',
              controller: exception.locationName?.controller,
              handler: exception.locationName?.handler,
              message: exception.code,
              request: '',
              reason: JSON.stringify(exception.reason),
              userId: client?.user?.id,
            },
            select: { id: true },
          });
        } else if (exception instanceof NotFoundException) {
          await this.database.notFoundErrorLog.create({
            data: {
              ip: client?.handshake?.address,
              appVersion,
              status: statusCode,
              method: 'websocket',
              controller: null,
              handler: null,
              request: '',
              reason: exception.message,
              userId: client?.user?.id,
            },
            select: { id: true },
          });
        } else {
          await this.database.errorLog.create({
            data: {
              ip: client?.handshake?.address,
              appVersion,
              status: statusCode,
              method: 'websocket',
              controller:
                exception instanceof CustomError
                  ? exception.locationName?.controller
                  : null,
              handler:
                exception instanceof CustomError
                  ? exception.locationName?.handler
                  : null,
              request: '',
              reason:
                exception instanceof CustomError
                  ? JSON.stringify(exception.reason)
                  : JSON.stringify(exception),
              userId: client?.user?.id,
            },
            select: { id: true },
          });
        }
      })().catch((error) =>
        console.log('⛔️ Fail to insert error/fail log :', error),
      );
    } catch (error) {
      console.log(
        `🆘 All Exception Filter error : ${error}`,
        JSON.stringify(error, undefined, 2),
      );
    }
  }
}
