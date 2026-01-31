import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';
import { I18nContext, I18nService } from 'nestjs-i18n';

import { ChatCacheKey } from '../../common/constants/cacheLabel';
import {
  ChatEvaluationKeyword,
  ChatStatus,
} from '../../common/constants/chatLabel';
import { MatchingStatus } from '../../common/constants/searchingMatchingLabel';
import { Gender } from '../../common/constants/userLabel';
import { CustomError, CustomErrorCode } from '../../common/error/custom.error';
import { I18nTranslations } from '../../localization/generated/i18n.generated';
import { CacheService } from '../cache/cache.service';
import { DatabaseService } from '../database/database.service';
import { RealtimeDataGateway } from '../realtimeData/realtimeData.gateway';
import { ChatGateway } from './chat.gateway';
import {
  CreateChatRoomArgs,
  EvaluateUserArgs,
  GetChatRoomMessagesArgs,
  ReportUserArgs,
  RoomIdArgs,
} from './dtos/chat.args';
import {
  CreateChatRoomReply,
  GetChatEvaluationKeywordsReply,
  GetChatRoomListReply,
  GetChatRoomMessageReply,
  GetRecentEvaluationReply,
} from './dtos/chat.reply';

@Injectable()
export class ChatService {
  constructor(
    private readonly database: DatabaseService,
    private readonly realtimeDataGateway: RealtimeDataGateway,
    private readonly chatGateway: ChatGateway,
    private readonly cacheService: CacheService,
    private readonly i18n: I18nService<I18nTranslations>,
  ) {}

