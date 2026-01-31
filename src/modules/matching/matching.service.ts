import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';

import {
  MatchingStatus,
  MatchingType,
} from '../../common/constants/searchingMatchingLabel';
import { Gender } from '../../common/constants/userLabel';
import { CustomError, CustomErrorCode } from '../../common/error/custom.error';
import { DatabaseService } from '../database/database.service';
import { RealtimeDataGateway } from '../realtimeData/realtimeData.gateway';
import { SendHeartArgs, SetMatchingCriteriaArgs } from './dtos/matching.args';
import {
  GetMatchingCriteriaReply,
  GetWaitingListReply,
  Matching,
} from './dtos/matching.reply';

@Injectable()
export class MatchingService {
  constructor(
    private readonly database: DatabaseService,
    private readonly realtimeDataGateway: RealtimeDataGateway,
  ) {}

  async sendHeart(
    { id }: Fastify.CurrentUser,
    { type, partnerId }: SendHeartArgs,
  ): Promise<boolean> {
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
      },
    });

    if (!partner) {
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
          },
          {
            userId: partnerId,
            partnerId: id,
          },
        ],
      },
      select: {
        id: true,
        status: true,
        userId: true,
        partnerId: true,
      },
    });

    if (type === MatchingType.SEND_HEART && existMatching) {
      throw new CustomError(CustomErrorCode.DUPLICATE_REQUEST, {
        type,
        userId: id,
        partnerId,
      });
    }

    if (
      type === MatchingType.REPLY_HEART &&
      (!existMatching ||
        existMatching.status !== (MatchingStatus.SENT_HEART as number))
    ) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        type,
        status: existMatching?.status,
        userId: id,
        partnerId,
      });
    }

    if (type === MatchingType.SEND_HEART) {
      //TODO: cocoa point 차감

      const matching = await this.database.matching.create({
        data: {
          status: MatchingStatus.SENT_HEART,
          userId: id,
          partnerId,
        },
        select: {
          id: true,
          createTime: true,
        },
      });

      this.realtimeDataGateway
        .sendHeart({ userId: id, partnerId, timestamp: matching.createTime })
        .catch((error) => {
          console.error('Error sending heart:', error);
        });

      // TODO:: partner에게 매칭 요청이 도착했다는 푸시 알림 보내기
    }

    if (type === MatchingType.REPLY_HEART) {
      const matching = await this.database.matching.update({
        where: {
          id: existMatching?.id,
        },
        data: {
          status: MatchingStatus.MATCHED,
          updateTime: new Date(),
        },
        select: {
          id: true,
          updateTime: true,
        },
      });

      this.realtimeDataGateway
        .sendHeart({ userId: id, partnerId, timestamp: matching.updateTime })
        .catch((error) => {
          console.error('Error sending heart:', error);
        });

      // TODO:: user에게 매칭 성사 되었다고 푸시 알림 보내기
    }

    return true;
  }

  async getWaitingList({
    id,
  }: Fastify.CurrentUser): Promise<GetWaitingListReply> {
    const fortyEightHoursAgo = dayjs().subtract(48, 'hour').toDate();
    const waitingList = await this.database.matching.findMany({
      where: {
        AND: {
          status: MatchingStatus.SENT_HEART,
          createTime: {
            gte: fortyEightHoursAgo,
          },
          OR: [
            {
              userId: id,
            },
            {
              partnerId: id,
            },
          ],
        },
      },
      select: {
        id: true,
        userId: true,
        partnerId: true,
        status: true,
        createTime: true,
      },
    });

    let partnerIds = waitingList.map((item) => {
      if (item.userId === id) {
        return item.partnerId;
      } else {
        return item.userId;
      }
    });

    const partners = await this.database.user.findMany({
      where: {
        id: {
          in: partnerIds,
        },
        deleteTime: null,
      },
      select: {
        id: true,
        nickname: true,
        profilePhoto: true,
        userActivity: {
          select: {
            updateTime: true,
          },
        },
      },
    });

    partnerIds = partners.map((item) => item.id);

    const partnerMap = partners.reduce<Record<number, (typeof partners)[0]>>(
      (acc, partner) => {
        acc[partner.id] = partner;
        return acc;
      },
      {},
    );

    const received: Matching[] = [];
    const requested: Matching[] = [];

    waitingList
      .filter((item) =>
        item.userId === id
          ? partnerIds.includes(item.partnerId)
          : partnerIds.includes(item.userId),
      )
      .forEach((item) => {
        const partnerId = item.userId === id ? item.partnerId : item.userId;

        if (item.userId === id) {
          requested.push({
            userId: partnerId,
            nickname: partnerMap[partnerId]?.nickname ?? '',
            profilePhoto: partnerMap[partnerId]?.profilePhoto ?? '',
            lastActivateTime:
              partnerMap[partnerId]?.userActivity?.updateTime ?? new Date(),
            waitingStartTime: item.createTime,
          });
        } else {
          received.push({
            userId: partnerId,
            nickname: partnerMap[partnerId]?.nickname ?? '',
            profilePhoto: partnerMap[partnerId]?.profilePhoto ?? '',
            lastActivateTime:
              partnerMap[partnerId]?.userActivity?.updateTime ?? new Date(),
            waitingStartTime: item.createTime,
          });
        }
      });

    return { received, requested };
  }

  async setMatchingCriteria(
    { id, gender }: Fastify.CurrentUser,
    {
      ageRange,
      distance,
      smokingPreference,
      religionPreference,
      maritalStatusPreference,
    }: SetMatchingCriteriaArgs,
  ): Promise<boolean> {
    await this.database.$transaction(async (tx) => {
      await tx.matchingCriteria.upsert({
        where: {
          userId: id,
        },
        create: {
          userId: id,
          minAge: ageRange.min,
          maxAge: ageRange.max,
          smoke: smokingPreference,
          religion: religionPreference?.length
            ? JSON.stringify(religionPreference)
            : null,
          maritalStatus: maritalStatusPreference?.length
            ? JSON.stringify(maritalStatusPreference)
            : null,
          matchingDistance: distance,
        },
        update: {
          minAge: ageRange.min,
          maxAge: ageRange.max,
          smoke: smokingPreference,
          religion: religionPreference?.length
            ? JSON.stringify(religionPreference)
            : null,
          maritalStatus: maritalStatusPreference?.length
            ? JSON.stringify(maritalStatusPreference)
            : null,
          matchingDistance: distance,
        },
        select: {
          id: true,
        },
      });

      if (gender === Gender.male) {
        await tx.maleUserSearching.update({
          where: {
            id,
          },
          data: {
            matchingDistance: distance,
          },
        });
      } else if (gender === Gender.female) {
        await tx.femaleUserSearching.update({
          where: {
            id,
          },
          data: {
            matchingDistance: distance,
          },
        });
      }
    });

    return true;
  }

  async getMatchingCriteria({
    id,
  }: Fastify.CurrentUser): Promise<GetMatchingCriteriaReply> {
    const [criteria, user] = await Promise.all([
      this.database.matchingCriteria.findUnique({
        where: {
          userId: id,
        },
        select: {
          minAge: true,
          maxAge: true,
          smoke: true,
          religion: true,
          maritalStatus: true,
          matchingDistance: true,
        },
      }),

      this.database.user.findUnique({
        where: {
          id,
        },
        select: {
          birthDate: true,
        },
      }),
    ]);

    const userAge = user?.birthDate
      ? dayjs().diff(dayjs(user.birthDate), 'year')
      : null;

    return {
      ageRange: {
        min: criteria?.minAge ?? (userAge ? userAge - 4 : 18),
        max: criteria?.maxAge ?? (userAge ? userAge + 4 : 45),
      },
      distance: criteria?.matchingDistance ?? 100000,
      smokingPreference: criteria?.smoke ?? null,
      religionPreference: criteria?.religion
        ? (JSON.parse(criteria.religion) as number[])
        : null,
      maritalStatusPreference: criteria?.maritalStatus
        ? (JSON.parse(criteria.maritalStatus) as number[])
        : null,
    };
  }
}
