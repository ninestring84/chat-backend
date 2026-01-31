import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import dayjs from 'dayjs';

import { CocoaPointChangeType } from '../../common/constants/appLabel';
import { ImageType } from '../../common/constants/imageLabel';
import {
  MatchingStatus,
  SearchingGroupType,
  SearchingProfileCheckStatus,
  SearchingStatus,
  smokingPreference,
} from '../../common/constants/searchingMatchingLabel';
import { Gender, UserStoryType } from '../../common/constants/userLabel';
import { CustomError, CustomErrorCode } from '../../common/error/custom.error';
import { ChatService } from '../chat/chat.service';
import { DatabaseService } from '../database/database.service';
import { SearchingIdArgs, SearchingIdsArgs } from './dtos/searching.args';
import {
  CheckSearchingReply,
  ExecuteSearchingReply,
  GetSearchingCriteriaReply,
  GetSearchingProfileReply,
  SearchingResult,
} from './dtos/searching.reply';

@Injectable()
export class SearchingService {
  constructor(
    private readonly chatService: ChatService,
    private readonly database: DatabaseService,
  ) {}

  intersection<T>(...arrays: T[][]): T[] {
    if (arrays.length === 0) {
      return [];
    }

    const startSet = new Set(arrays[0]);
    const initialValue = [...startSet];

    return arrays.slice(1).reduce((acc, currentArray) => {
      const currentSet = new Set(currentArray);
      return acc.filter((item) => currentSet.has(item));
    }, initialValue);
  }

