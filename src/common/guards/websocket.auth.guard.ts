import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import { CacheService } from '../../modules/cache/cache.service';
import { MetadataKey } from '../constants/authLabel';
import { AuthCacheKey } from '../constants/cacheLabel';
import { CustomError, CustomErrorCode } from '../error/custom.error';
import { AuthenticatedSocket } from '../types/socket';
import { Environment } from '../validators/env.validator';

@Injectable()
export class WebsocketAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly cacheService: CacheService,
    private readonly configService: ConfigService,
  ) {}
  #reflector = new Reflector();

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const client = context.switchToWs().getClient<AuthenticatedSocket>();

      const noAuth =
        this.#reflector.get<boolean>(
          MetadataKey.NO_AUTH_KEY,
          context.getClass(),
        ) ??
        this.#reflector.get<boolean>(
          MetadataKey.NO_AUTH_KEY,
          context.getHandler(),
        );

      if (noAuth) {
        return true;
      }

      const token = client?.handshake?.headers?.authorization?.replace(
        'Bearer ',
        '',
      );

      if (!token) {
        throw new CustomError(CustomErrorCode.INVALID_USER_TOKEN, {
          token,
        });
      }

      const tokenDecode = await this.jwtService.verifyAsync<{
        id: number;
        now: number;
        gender?: number | null;
      }>(token, {
        secret: this.configService.get(Environment.JWT_TOKEN),
      });

      if (!tokenDecode) {
        throw new CustomError(CustomErrorCode.INVALID_USER_TOKEN, {
          tokenDecode,
        });
      }

      const now = await this.cacheService.get({
        key: `${AuthCacheKey.USER_TOKEN}${tokenDecode?.id}`,
      });

      if (Number(now) !== tokenDecode?.now) {
        throw new CustomError(CustomErrorCode.INVALID_USER_TOKEN, {
          redisNow: now,
          tokenNow: tokenDecode?.now,
        });
      }

      if (Number(now) !== tokenDecode?.now) {
        throw new CustomError(CustomErrorCode.INVALID_USER_TOKEN, {
          redisNow: now,
          tokenNow: tokenDecode?.now,
        });
      }

      const gender =
        tokenDecode.gender ??
        (Number(
          await this.cacheService.get({
            key: `${AuthCacheKey.USER_GENDER}${tokenDecode?.id}`,
          }),
        ) ||
          null);

      client.user = {
        id: tokenDecode.id,
        gender,
      };

      return true;
    } catch (error) {
      throw new CustomError(
        CustomErrorCode.INVALID_USER_TOKEN,
        { error: error },
        {
          controller: context.getClass().name,
          handler: context.getHandler().name,
        },
      );
    }
  }
}
