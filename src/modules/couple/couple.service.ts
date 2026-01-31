import { Injectable } from '@nestjs/common';

import { CoupleStage } from '../../common/constants/coupleLabel';
import { CustomError, CustomErrorCode } from '../../common/error/custom.error';
import { DatabaseService } from '../database/database.service';
import {
  ChangeCoupleStatusArgs,
  RoomIdQueryArgs,
  SendCoupleRequestArgs,
} from './dtos/couple.args';
import { CoupleIdReply, GetCoupleStatusReply } from './dtos/couple.reply';

@Injectable()
export class CoupleService {
  constructor(private readonly database: DatabaseService) {}

  async getCoupleStatus(
    { id }: Fastify.CurrentUser,
    { roomId }: RoomIdQueryArgs,
  ): Promise<GetCoupleStatusReply | null> {
    const couple = await this.database.couple.findFirst({
      where: {
        chatRoomId: roomId,
      },
      select: {
        id: true,
        userId: true,
        partnerId: true,
        status: true,
        createTime: true,
      },
    });

    if (couple && couple.userId !== id && couple.partnerId !== id) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        couple,
        userId: id,
      });
    }

    if (!couple) {
      return null;
    }

    return {
      coupleId: couple.id,
      senderId: couple.userId,
      status: couple.status,
      createTime: couple.createTime,
    };
  }

  async sendCoupleRequest(
    { id }: Fastify.CurrentUser,
    { roomId, userId }: SendCoupleRequestArgs,
  ): Promise<CoupleIdReply> {
    const [chatRoom, couple] = await Promise.all([
      this.database.chatRoom.findFirst({
        where: {
          id: roomId,
          userDeleteTime: null,
          partnerDeleteTime: null,
          OR: [
            {
              userId: id,
              partnerId: userId,
            },
            {
              userId,
              partnerId: id,
            },
          ],
        },
        select: {
          id: true,
        },
      }),

      this.database.couple.findFirst({
        where: {
          chatRoomId: roomId,
        },
        select: {
          id: true,
          userId: true,
          partnerId: true,
          status: true,
          createTime: true,
        },
      }),
    ]);

    if (!chatRoom) {
      throw new CustomError(CustomErrorCode.NOT_EXIST_CHAT_ROOM, {
        roomId,
        userId,
      });
    }

    if (couple) {
      throw new CustomError(CustomErrorCode.DUPLICATE_REQUEST, {
        couple,
        userId: id,
      });
    }

    const newCouple = await this.database.couple.create({
      data: {
        chatRoomId: roomId,
        userId: id,
        partnerId: userId,
        status: CoupleStage.request,
      },
      select: {
        id: true,
      },
    });

    return {
      coupleId: newCouple.id,
    };
  }

  async changeCoupleStatus(
    { id }: Fastify.CurrentUser,
    { coupleId, status }: ChangeCoupleStatusArgs,
  ): Promise<boolean> {
    const couple = await this.database.couple.findFirst({
      where: {
        id: coupleId,
        OR: [
          {
            userId: id,
          },
          {
            partnerId: id,
          },
        ],
      },
      select: {
        id: true,
        userId: true,
        partnerId: true,
        status: true,
        createTime: true,
      },
    });

    if (!couple) {
      throw new CustomError(CustomErrorCode.NOT_EXIST_COUPLE, {
        coupleId,
        userId: id,
      });
    }

    await this.database.couple.update({
      where: { id: coupleId },
      data: {
        status,
      },
    });

    // TODO:: Handle different statuses (알림, 이벤트 등)

    return true;
  }
}
