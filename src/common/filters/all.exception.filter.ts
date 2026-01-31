import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost } from '@nestjs/core';
import { FastifyReply } from 'fastify/types/reply';
import { I18nContext, I18nService } from 'nestjs-i18n';

import { I18nTranslations } from '../../localization/generated/i18n.generated';
import { DatabaseService } from '../../modules/database/database.service';
import {
  CustomError,
  CustomErrorCode,
  customStatusCode,
} from '../error/custom.error';
import { Environment, NodeEnvironment } from '../validators/env.validator';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    private readonly database: DatabaseService,
    private readonly i18n: I18nService<I18nTranslations>,
    private readonly configService: ConfigService,
    private readonly httpAdapterHost: HttpAdapterHost,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    try {
      const ctx = host.switchToHttp();
      const request = ctx.getRequest<Fastify.Request>();
      const reply = ctx.getResponse<FastifyReply>();

      const { httpAdapter } = this.httpAdapterHost;
      const { body, params, query, method, ip, user } = request;
      const appVersion = Array.isArray(request?.headers?.['X-App-Version'])
        ? request.headers['X-App-Version'].at(0)
        : request?.headers?.['X-App-Version'];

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

      httpAdapter.reply(reply, errorReply, httpStatusCode);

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
        if (typeof body === 'object' && body !== null && 'password' in body) {
          delete body.password;
        }

        if (
          exception instanceof CustomError &&
          exception.code !== CustomErrorCode.INTERNAL_SERVER_ERROR
        ) {
          await this.database.failLog.create({
            data: {
              ip,
              appVersion,
              status: statusCode,
              method: method,
              controller: exception.locationName?.controller,
              handler: exception.locationName?.handler,
              message: exception.code,
              request: JSON.stringify(
                typeof body === 'object' && body !== null
                  ? body
                  : typeof params === 'object' &&
                      params !== null &&
                      Object.keys(params).length
                    ? params
                    : query,
              ),
              reason: JSON.stringify(exception.reason),
              userId: user?.id,
            },
            select: { id: true },
          });
        } else if (exception instanceof NotFoundException) {
          await this.database.notFoundErrorLog.create({
            data: {
              ip,
              appVersion,
              status: statusCode,
              method: method,
              controller: null,
              handler: null,
              request: JSON.stringify(
                typeof body === 'object' && body !== null
                  ? body
                  : typeof params === 'object' &&
                      params !== null &&
                      Object.keys(params).length
                    ? params
                    : query,
              ),
              reason: exception.message,
              userId: user?.id,
            },
            select: { id: true },
          });
        } else {
          await this.database.errorLog.create({
            data: {
              ip,
              appVersion,
              status: statusCode,
              method: method,
              controller:
                exception instanceof CustomError
                  ? exception.locationName?.controller
                  : null,
              handler:
                exception instanceof CustomError
                  ? exception.locationName?.handler
                  : null,
              request: JSON.stringify(
                typeof body === 'object' && body !== null
                  ? body
                  : typeof params === 'object' &&
                      params !== null &&
                      Object.keys(params).length
                    ? params
                    : query,
              ),
              reason:
                exception instanceof CustomError
                  ? JSON.stringify(exception.reason)
                  : JSON.stringify(exception),
              userId: user?.id,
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