  async userSearching({
    searchingGender,
    excludeIds,
    maritalStatus,
    minBirthDate,
    maxBirthDate,
    matchingDistance,
    longitude,
    latitude,
    religion,
    smoke,
  }: {
    searchingGender: Gender;
    excludeIds: number[];
    maritalStatus: number[] | null;
    minBirthDate: Date | null;
    maxBirthDate: Date | null;
    matchingDistance: number | null;
    longitude: number | null;
    latitude: number | null;
    religion: number[] | null;
    smoke: number | null;
  }): Promise<{ partnerIds: number[]; widePartnerIds: number[] }> {
    // * 1.미혼여부 > 2.나이 > 3.거리 > 4.종교 > 5.흡연여부 순으로 서치 우선순위 설정

    const maritalSearching =
      maritalStatus && maritalStatus.length
        ? searchingGender === Gender.male
          ? await this.database.maleUserSearching.findMany({
              where: {
                maritalStatus:
                  maritalStatus.length === 1
                    ? maritalStatus[0]
                    : {
                        in: maritalStatus,
                      },
                id: excludeIds.length
                  ? {
                      notIn: excludeIds,
                    }
                  : undefined,
              },
              select: {
                id: true,
              },
              orderBy: { id: 'desc' },
              take: 200,
            })
          : await this.database.femaleUserSearching.findMany({
              where: {
                maritalStatus:
                  maritalStatus.length === 1
                    ? maritalStatus[0]
                    : {
                        in: maritalStatus,
                      },
                id: excludeIds.length
                  ? {
                      notIn: excludeIds,
                    }
                  : undefined,
              },
              select: {
                id: true,
              },
              orderBy: { id: 'desc' },
              take: 200,
            })
        : null;

    const ageSearching =
      minBirthDate || maxBirthDate
        ? searchingGender === Gender.male
          ? await this.database.maleUserSearching.findMany({
              where: {
                birthDate: {
                  gte: minBirthDate ?? undefined,
                  lte: maxBirthDate ?? undefined,
                },
                id: excludeIds.length
                  ? {
                      notIn: excludeIds,
                    }
                  : undefined,
              },
              select: {
                id: true,
              },
              orderBy: { id: 'desc' },
              take: 200,
            })
          : await this.database.femaleUserSearching.findMany({
              where: {
                birthDate: {
                  gte: minBirthDate ?? undefined,
                  lte: maxBirthDate ?? undefined,
                },
                id: excludeIds.length
                  ? {
                      notIn: excludeIds,
                    }
                  : undefined,
              },
              select: {
                id: true,
              },
              orderBy: { id: 'desc' },
              take: 200,
            })
        : null;

    const point = `POINT(${longitude} ${latitude})`;
    const distanceSearching:
      | {
          id: number;
        }[]
      | null =
      longitude && latitude && matchingDistance
        ? searchingGender === Gender.male
          ? excludeIds.length
            ? await this.database
                .$queryRaw`SELECT "id" FROM "MaleUserSearching" WHERE ST_DWithin(coordinate::geography, ST_GeomFromText(${point}, 4326), ${matchingDistance}) AND "id" NOT IN (${Prisma.join(excludeIds)}) ORDER BY "id" DESC LIMIT 200;`
            : await this.database
                .$queryRaw`SELECT "id" FROM "MaleUserSearching" WHERE ST_DWithin(coordinate::geography, ST_GeomFromText(${point}, 4326), ${matchingDistance}) ORDER BY "id" DESC LIMIT 200;`
          : excludeIds.length
            ? await this.database
                .$queryRaw`SELECT "id" FROM "FemaleUserSearching" WHERE ST_DWithin(coordinate::geography, ST_GeomFromText(${point}, 4326), ${matchingDistance}) AND "id" NOT IN (${Prisma.join(excludeIds)}) ORDER BY "id" DESC LIMIT 200;`
            : await this.database
                .$queryRaw`SELECT "id" FROM "FemaleUserSearching" WHERE ST_DWithin(coordinate::geography, ST_GeomFromText(${point}, 4326), ${matchingDistance}) ORDER BY "id" DESC LIMIT 200;`
        : null;

    const religionSearching = religion
      ? searchingGender === Gender.male
        ? await this.database.maleUserSearching.findMany({
            where: {
              religion: {
                in: religion,
              },
              id: excludeIds.length
                ? {
                    notIn: excludeIds,
                  }
                : undefined,
            },
            select: {
              id: true,
            },
            orderBy: { id: 'desc' },
            take: 200,
          })
        : await this.database.femaleUserSearching.findMany({
            where: {
              religion: {
                in: religion,
              },
              id: excludeIds.length
                ? {
                    notIn: excludeIds,
                  }
                : undefined,
            },
            select: {
              id: true,
            },
            orderBy: { id: 'desc' },
            take: 200,
          })
      : null;

    const smokeSearching =
      smoke && smoke !== (smokingPreference.noPreference as number)
        ? searchingGender === Gender.male
          ? await this.database.maleUserSearching.findMany({
              where: {
                smoke:
                  smoke === (smokingPreference.nonSmoker as number)
                    ? false
                    : true,
                id: excludeIds.length
                  ? {
                      notIn: excludeIds,
                    }
                  : undefined,
              },
              select: {
                id: true,
              },
              orderBy: { id: 'desc' },
              take: 200,
            })
          : await this.database.femaleUserSearching.findMany({
              where: {
                smoke:
                  smoke === (smokingPreference.nonSmoker as number)
                    ? false
                    : true,
                id: excludeIds.length
                  ? {
                      notIn: excludeIds,
                    }
                  : undefined,
              },
              select: {
                id: true,
              },
              orderBy: { id: 'desc' },
              take: 200,
            })
        : null;

    const maritalUserIds = maritalSearching?.map((s) => s.id) ?? null;
    const ageUserIds = ageSearching?.map((s) => s.id) ?? null;
    const distanceUserIds = distanceSearching?.map((s) => s.id) ?? null;
    const religionUserIds = religionSearching?.map((s) => s.id) ?? null;
    const smokeUserIds = smokeSearching?.map((s) => s.id) ?? null;

    let userIdsArrays = [
      maritalUserIds,
      ageUserIds,
      distanceUserIds,
      religionUserIds,
      smokeUserIds,
    ].filter((s) => s) as number[][];

    const intersectionUserIds = this.intersection(...userIdsArrays);
    const partnerIds = intersectionUserIds;
    let widePartnerIds = [] as number[];

    if (partnerIds.length + widePartnerIds.length < 2) {
      userIdsArrays = [
        maritalUserIds,
        ageUserIds,
        distanceUserIds,
        religionUserIds,
      ].filter((s) => s) as number[][];

      widePartnerIds = this.intersection(...userIdsArrays);
    }

    if (partnerIds.length + widePartnerIds.length < 2) {
      userIdsArrays = [maritalUserIds, ageUserIds, distanceUserIds].filter(
        (s) => s,
      ) as number[][];

      widePartnerIds = this.intersection(...userIdsArrays);
    }

    if (partnerIds.length + widePartnerIds.length < 2) {
      userIdsArrays = [maritalUserIds, ageUserIds].filter(
        (s) => s,
      ) as number[][];

      widePartnerIds = this.intersection(...userIdsArrays);
    }

    if (partnerIds.length + widePartnerIds.length < 2) {
      widePartnerIds = maritalUserIds ?? [];
    }

    if (partnerIds.length + widePartnerIds.length < 2) {
      widePartnerIds = [
        ...(maritalUserIds ?? []),
        ...(ageUserIds ?? []),
        ...(distanceUserIds ?? []),
        ...(religionUserIds ?? []),
        ...(smokeUserIds ?? []),
      ];
    }

    if (partnerIds.length + widePartnerIds.length < 2) {
      const randomSearching =
        searchingGender === Gender.male
          ? await this.database.maleUserSearching.findMany({
              where: {
                id: excludeIds.length
                  ? {
                      notIn: excludeIds,
                    }
                  : undefined,
              },
              select: {
                id: true,
              },
              orderBy: { id: 'desc' },
              take: 200,
            })
          : await this.database.femaleUserSearching.findMany({
              where: {
                id: excludeIds.length
                  ? {
                      notIn: excludeIds,
                    }
                  : undefined,
              },
              select: {
                id: true,
              },
              orderBy: { id: 'desc' },
              take: 200,
            });

      widePartnerIds = randomSearching.map((s) => s.id);
    }

    return {
      partnerIds,
      widePartnerIds,
    };
  }