  async createChatRoom(
    { id }: Fastify.CurrentUser,
    { partnerId }: CreateChatRoomArgs,
  ): Promise<CreateChatRoomReply> {
    if (id === partnerId) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        partnerId,
      });
    }

    const partner = await this.database.user.findFirst({
      where: {
        id: partnerId,
      },
      select: {
        id: true,
        nickname: true,
        profilePhoto: true,
      },
    });

    if (!partner || !(partner.nickname && partner.profilePhoto)) {
      throw new CustomError(CustomErrorCode.NOT_EXIST_USER, {
        partnerId,
      });
    }

    const existMatching = await this.database.matching.findFirst({
      where: {
        OR: [
          {
            userId: id,
            partnerId,
            status: MatchingStatus.MATCHED,
          },
          {
            userId: partnerId,
            partnerId: id,
            status: MatchingStatus.MATCHED,
          },
        ],
      },
      select: {
        id: true,
      },
    });

    if (!existMatching) {
      throw new CustomError(CustomErrorCode.NOT_MATCH_USER, {
        userId: id,
        partnerId,
      });
    }

    const [chatRoom, partnerActivity] = await Promise.all([
      this.database.chatRoom.create({
        data: {
          userId: id,
          partnerId,
        },
        select: {
          id: true,
          createTime: true,
        },
      }),

      this.database.userActivity.findFirst({
        where: {
          userId: partnerId,
        },
        select: {
          isOnline: true,
          updateTime: true,
        },
      }),
    ]);

    await this.database.chatUserActivity.createMany({
      data: [
        {
          userId: id,
          roomId: chatRoom.id,
          lastChatMessageId: null,
        },
        {
          userId: partnerId,
          roomId: chatRoom.id,
          lastChatMessageId: null,
        },
      ],
    });

    this.realtimeDataGateway
      .sendChatInvitation({
        userId: id,
        partnerId,
        timestamp: chatRoom.createTime,
      })
      .catch((error) => {
        console.error('Error sending chat invitation:', error);
      });

    return {
      id: chatRoom.id,
      createTime: chatRoom.createTime,
      partner: {
        id: partner.id,
        nickname: partner.nickname,
        profilePhoto: partner.profilePhoto,
        isOnline: !!partnerActivity?.isOnline,
        lastActivateTime: partnerActivity?.updateTime ?? new Date(),
      },
    };
  }

  async getChatRoomList({
    id,
  }: Fastify.CurrentUser): Promise<GetChatRoomListReply[]> {
    const chatRoom = await this.database.chatRoom.findMany({
      where: {
        OR: [
          { userId: id, userDeleteTime: null },
          { partnerId: id, partnerDeleteTime: null },
        ],
      },
      select: {
        id: true,
        userId: true,
        partnerId: true,
        createTime: true,
        userDeleteTime: true,
        partnerDeleteTime: true,
        chatUserActivities: {
          where: {
            userId: id,
          },
          select: {
            userId: true,
            lastChatMessageId: true,
          },
        },
      },
    });

    const messages = await Promise.all(
      chatRoom.map(async (room) =>
        this.database.chatMessageP.findMany({
          where: {
            sequence: {
              gte: room.chatUserActivities.at(0)?.lastChatMessageId ?? 0,
            },
            roomId: room.id,
            deleteTime: null,
          },
          orderBy: {
            sequence: 'desc',
          },
          select: {
            sequence: true,
            roomId: true,
            userId: true,
            content: true,
            createTime: true,
          },
        }),
      ),
    );

    const partners = await this.database.user.findMany({
      where: {
        id: {
          in: chatRoom.map((room) =>
            room.userId === id ? room.partnerId : room.userId,
          ),
        },
      },
      select: {
        id: true,
        nickname: true,
        profilePhoto: true,
        userActivity: {
          select: {
            isOnline: true,
            updateTime: true,
          },
        },
      },
    });

    const partnerMap = partners.reduce<
      Record<
        number,
        {
          id: number;
          nickname: string;
          profilePhoto: string;
          isOnline: boolean;
          lastActivateTime: Date;
        }
      >
    >((acc, partner) => {
      acc[partner.id] = {
        id: partner.id,
        nickname: partner.nickname ?? '',
        profilePhoto: partner.profilePhoto ?? '',
        isOnline: partner.userActivity?.isOnline ?? false,
        lastActivateTime: partner.userActivity?.updateTime ?? new Date(),
      };

      return acc;
    }, {});

    return chatRoom.map((room, idx) => ({
      id: room.id,
      createTime: room.createTime,
      status:
        room.userId === id
          ? room.partnerDeleteTime
            ? ChatStatus.CLOSED
            : ChatStatus.ACTIVE
          : room.userDeleteTime
            ? ChatStatus.CLOSED
            : ChatStatus.ACTIVE,
      unreadCount: messages[idx].length ? messages[idx].length - 1 : 0,
      partner: partnerMap[room.userId === id ? room.partnerId : room.userId],
      lastMessage: messages[idx].at(0)
        ? {
            id: messages[idx].at(0)!.sequence,
            content: messages[idx].at(0)!.content,
            timestamp: messages[idx].at(0)!.createTime,
            isRead:
              room.chatUserActivities.at(0)?.lastChatMessageId ===
              messages[idx].at(0)!.sequence,
          }
        : null,
    }));
  }

  async getChatRoomMessages(
    { id }: Fastify.CurrentUser,
    { roomId, cursor, size = 10 }: GetChatRoomMessagesArgs,
  ): Promise<GetChatRoomMessageReply> {
    const chatRoom = await this.database.chatRoom.findUnique({
      where: {
        id: roomId,
        OR: [
          { userId: id, userDeleteTime: null },
          { partnerId: id, partnerDeleteTime: null },
        ],
      },
      select: {
        id: true,
        userDeleteTime: true,
        partnerDeleteTime: true,
        user: {
          select: {
            id: true,
            nickname: true,
            profilePhoto: true,
          },
        },
        partner: {
          select: {
            id: true,
            nickname: true,
            profilePhoto: true,
          },
        },
        chatUserActivities: {
          select: {
            id: true,
            userId: true,
            lastChatMessageId: true,
          },
        },
      },
    });

    if (!chatRoom) {
      throw new CustomError(CustomErrorCode.NOT_EXIST_CHAT_ROOM, {
        roomId,
      });
    }

    const messages = await this.database.chatMessageP.findMany({
      where: {
        roomId: chatRoom.id,
        ...(cursor && {
          sequence: {
            lt: cursor,
          },
        }),
        deleteTime: null,
      },
      orderBy: {
        sequence: 'desc',
      },
      take: size!,
      select: {
        sequence: true,
        userId: true,
        type: true,
        content: true,
        createTime: true,
      },
    });

    const me = chatRoom.user.id === id ? chatRoom.user : chatRoom.partner;
    const partner = chatRoom.user.id === id ? chatRoom.partner : chatRoom.user;
    const myChatActivity = chatRoom.chatUserActivities.find(
      (activity) => activity.userId === me.id,
    );
    const myReadCursor =
      (myChatActivity?.lastChatMessageId ?? 0) > (messages.at(0)?.sequence ?? 0)
        ? myChatActivity?.lastChatMessageId
        : messages.at(0)?.sequence;

    if (
      myReadCursor &&
      myReadCursor > (myChatActivity?.lastChatMessageId ?? 0)
    ) {
      const chatUserActivity = await this.database.chatUserActivity.update({
        where: {
          id: myChatActivity?.id ?? 0,
          userId: me.id,
          roomId: chatRoom.id,
        },
        data: {
          lastChatMessageId: myReadCursor,
          updateTime: new Date(),
        },
        select: {
          lastChatMessageId: true,
          updateTime: true,
        },
      });

      const partnerSocketId = await this.cacheService.get({
        key: `${ChatCacheKey.CHAT_SOCKET_ID}${partner.id}`,
      });

      if (partnerSocketId) {
        this.chatGateway.updatePartnerLastChatMessageId({
          partnerSocketId,
          data: {
            roomId: chatRoom.id,
            userId: me.id,
            timestamp: chatUserActivity.updateTime,
            lastChatMessageId: chatUserActivity.lastChatMessageId,
          },
        });
      }
    }

    return {
      cursor: cursor ?? null,
      size: size!,
      roomId: chatRoom.id,
      status:
        chatRoom.user.id === id
          ? chatRoom.partnerDeleteTime
            ? ChatStatus.CLOSED
            : ChatStatus.ACTIVE
          : chatRoom.userDeleteTime
            ? ChatStatus.CLOSED
            : ChatStatus.ACTIVE,
      me: {
        userId: me.id,
        nickname: me.nickname ?? '',
        profilePhoto: me.profilePhoto ?? '',
        readCursor: myReadCursor ?? null,
      },
      partner: {
        userId: partner.id,
        nickname: partner.nickname ?? '',
        profilePhoto: partner.profilePhoto ?? '',
        readCursor:
          chatRoom.chatUserActivities.find(
            (activity) => activity.userId === partner.id,
          )?.lastChatMessageId ?? null,
      },
      messages: messages.map((message) => ({
        id: message.sequence,
        senderId: message.userId,
        type: message.type,
        content: message.content,
        createTime: message.createTime,
      })),
      hasMore: messages.length === size ? false : true,
    };
  }

  async deleteChatRoom(
    { id }: Fastify.CurrentUser,
    { roomId }: RoomIdArgs,
  ): Promise<boolean> {
    const chatRoom = await this.database.chatRoom.findUnique({
      where: {
        id: roomId,
        OR: [
          { userId: id, userDeleteTime: null },
          { partnerId: id, partnerDeleteTime: null },
        ],
      },
      select: {
        id: true,
        userId: true,
        partnerId: true,
        userDeleteTime: true,
        partnerDeleteTime: true,
      },
    });

    if (!chatRoom) {
      throw new CustomError(CustomErrorCode.NOT_EXIST_CHAT_ROOM, {
        roomId,
      });
    }

    const updatedChatRoom = await this.database.chatRoom.update({
      where: {
        id: roomId,
      },
      data: {
        userDeleteTime:
          chatRoom.userId === id ? new Date() : chatRoom.userDeleteTime,
        partnerDeleteTime:
          chatRoom.partnerId === id ? new Date() : chatRoom.partnerDeleteTime,
      },
      select: {
        userDeleteTime: true,
        partnerDeleteTime: true,
      },
    });

    const partnerSocketId = await this.cacheService.get({
      key: `${ChatCacheKey.CHAT_SOCKET_ID}${chatRoom.userId === id ? chatRoom.partnerId : chatRoom.userId}`,
    });

    if (partnerSocketId) {
      this.chatGateway.sendChatRoomDeleteMessage({
        partnerSocketId,
        data: {
          roomId: chatRoom.id,
          timestamp:
            chatRoom.userId === id
              ? (updatedChatRoom.userDeleteTime ?? new Date())
              : (updatedChatRoom.partnerDeleteTime ?? new Date()),
        },
      });
    }

    return true;
  }

  async reportUser(
    { id }: Fastify.CurrentUser,
    { roomId, partnerId, reason }: ReportUserArgs,
  ): Promise<boolean> {
    const partner = await this.database.user.findUnique({
      where: {
        id: partnerId,
        deleteTime: null,
      },
      select: {
        id: true,
      },
    });

    const chatRoom = await this.database.chatRoom.findUnique({
      where: {
        id: roomId,
        OR: [
          { userId: id, partnerId },
          { userId: partnerId, partnerId: id },
        ],
      },
      select: {
        id: true,
      },
    });

    if (!partner || !chatRoom) {
      throw new CustomError(
        !partner
          ? CustomErrorCode.NOT_EXIST_USER
          : CustomErrorCode.NOT_EXIST_CHAT_ROOM,
        {
          partnerId,
          roomId,
        },
      );
    }

    await this.database.userReport.create({
      data: {
        reporterId: id,
        reportedId: partnerId,
        roomId,
        reason,
      },
      select: {
        id: true,
      },
    });

    return true;
  }

  getChatEvaluationKeywords(): GetChatEvaluationKeywordsReply[] {
    return ChatEvaluationKeyword.map((keyword) => ({
      id: keyword.id,
      label: this.i18n.t(`chatEvaluationKeyword.${keyword.label}`, {
        lang: I18nContext.current()?.lang,
      }),
      isPositive: keyword.isPositive,
    }));
  }

  async getRecentEvaluations({
    id,
    gender,
  }: Fastify.CurrentUser): Promise<GetRecentEvaluationReply> {
    if (gender === Gender.female) {
      return {
        mannerTemperature: null,
        evaluationKeywords: [],
      };
    }

    const evaluations = await this.database.userEvaluation.findMany({
      where: {
        evaluateeId: id,
        createTime: {
          gte: dayjs().subtract(6, 'month').toDate(),
        },
        deleteTime: null,
      },
      orderBy: {
        createTime: 'desc',
      },
      select: {
        roomId: true,
        keywordId: true,
        label: true,
        isPositive: true,
      },
    });

    const evaluationRoomIdMap = evaluations.reduce<
      Record<number, typeof evaluations>
    >((acc, evaluation) => {
      acc[evaluation.roomId] = acc[evaluation.roomId] || [];
      acc[evaluation.roomId].push(evaluation);

      return acc;
    }, {});

    const evaluationGroupedByRoomId = Object.values(evaluationRoomIdMap);

    const accumulatedTemperatureChange = evaluationGroupedByRoomId.reduce(
      (acc, evaluation) => acc + this.calMannerTemperatureChange(evaluation),
      0,
    );

    const mannerTemperature = Math.min(
      Math.max(36.5 + accumulatedTemperatureChange, 30),
      45,
    );

    return evaluationGroupedByRoomId.length < 3
      ? { mannerTemperature: 36.5, evaluationKeywords: [] }
      : {
          mannerTemperature,
          evaluationKeywords: evaluationGroupedByRoomId
            .slice(0, 3)
            .map((evaluations) =>
              evaluations.map((evaluation) => ({
                id: evaluation.keywordId,
                label: evaluation.label,
                isPositive: evaluation.isPositive,
              })),
            ),
        };
  }

  /**
   * 사용자 평가
   * 기본 원칙
    - 대화 종료 시점에 여성 회원이 남성 회원에게 남기는 매너 평가
    - 기본 시작 온도: 36.5℃
    - 노출 조건: 매너 평가 3건 이상 누적되면 노출 시작
    - 평가 유효기간: 최근 6개월간의 평가만 반영
    - 부정 키워드는 평가 당사자에게 노출하지 않음
   * 평가방식
    - 사용자는 긍정/부정 키워드 합쳐서 최대 5개까지 선택 가능
    - 온도 변화는 키워드 수와 긍정/부정의 개수 비율에 따라 계산
    - 긍정 키워드 1개당 : +0.5도
    - 부정 키워드 1개당 : -0.5도
    - 1회 평가당 최대 변화폭 상승 : 최대 +2.0도
    - 하락 : 최대 -2.0도 
    - 로직 : 변화도 = {(긍정 키워드 수 × 0.5) - (부정 키워드 수 × 0.5)} 예, 부정키워드 5개 선택 → 최대 변화폭 제한으로 마이너스2.0도
    - 온도 범위 : 최고치: 45.0 최저치: 30.0
   */
  async evaluateUser(
    { id, gender }: Fastify.CurrentUser,
    { evaluationKeywords, roomId, partnerId }: EvaluateUserArgs,
  ): Promise<boolean> {
    // * 남성은 평가 불가
    if (gender === Gender.male) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        gender,
      });
    }

    const chatRoom = await this.database.chatRoom.findUnique({
      where: {
        id: roomId,
        OR: [
          { userId: id, partnerId },
          { userId: partnerId, partnerId: id },
        ],
      },
      select: {
        id: true,
        userId: true,
        partnerId: true,
        userDeleteTime: true,
        partnerDeleteTime: true,
      },
    });

    // TODO:: 종료된 대화방에 대해서만 평가 가능??
    if (!chatRoom) {
      throw new CustomError(CustomErrorCode.NOT_EXIST_CHAT_ROOM, {
        roomId,
      });
    }

    const evaluation = await this.database.userEvaluation.findFirst({
      where: {
        evaluateeId: id,
        roomId,
        deleteTime: null,
      },
      select: {
        id: true,
      },
    });

    if (evaluation) {
      throw new CustomError(CustomErrorCode.ALREADY_DONE, {
        roomId,
      });
    }

    await this.database.userEvaluation.createMany({
      data: evaluationKeywords.map((keyword) => ({
        evaluatorId: id,
        evaluateeId: partnerId,
        roomId,
        keywordId: keyword.id,
        label: keyword.label,
        isPositive: keyword.isPositive,
      })),
    });

    return true;
  }

  calMannerTemperatureChange(
    evaluations: {
      isPositive: boolean;
    }[],
  ): number {
    const positiveKeywords = evaluations.filter(
      (evaluation) => evaluation.isPositive,
    );
    const negativeKeywords = evaluations.filter(
      (evaluation) => !evaluation.isPositive,
    );

    const positiveCount = positiveKeywords.length;
    const negativeCount = negativeKeywords.length;

    // * 온도 변화 계산
    const temperatureChange = Math.min(
      Math.max(positiveCount * 0.5 - negativeCount * 0.5, -2.0),
      2.0,
    );

    return temperatureChange;
  }
}
