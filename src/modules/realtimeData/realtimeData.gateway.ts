import {
  UseFilters,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsResponse,
} from '@nestjs/websockets';
import { I18nService } from 'nestjs-i18n';
import { from, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Server, Socket } from 'socket.io';

import {
  AuthCacheKey,
  RealtimeDataCacheKey,
} from '../../common/constants/cacheLabel';
import { ChatEvent } from '../../common/constants/chatLabel';
import { RealtimeEvent } from '../../common/constants/realtimeLabel';
import {
  CustomError,
  CustomErrorCode,
  customStatusCode,
} from '../../common/error/custom.error';
import { WebsocketExceptionsFilter } from '../../common/filters/websocket.exception.filter';
import { WebsocketAuthGuard } from '../../common/guards/websocket.auth.guard';
import { validationOption } from '../../common/setup/validation';
import { AuthenticatedSocket } from '../../common/types/socket';
import { Environment } from '../../common/validators/env.validator';
import { I18nTranslations } from '../../localization/generated/i18n.generated';
import { CacheService } from '../cache/cache.service';
import { DatabaseService } from '../database/database.service';

@WebSocketGateway({ namespace: 'realtime' })
export class RealtimeDataGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  constructor(
    private readonly jwtService: JwtService,
    private readonly cacheService: CacheService,
    private readonly configService: ConfigService,
    private readonly database: DatabaseService,
    private readonly i18n: I18nService<I18nTranslations>,
  ) {}

  @WebSocketServer()
  private readonly server: Server;

  afterInit() {
    console.log('realtimeData web socket server initialized ✅');
  }

  async handleConnection(client: Socket) {
    try {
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

      await this.cacheService.set({
        key: `${RealtimeDataCacheKey.REALTIME_SOCKET_ID}${tokenDecode?.id}`,
        value: client.id,
        seconds: 1000 * 60 * 60 * 12, // 12h
      });

      this.database.userActivity
        .upsert({
          where: {
            userId: tokenDecode.id,
          },
          update: {
            isOnline: true,
            updateTime: new Date(),
          },
          create: {
            userId: tokenDecode.id,
            isOnline: true,
            updateTime: new Date(),
          },
        })
        .catch((err) => {
          console.log('Error updating user activity:', err);
        });
    } catch (error) {
      console.log('Error in handleConnection:', error);
      client.emit('exception', {
        success: false,
        statusCode: customStatusCode[CustomErrorCode.INVALID_USER_TOKEN],
        message: this.i18n.t(`error.${CustomErrorCode.INVALID_USER_TOKEN}`),
      });
      client.removeAllListeners();
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    const token = client?.handshake?.headers?.authorization?.replace(
      'Bearer ',
      '',
    );

    const tokenDecode = token
      ? this.jwtService.decode<{
          id: number;
          now: number;
          gender?: number | null;
        }>(token)
      : null;

    if (tokenDecode) {
      await this.cacheService.del({
        key: `${RealtimeDataCacheKey.REALTIME_SOCKET_ID}${tokenDecode?.id}`,
      });

      this.database.userActivity
        .update({
          where: {
            userId: tokenDecode.id,
          },
          data: {
            isOnline: false,
            updateTime: new Date(),
          },
        })
        .catch((err) => {
          console.log('Error updating user activity:', err);
        });
    }
  }

  async sendHeart({
    userId,
    partnerId,
    timestamp,
  }: {
    userId: number;
    partnerId: number;
    timestamp: Date;
  }): Promise<void> {
    try {
      const partnerSocketId = await this.cacheService.get({
        key: `${RealtimeDataCacheKey.REALTIME_SOCKET_ID}${partnerId}`,
      });

      if (partnerSocketId) {
        this.server.to(partnerSocketId).emit(`${partnerId}`, {
          type: RealtimeEvent.HEART_RECEIVED,
          userId,
          timestamp: timestamp,
          data: {
            partnerId,
          },
        });
      }
    } catch (error) {
      console.error('Error sending heart(gateway):', error);
    }
  }

  async sendChatInvitation({
    userId,
    partnerId,
    timestamp,
  }: {
    userId: number;
    partnerId: number;
    timestamp: Date;
  }): Promise<void> {
    try {
      const partnerSocketId = await this.cacheService.get({
        key: `${RealtimeDataCacheKey.REALTIME_SOCKET_ID}${partnerId}`,
      });

      if (partnerSocketId) {
        this.server.to(partnerSocketId).emit(`${partnerId}`, {
          type: RealtimeEvent.CHAT_ROOM_INVITED,
          userId,
          timestamp,
          data: {
            partnerId,
          },
        });
      }
    } catch (error) {
      console.error('Error sending chat invitation(gateway):', error);
    }
  }

  @UseGuards(WebsocketAuthGuard)
  @UseFilters(WebsocketExceptionsFilter)
  @UsePipes(new ValidationPipe(validationOption))
  @SubscribeMessage('events')
  handleEvent(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: string,
  ): Observable<WsResponse<any>> {
    console.log(client.user);

    // 현재 client를 제외한 다른 모든 클라이언트에게 전송
    client.broadcast.emit('typing', {
      userId: client.user.id,
      timestamp: new Date(),
      number: 1,
    });

    // 현재 client한테만 전송
    client.emit('typing', {
      userId: client.user.id,
      timestamp: new Date(),
      number: 2,
    });

    return from([1]).pipe(map(() => ({ event: 'dddd', data })));
  }

  ping(): void {
    try {
      this.server.emit('ping', {
        type: ChatEvent.PING,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error sending ping(realtime gateway):', error);
    }

    return;
  }

  @SubscribeMessage('pong')
  pong(@ConnectedSocket() client: AuthenticatedSocket) {
    try {
      console.log('pong received from client(realtime gateway):', client.id);
    } catch (error) {
      console.error('Error in pong handler(realtime gateway):', error);
    }

    return;
  }
}