  async getSearchingStatus({
    id,
  }: Fastify.CurrentUser): Promise<GetSearchingCriteriaReply> {
    // * freeSearch는 12시간마다.

    const [heart, lastFreeSearch] = await Promise.all([
      this.database.matchingHeart.findUnique({
        where: {
          userId: id,
        },
        select: {
          freeHeart: true,
          paidHeart: true,
        },
      }),

      this.database.searchingGroup.findFirst({
        where: {
          userId: id,
          type: SearchingGroupType.FREE_SEARCHING,
        },
        select: {
          createTime: true,
        },
        orderBy: {
          id: 'desc',
        },
      }),
    ]);

    if (!heart) {
      await this.database.matchingHeart
        .create({
          data: {
            userId: id,
            freeHeart: 2,
            paidHeart: 0,
          },
        })
        .catch((error) => {
          console.log('Error creating user heart record:', error);
        });
    }

    return {
      canFreeSearch:
        !lastFreeSearch ||
        dayjs().diff(dayjs(lastFreeSearch.createTime), 'hour') > 12,
      nextFreeSearchTime: lastFreeSearch
        ? dayjs(lastFreeSearch.createTime).add(12, 'hour').toDate()
        : new Date(),
      remainingFreeSearches:
        !lastFreeSearch ||
        dayjs().diff(dayjs(lastFreeSearch.createTime), 'hour') > 12
          ? 1
          : 0,
      lastFreeSearchTime: lastFreeSearch?.createTime ?? null,
      remainingFreeHearts: heart?.freeHeart ?? 2,
    };
  }

