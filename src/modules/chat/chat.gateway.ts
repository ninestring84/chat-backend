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
} from '@nestjs/websockets';
import { I18nService } from 'nestjs-i18n';
import { Server, Socket } from 'socket.io';

import { AuthCacheKey, ChatCacheKey } from '../../common/constants/cacheLabel';
import { ChatEvent, ChatMessageType } from '../../common/constants/chatLabel';
import { Retry } from '../../common/decorators/retry.decorator';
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
import { ChatArgs, ChatMessageData, ChatMessageIdData } from './dtos/chat.args';

@WebSocketGateway({ namespace: 'chat' })
export class ChatGateway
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
    console.log('chat web socket server initialized ✅');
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

      await this.cacheService.set({
        key: `${ChatCacheKey.CHAT_SOCKET_ID}${tokenDecode?.id}`,
        value: client.id,
        seconds: 1000 * 60 * 60 * 12, // 12h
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
    console.log('handleDisconnect - user id:', client.id);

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
        key: `${ChatCacheKey.CHAT_SOCKET_ID}${tokenDecode?.id}`,
      });
    }
  }

  @UseGuards(WebsocketAuthGuard)
  @UseFilters(WebsocketExceptionsFilter)
  @UsePipes(new ValidationPipe(validationOption))
  @SubscribeMessage('chat')
  async handleMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: ChatArgs,
  ) {
    const chatRoom = await this.database.chatRoom.findFirst({
      where: { id: payload.roomId },
      select: {
        id: true,
        userId: true,
        partnerId: true,
      },
    });

    if (
      !chatRoom ||
      (chatRoom.userId !== client.user.id &&
        chatRoom.partnerId !== client.user.id)
    ) {
      throw new CustomError(CustomErrorCode.NOT_EXIST_CHAT_ROOM, {
        type: payload.type,
        roomId: payload.roomId,
        user: client.user,
        userId: chatRoom?.userId,
        partnerId: chatRoom?.partnerId,
      });
    }

    const partnerSocketId = await this.cacheService.get({
      key: `${ChatCacheKey.CHAT_SOCKET_ID}${chatRoom.userId === client.user.id ? chatRoom.partnerId : chatRoom.userId}`,
    });

    if (
      payload.type === ChatEvent.SEND_MESSAGE &&
      payload.data instanceof ChatMessageData
    ) {
      const message = await this.saveChatMessage({
        roomId: chatRoom.id,
        userId: client.user.id,
        messageType: payload.data?.messageType,
        content: payload.data?.content,
      });

      await this.database.chatUserActivity.updateMany({
        where: {
          userId: client.user.id,
          roomId: chatRoom.id,
        },
        data: { lastChatMessageId: message.sequence, updateTime: new Date() },
      });

      return this.server
        .to([`${partnerSocketId}`, client.id])
        ?.emit(`${chatRoom.id}`, {
          type: payload.type,
          roomId: payload.roomId,
          userId: client.user.id,
          timestamp: message.createTime,
          data: {
            messageId: message.sequence,
            messageType: payload.data?.messageType,
            content: payload.data?.content,
          },
        });
    }

    if (
      payload.type === ChatEvent.READ_MESSAGE &&
      payload.data instanceof ChatMessageIdData
    ) {
      const chatUserActivity = await this.database.chatUserActivity.findFirst({
        where: {
          userId: client.user.id,
          roomId: chatRoom.id,
        },
        select: {
          id: true,
          lastChatMessageId: true,
        },
      });

      const lastChatMessageId =
        chatUserActivity?.lastChatMessageId &&
        chatUserActivity?.lastChatMessageId > payload.data.readChatMessageId
          ? chatUserActivity?.lastChatMessageId
          : payload.data.readChatMessageId;

      const updateTime = new Date();

      if (lastChatMessageId !== chatUserActivity?.lastChatMessageId) {
        await this.database.chatUserActivity.update({
          where: { id: chatUserActivity?.id },
          data: { lastChatMessageId, updateTime },
          select: { id: true },
        });
      }

      return this.server.to(`${partnerSocketId}`)?.emit(`${chatRoom.id}`, {
        type: payload.type,
        roomId: payload.roomId,
        userId: client.user.id,
        timestamp: updateTime,
        data: {
          readChatMessageId: lastChatMessageId,
        },
      });
    }

    if (
      payload.type === ChatEvent.TYPING ||
      payload.type === ChatEvent.TYPING_STOP
    ) {
      return this.server.to(`${partnerSocketId}`)?.emit(`${chatRoom.id}`, {
        type: payload.type,
        roomId: payload.roomId,
        userId: client.user.id,
        timestamp: new Date(),
      });
    }

    return true;
  }

  @Retry({ attempts: 5, delay: 100 })
  private async saveChatMessage({
    roomId,
    userId,
    content,
    messageType,
  }: {
    roomId: number;
    userId: number;
    content: string;
    messageType: ChatMessageType;
  }): Promise<{ sequence: number; createTime: Date }> {
    const lastMessage = await this.database.chatMessageP.findFirst({
      where: { roomId },
      orderBy: { sequence: 'desc' },
      select: { sequence: true },
    });

    const message = await this.database.chatMessageP.create({
      data: {
        sequence: lastMessage?.sequence ? lastMessage.sequence + 1 : 1,
        roomId,
        userId,
        type: messageType,
        content,
      },
      select: {
        sequence: true,
        createTime: true,
      },
    });

    return message;
  }

  updatePartnerLastChatMessageId({
    partnerSocketId,
    data: { roomId, userId, timestamp, lastChatMessageId },
  }: {
    partnerSocketId: string;
    data: {
      roomId: number;
      userId: number;
      timestamp: Date;
      lastChatMessageId: number | null;
    };
  }): void {
    try {
      this.server.to(`${partnerSocketId}`).emit(`${roomId}`, {
        type: ChatEvent.READ_MESSAGE,
        roomId,
        userId,
        timestamp,
        data: {
          readChatMessageId: lastChatMessageId,
        },
      });
    } catch (error) {
      console.error('Error sending heart(gateway):', error);
    }
  }

  sendChatRoomDeleteMessage({
    partnerSocketId,
    data: { roomId, timestamp },
  }: {
    partnerSocketId: string;
    data: {
      roomId: number;
      timestamp: Date;
    };
  }): void {
    try {
      this.server.to(`${partnerSocketId}`).emit(`${roomId}`, {
        type: ChatEvent.DELETE_ROOM,
        roomId,
        timestamp,
      });
    } catch (error) {
      console.error('Error sending heart(gateway):', error);
    }
  }

  ping(): void {
    try {
      this.server.emit('ping', {
        type: ChatEvent.PING,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error sending ping(chat gateway):', error);
    }

    return;
  }

  @SubscribeMessage('pong')
  pong(@ConnectedSocket() client: Socket) {
    try {
      console.log('pong received from client(chat gateway):', client.id);
    } catch (error) {
      console.error('Error in pong handler(chat gateway):', error);
    }

    return;
  }
}
