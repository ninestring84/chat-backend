import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, catchError, map } from 'rxjs';

import { DatabaseService } from '../../modules/database/database.service';
import { CustomError, CustomErrorCode } from '../error/custom.error';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly database: DatabaseService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const { body, params, query, method, user, ip } = context
      .switchToHttp()
      .getRequest<Fastify.Request>();

    const now = Date.now();

    return next.handle().pipe(
      map((data: unknown) => {
        if (typeof body === 'object' && body !== null && 'password' in body) {
          delete body.password;
        }

        (async () => {
          if ('healthCheck' !== context.getHandler().name) {
            await this.database.successLog.create({
              data: {
                ip,
                method: method,
                controller: context.getClass().name,
                handler: context.getHandler().name,
                request: JSON.stringify(
                  typeof body === 'object' && body !== null
                    ? body
                    : typeof params === 'object' &&
                        params !== null &&
                        Object.keys(params).length
                      ? params
                      : query,
                ),
                reply: JSON.stringify(data),
                elapsed: Date.now() - now,
                userId: user?.id,
              },
              select: { id: true },
            });
          }
        })().catch((error) =>
          console.log('⛔️ Fail to insert success log :', error),
        );

        return data;
      }),

      catchError((error) => {
        throw error instanceof CustomError
          ? new CustomError(error.code, error.reason, {
              controller: context.getClass().name,
              handler: context.getHandler().name,
            })
          : new CustomError(
              CustomErrorCode.INTERNAL_SERVER_ERROR,
              { error },
              {
                controller: context.getClass().name,
                handler: context.getHandler().name,
              },
            );
      }),
    );
  }
}