  async executeSearching({
    id,
    gender,
  }: Fastify.CurrentUser): Promise<ExecuteSearchingReply> {
    const [lastFreeSearch, cocoaPoint] = await Promise.all([
      this.database.searchingGroup.findFirst({
        where: {
          userId: id,
        },
        select: {
          createTime: true,
        },
        orderBy: {
          id: 'desc',
        },
      }),

      this.database.cocoaPoint.findUnique({
        where: {
          userId: id,
        },
        select: {
          point: true,
        },
      }),
    ]);

    const canFreeSearching =
      !lastFreeSearch ||
      dayjs().diff(dayjs(lastFreeSearch.createTime), 'hour') > 12;

    if (!canFreeSearching && (!cocoaPoint || cocoaPoint.point < 3)) {
      throw new Error('executeSearch Not enough points for paid search');
    }

    const [
      userLocation,
      matchingCriteria,
      userReport,
      contactBlockList,
      matching,
      searchingGroups,
    ] = await Promise.all([
      this.database.user.findUnique({
        where: { id, deleteTime: null },
        select: {
          longitude: true,
          latitude: true,
        },
      }),

      this.database.matchingCriteria.findUnique({
        where: { userId: id },
        select: {
          minAge: true,
          maxAge: true,
          maritalStatus: true,
          religion: true,
          smoke: true,
          matchingDistance: true,
        },
      }),

      this.database.userReport.findMany({
        where: {
          OR: [{ reporterId: id }, { reportedId: id }],
        },
        select: {
          reportedId: true,
          reporterId: true,
        },
      }),

      this.database.contactBlockList.findMany({
        where: {
          userId: id,
        },
        select: {
          blockUserId: true,
        },
      }),

      this.database.matching.findMany({
        where: {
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
          userId: true,
          partnerId: true,
        },
      }),

      this.database.searchingGroup.findMany({
        where: {
          userId: id,
          createTime: {
            gte: dayjs().subtract(6, 'months').toDate(),
          },
        },
        select: {
          searchings: {
            select: { partnerId: true },
          },
        },
      }),
    ]);

    const blockUserIds = contactBlockList
      .map((c) => c.blockUserId)
      .filter(Boolean) as number[];
    const reportUserIds = userReport.flatMap((r) =>
      r.reportedId === id ? r.reporterId : r.reportedId,
    );
    const blockReportUserIds = [id, ...blockUserIds, ...reportUserIds];

    const matchingIds = matching
      .flatMap((m) => [m.userId, m.partnerId])
      .filter((mId) => !blockReportUserIds.includes(mId));
    const searchings = searchingGroups
      .flatMap((s) => s.searchings)
      .reduce(
        (map, obj) => {
          map[obj.partnerId] = {
            ...obj,
            count: (map[obj.partnerId]?.count ?? 0) + 1,
          };
          return map;
        },
        {} as Record<number, { partnerId: number; count: number }>,
      );
    const searchingIds = Object.values(searchings)
      .sort((a, b) => a.count - b.count)
      .map((s) => s.partnerId)
      .filter(
        (sId) =>
          !matchingIds.includes(sId) && !blockReportUserIds.includes(sId),
      );
    const duplicatePartnerIds = [
      ...new Set([
        ...searchingIds.filter((partnerId) => !matchingIds.includes(partnerId)),
        ...matchingIds.filter((partnerId) => partnerId !== id),
      ]),
    ];

    const partnerIdsWithState = await this.userSearching({
      searchingGender: gender === Gender.male ? Gender.female : Gender.male,
      excludeIds: [...duplicatePartnerIds, ...blockReportUserIds],
      maritalStatus: matchingCriteria?.maritalStatus
        ? (JSON.parse(matchingCriteria.maritalStatus) as number[])
        : null,
      minBirthDate: matchingCriteria?.maxAge
        ? new Date(
            `${dayjs().get('year') - 1 - matchingCriteria?.maxAge}-${dayjs().get('month') + 1}-${dayjs().get('date')}`,
          )
        : null,
      maxBirthDate: matchingCriteria?.minAge
        ? new Date(
            `${dayjs().get('year') - 1 - matchingCriteria?.minAge}-${dayjs().get('month') + 1}-${dayjs().get('date')}`,
          )
        : null,
      matchingDistance: matchingCriteria?.matchingDistance ?? null,
      longitude: userLocation?.longitude ?? null,
      latitude: userLocation?.latitude ?? null,
      religion: matchingCriteria?.religion
        ? (JSON.parse(matchingCriteria.religion) as number[])
        : null,
      smoke: matchingCriteria?.smoke ?? null,
    });

    const partnerIds = partnerIdsWithState.partnerIds;
    const widePartnerIds = partnerIdsWithState.widePartnerIds;
    const selectedPartnerIds = [
      ...partnerIds,
      ...widePartnerIds,
      ...searchingIds,
      ...matchingIds,
    ].slice(0, 2);

    const partnerInfos = await this.database.user.findMany({
      where: {
        id: {
          in: selectedPartnerIds,
        },
      },
      select: {
        id: true,
        gender: true,
        profilePhoto: true,
        nickname: true,
        birthDate: true,
        country: true,
        areaLevel1: true,
        locality: true,
        job: true,
        jobDuties: true,
        maritalStatus: true,
        keywords: {
          select: {
            keyword: true,
          },
        },
        userActivity: {
          select: {
            updateTime: true,
          },
        },
        userQuestionnaires: {
          select: {
            questionnaireId: true,
            optionId: true,
            isImportant: true,
          },
        },
      },
    });

    const searchingGroup = await this.database.$transaction(async (tx) => {
      const searchingGroupResults = await tx.searchingGroup.create({
        data: {
          userId: id,
          type: canFreeSearching
            ? SearchingGroupType.FREE_SEARCHING
            : SearchingGroupType.PAID_SEARCHING,
          searchings: {
            create: selectedPartnerIds.map((partnerId) => ({
              status: partnerIds.includes(partnerId)
                ? SearchingStatus.normal
                : widePartnerIds.includes(partnerId)
                  ? SearchingStatus.wide
                  : SearchingStatus.duplicate,
              profileCheckStatus: SearchingProfileCheckStatus.notOpen,
              partnerId,
            })),
          },
        },
        select: {
          id: true,
          createTime: true,
          searchings: {
            select: {
              id: true,
              partnerId: true,
              status: true,
            },
          },
        },
      });

      if (!canFreeSearching) {
        await tx.cocoaPoint.update({
          where: {
            userId: id,
          },
          data: {
            point: {
              decrement: 3,
            },
          },
        });

        await tx.cocoaPointHistory.create({
          data: {
            userId: id,
            changeType: CocoaPointChangeType.paidSearching,
            amount: -3,
          },
        });
      }

      return searchingGroupResults;
    });

    const searchingPartnerIdMap = searchingGroup.searchings.reduce(
      (map, obj) => {
        map[obj.partnerId] = obj;
        return map;
      },
      {} as {
        [partnerId: number]: { id: number; partnerId: number; status: number };
      },
    );

    return {
      searchingGroupId: searchingGroup.id,
      consumedPoints: canFreeSearching ? 0 : 3,
      remainingPoints: cocoaPoint?.point ?? 0,
      searchTime: searchingGroup.createTime,
      results: await Promise.all(
        partnerInfos.map(async (partner) => {
          const { mannerTemperature, evaluationKeywords } =
            await this.chatService.getRecentEvaluations({
              id: partner.id,
              gender: partner.gender,
            });

          return {
            userId: partner.id,
            searchingId: searchingPartnerIdMap[partner.id]?.id ?? 0,
            profilePhoto: partner.profilePhoto ?? '',
            nickname: partner.nickname ?? '',
            birthDate: partner.birthDate ?? new Date(),
            addressComponent: {
              country: partner.country ?? '',
              areaLevel1: partner.areaLevel1 ?? '',
              locality: partner.locality ?? '',
            },
            keywords: partner.keywords.map((k) => k.keyword),
            mannerTemperature,
            evaluationKeywords,
            job: partner.job ?? 0,
            jobDuties: partner.jobDuties ?? '',
            maritalStatus: partner.maritalStatus ?? 0,
            questionnaireAnswers: partner.userQuestionnaires.map((q) => ({
              questionnaireId: q.questionnaireId,
              optionId: q.optionId,
              isImportant: q.isImportant,
            })),
            lastActiveTime: partner.userActivity?.updateTime ?? new Date(),
            searchingStatus: searchingPartnerIdMap[partner.id]?.status ?? 0,
            isVerified: false, // TODO:: verification logic needed
            expiresTime: dayjs(searchingGroup.createTime)
              .add(24 * 2, 'hour')
              .toDate(),
          };
        }),
      ),
    };
  }

  async getSearchingResults(
    { id }: Fastify.CurrentUser,
    { searchingIds }: SearchingIdsArgs,
  ): Promise<SearchingResult[]> {
    const searchings = await this.database.searching.findMany({
      where: {
        id: {
          in: searchingIds,
        },
        group: { userId: id },
      },
      select: {
        id: true,
        partnerId: true,
        status: true,
        createTime: true,
        partner: {
          select: {
            id: true,
            gender: true,
            profilePhoto: true,
            nickname: true,
            birthDate: true,
            country: true,
            areaLevel1: true,
            locality: true,
            job: true,
            jobDuties: true,
            maritalStatus: true,
            keywords: {
              select: {
                keyword: true,
              },
            },
            userActivity: {
              select: {
                updateTime: true,
              },
            },
            userQuestionnaires: {
              select: {
                questionnaireId: true,
                optionId: true,
                isImportant: true,
              },
            },
          },
        },
      },
    });

    if (searchings.length !== searchingIds.length) {
      throw new CustomError(CustomErrorCode.INVALID_USER_INPUT, {
        userId: id,
        searchingIds,
      });
    }

    return Promise.all(
      searchings.map(async (searching) => {
        const { mannerTemperature, evaluationKeywords } =
          await this.chatService.getRecentEvaluations({
            id: searching.partner.id,
            gender: searching.partner.gender,
          });

        return {
          userId: searching.partner.id,
          searchingId: searching.id,
          profilePhoto: searching.partner.profilePhoto ?? '',
          nickname: searching.partner.nickname ?? '',
          birthDate: searching.partner.birthDate ?? new Date(),
          addressComponent: {
            country: searching.partner.country ?? '',
            areaLevel1: searching.partner.areaLevel1 ?? '',
            locality: searching.partner.locality ?? '',
          },
          keywords: searching.partner.keywords.map((k) => k.keyword),
          mannerTemperature,
          evaluationKeywords,
          job: searching.partner.job ?? 0,
          jobDuties: searching.partner.jobDuties ?? '',
          maritalStatus: searching.partner.maritalStatus ?? 0,
          questionnaireAnswers: searching.partner.userQuestionnaires.map(
            (q) => ({
              questionnaireId: q.questionnaireId,
              optionId: q.optionId,
              isImportant: q.isImportant,
            }),
          ),
          lastActiveTime:
            searching.partner.userActivity?.updateTime ?? new Date(),
          searchingStatus: searching.status,
          isVerified: false, // TODO:: verification logic needed
          expiresTime: dayjs(searching.createTime)
            .add(24 * 2, 'hour')
            .toDate(),
        };
      }),
    );
  }

  async checkSearchingProfile(
    { id }: Fastify.CurrentUser,
    { searchingId }: SearchingIdArgs,
  ): Promise<CheckSearchingReply> {
    // * 3코코아로 프로필 확인 가능
    const searching = await this.database.searching.findUnique({
      where: {
        id: searchingId,
        group: { userId: id },
      },
      select: {
        id: true,
        partnerId: true,
        profileCheckStatus: true,
        groupId: true,
      },
    });

    if (
      !searching ||
      searching.profileCheckStatus !==
        (SearchingProfileCheckStatus.notOpen as number)
    ) {
      throw new CustomError(CustomErrorCode.INVALID_USER_INPUT, {
        userId: id,
        searchingId,
        profileCheckStatus: searching?.profileCheckStatus ?? null,
      });
    }

    const [searchingGroup, cocoaPoint] = await Promise.all([
      this.database.searchingGroup.findUnique({
        where: {
          id: searching.groupId,
        },
        select: {
          searchings: {
            select: {
              id: true,
              profileCheckStatus: true,
            },
          },
        },
      }),

      this.database.cocoaPoint.findUnique({
        where: {
          userId: id,
        },
        select: {
          point: true,
        },
      }),
    ]);

    const canFreeCheck =
      searchingGroup?.searchings?.every(
        (s) =>
          s.profileCheckStatus ===
          (SearchingProfileCheckStatus.notOpen as number),
      ) ?? false;

    if (!canFreeCheck && (!cocoaPoint || cocoaPoint.point < 3)) {
      throw new Error('executeSearch Not enough points for paid search');
    }

    await this.database.$transaction(async (tx) => {
      await tx.searching.update({
        where: {
          id: searchingId,
        },
        data: {
          profileCheckStatus: canFreeCheck
            ? SearchingProfileCheckStatus.free
            : SearchingProfileCheckStatus.paid,
        },
      });

      if (!canFreeCheck) {
        await tx.cocoaPoint.update({
          where: {
            userId: id,
          },
          data: {
            point: {
              decrement: 3,
            },
          },
        });

        await tx.cocoaPointHistory.create({
          data: {
            userId: id,
            changeType: CocoaPointChangeType.paidProfileCheck,
            amount: -3,
          },
        });
      }
    });

    return {
      consumedPoints: canFreeCheck ? 0 : 3,
      remainingPoints: cocoaPoint?.point ?? 0,
    };
  }

  async getSearchingProfile(
    { id }: Fastify.CurrentUser,
    { searchingId }: SearchingIdArgs,
  ): Promise<GetSearchingProfileReply> {
    const searching = await this.database.searching.findUnique({
      where: {
        id: searchingId,
        group: { userId: id },
      },
      select: {
        id: true,
        status: true,
        partnerId: true,
        profileCheckStatus: true,
        createTime: true,
      },
    });

    if (
      !searching ||
      searching.profileCheckStatus ===
        (SearchingProfileCheckStatus.notOpen as number)
    ) {
      throw new CustomError(CustomErrorCode.INVALID_USER_INPUT, {
        userId: id,
        searchingId,
        profileCheckStatus: searching?.profileCheckStatus ?? null,
      });
    }

    const [partner, matching] = await Promise.all([
      this.database.user.findUnique({
        where: {
          id: searching.partnerId,
        },
        select: {
          id: true,
          gender: true,
          profilePhoto: true,
          nickname: true,
          birthDate: true,
          country: true,
          areaLevel1: true,
          locality: true,
          job: true,
          jobDuties: true,
          maritalStatus: true,
          stories: {
            select: { type: true, content: true },
          },
          photoAndDocuments: {
            where: { type: ImageType.USER_IMAGE },
            select: { url: true },
          },
          keywords: {
            select: {
              keyword: true,
            },
          },
          userActivity: {
            select: {
              updateTime: true,
            },
          },
          userQuestionnaires: {
            select: {
              questionnaireId: true,
              optionId: true,
              isImportant: true,
            },
          },
        },
      }),

      this.database.matching.findMany({
        where: {
          OR: [
            {
              userId: id,
              partnerId: searching.partnerId,
            },
            {
              userId: searching.partnerId,
              partnerId: id,
            },
          ],
        },
        select: {
          id: true,
          userId: true,
          partnerId: true,
          status: true,
        },
      }),
    ]);

    if (!partner) {
      throw new CustomError(CustomErrorCode.INVALID_USER_INPUT, {
        searchingId,
        partnerId: searching.partnerId,
        partner,
      });
    }

    const myMatching = matching.find((m) => m.userId === id);
    const partnerMatching = matching.find((m) => m.partnerId === id);

    const { mannerTemperature, evaluationKeywords } =
      await this.chatService.getRecentEvaluations({
        id: partner.id,
        gender: partner.gender,
      });

    return {
      searchingId,
      userId: partner.id,
      profilePhoto: partner.profilePhoto ?? '',
      nickname: partner.nickname ?? '',
      birthDate: partner.birthDate ?? new Date(),
      addressComponent: {
        country: partner.country ?? '',
        areaLevel1: partner.areaLevel1 ?? '',
        locality: partner.locality ?? '',
      },
      keywords: partner.keywords.map((k) => k.keyword),
      mannerTemperature,
      evaluationKeywords,
      job: partner.job ?? 0,
      jobDuties: partner.jobDuties ?? '',
      maritalStatus: partner.maritalStatus ?? 0,
      questionnaireAnswers: partner.userQuestionnaires.map((q) => ({
        questionnaireId: q.questionnaireId,
        optionId: q.optionId,
        isImportant: q.isImportant,
      })),
      lastActiveTime: partner.userActivity?.updateTime ?? new Date(),
      isSentHeart:
        myMatching?.status === MatchingStatus.SENT_HEART ||
        myMatching?.status === MatchingStatus.MATCHED ||
        partnerMatching?.status === MatchingStatus.MATCHED,
      introduction:
        partner.stories.find(
          (s) => s.type === (UserStoryType.introduction as number),
        )?.content ?? '',
      viewOnLove:
        partner.stories.find(
          (s) => s.type === (UserStoryType.viewOnLove as number),
        )?.content ?? '',
      myHobby:
        partner.stories.find(
          (s) => s.type === (UserStoryType.myHobby as number),
        )?.content ?? '',
      subPhotos: partner.photoAndDocuments.map((p) => p.url),
      isVerified: false, // TODO:: verification logic needed
      expiresTime: dayjs(searching.createTime)
        .add(24 * 2, 'hour')
        .toDate(),
      searchingStatus: searching.status,
    };
  }
}
