import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import dayjs from 'dayjs';
import { InjectS3, S3 } from 'nestjs-s3';

import { SignUpStage } from '../../common/constants/authLabel';
import { AuthCacheKey } from '../../common/constants/cacheLabel';
import { ImageFormat, ImageType } from '../../common/constants/imageLabel';
import {
  Gender,
  UserDocumentStatus,
  UserPhotoAndDocumentType,
  UserStoryType,
} from '../../common/constants/userLabel';
import { CustomError, CustomErrorCode } from '../../common/error/custom.error';
import { Environment } from '../../common/validators/env.validator';
import { CacheService } from '../cache/cache.service';
import { ChatService } from '../chat/chat.service';
import { DatabaseService } from '../database/database.service';
import {
  CheckNicknameDuplicationArgs,
  GetPresignedUrlArgs,
  SaveImmutableUserProfileArgs,
  SetContactBlockListArgs,
  SetNotificationSettingArgs,
  UpdateDeviceArgs,
  UpdateFirstUserProfileArgs,
  UpdateSecondUserProfileArgs,
  UpdateThirdUserProfileArgs,
  UpdateUserIdCardArgs,
  UrlArgs,
  VerificationIdArgs,
  VerifyCompanyAndUniversityArgs,
} from './dtos/user.args';
import {
  GetCompanyAndUniversityDocumentReply,
  GetContactBlockListReply,
  GetNotificationSettingReply,
  GetPresignedUrlReply,
  GetUserProfileReply,
} from './dtos/user.reply';

@Injectable()
export class UserService {
  constructor(
    @InjectS3() private readonly s3: S3,
    private readonly chatService: ChatService,
    private readonly database: DatabaseService,
    private readonly cacheService: CacheService,
    private readonly configService: ConfigService,
  ) {}

  async getPresignedUrl(
    { id }: Fastify.CurrentUser,
    { type, format, fileName }: GetPresignedUrlArgs,
  ): Promise<GetPresignedUrlReply> {
    const list = await this.s3.listObjectsV2({
      Bucket: this.configService.get(Environment.S3_IMAGE_BUCKET),
      Prefix: `${id}/${ImageType[type]}/`,
    });

    const existingFile = list.Contents?.map((item) => item.Key);
    let key = `${id}/${ImageType[type]}/${fileName ?? Math.random().toString(36).slice(2, 12)}.${format}`;
    let sequence = 1;

    while (existingFile?.includes(key)) {
      key = `${id}/${ImageType[type]}/${fileName ?? Math.random().toString(36).slice(2, 12)}-${sequence++}.${format}`;
    }

    const command = new PutObjectCommand({
      Bucket: this.configService.get(Environment.S3_IMAGE_BUCKET),
      Key: key,
      ContentType:
        format === ImageFormat.pdf
          ? `application/pdf`
          : format === ImageFormat.m4a
            ? `audio/${format}`
            : `image/${format}`,
    });

    return {
      url: await getSignedUrl(this.s3, command, {
        expiresIn: 10,
      }),
      expiredTime: dayjs().add(10, 'second').unix(),
    };
  }

  async checkAndUpdateNickname(
    { id }: Fastify.CurrentUser,
    { nickname }: CheckNicknameDuplicationArgs,
  ): Promise<boolean> {
    const user = await this.database.user.findFirst({
      where: {
        nickname,
      },
      select: {
        id: true,
      },
    });

    if (!user) {
      await this.database.user.update({
        where: {
          id,
        },
        data: {
          nickname,
          updateTime: new Date(),
        },
      });
    }

    return user?.id === id || !user;
  }

  async saveImmutableUserProfile(
    { id }: Fastify.CurrentUser,
    { name, gender, birthDate }: SaveImmutableUserProfileArgs,
  ): Promise<boolean> {
    const [user, maleUserSearching, femaleUserSearching] = await Promise.all([
      this.database.user.findUnique({
        where: {
          id,
          deleteTime: null,
        },
        select: {
          signUpStage: true,
          gender: true,
        },
      }),

      this.database.maleUserSearching.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
        },
      }),

      this.database.femaleUserSearching.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
        },
      }),
    ]);

    if (!user || user?.signUpStage < (SignUpStage.phoneNumber as number)) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        signUpStage: user?.signUpStage,
      });
    }

    if (user.gender && user.gender !== (gender as number)) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        gender: user.gender,
        inputGender: gender,
      });
    }

    await this.database.user.update({
      where: {
        id,
      },
      data: {
        name,
        gender,
        birthDate: new Date(birthDate),
        updateTime: new Date(),
        signUpStage: Math.max(user.signUpStage, SignUpStage.immutableProfile),
      },
      select: {
        id: true,
      },
    });

    if (maleUserSearching) {
      await this.database.maleUserSearching.update({
        where: { id },
        data: {
          birthDate: new Date(birthDate),
          updateTime: new Date(),
        },
        select: {
          id: true,
        },
      });
    }

    if (femaleUserSearching) {
      await this.database.femaleUserSearching.update({
        where: { id },
        data: {
          birthDate: new Date(birthDate),
          updateTime: new Date(),
        },
        select: {
          id: true,
        },
      });
    }

    await this.cacheService.set({
      key: `${AuthCacheKey.USER_GENDER}${id}`,
      value: gender,
      seconds: 1000 * 60 * 60 * 12, // 12h
    });

    return true;
  }

  async updateUserIdCard(
    { id }: Fastify.CurrentUser,
    { url }: UpdateUserIdCardArgs,
  ): Promise<boolean> {
    const user = await this.database.user.findUnique({
      where: {
        id,
        deleteTime: null,
      },
      select: {
        signUpStage: true,
      },
    });

    if (!user || user?.signUpStage < (SignUpStage.immutableProfile as number)) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        signUpStage: user?.signUpStage,
      });
    }

    await this.database.user.update({
      where: {
        id,
      },
      data: {
        idCard: url,
        updateTime: new Date(),
        signUpStage: Math.max(user.signUpStage, SignUpStage.idCard),
      },
      select: {
        id: true,
      },
    });

    return true;
  }

  async updateFirstUserProfile(
    { id }: Fastify.CurrentUser,
    { maritalStatus, smoke, religion }: UpdateFirstUserProfileArgs,
  ): Promise<boolean> {
    const [user, maleUserSearching, femaleUserSearching] = await Promise.all([
      this.database.user.findUnique({
        where: {
          id,
          deleteTime: null,
        },
        select: {
          signUpStage: true,
        },
      }),

      this.database.maleUserSearching.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
        },
      }),

      this.database.femaleUserSearching.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
        },
      }),
    ]);

    if (!user || user?.signUpStage < (SignUpStage.idCard as number)) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        signUpStage: user?.signUpStage,
      });
    }

    await this.database.user.update({
      where: {
        id,
      },
      data: {
        maritalStatus,
        smoke,
        religion,
        updateTime: new Date(),
        signUpStage: Math.max(user.signUpStage, SignUpStage.firstProfile),
      },
      select: {
        id: true,
      },
    });

    if (maleUserSearching) {
      await this.database.maleUserSearching.update({
        where: { id },
        data: {
          maritalStatus,
          smoke,
          religion,
          updateTime: new Date(),
        },
        select: {
          id: true,
        },
      });
    }

    if (femaleUserSearching) {
      await this.database.femaleUserSearching.update({
        where: { id },
        data: {
          maritalStatus,
          smoke,
          religion,
          updateTime: new Date(),
        },
        select: {
          id: true,
        },
      });
    }

    return true;
  }

  async updateSecondUserProfile(
    { id }: Fastify.CurrentUser,
    {
      height,
      job,
      jobDuties,
      coordinate,
      address,
    }: UpdateSecondUserProfileArgs,
  ): Promise<boolean> {
    const [user, maleUserSearching, femaleUserSearching] = await Promise.all([
      this.database.user.findUnique({
        where: {
          id,
          deleteTime: null,
        },
        select: {
          signUpStage: true,
        },
      }),

      this.database.maleUserSearching.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
        },
      }),

      this.database.femaleUserSearching.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
        },
      }),
    ]);

    if (!user || user?.signUpStage < (SignUpStage.firstProfile as number)) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        signUpStage: user?.signUpStage,
      });
    }

    await this.database.user.update({
      where: {
        id,
      },
      data: {
        height,
        job,
        jobDuties,
        country: address.country,
        areaLevel1: address.areaLevel1,
        locality: address.locality,
        longitude: coordinate.longitude,
        latitude: coordinate.latitude,
        updateTime: new Date(),
        signUpStage: Math.max(user.signUpStage, SignUpStage.secondProfile),
      },
      select: {
        id: true,
      },
    });

    //ST_Distance_Sphere — Returns linear distance in meters between two lon/lat points. Uses a spherical earth and radius of 6370986 meters. Faster than ST_Distance_Spheroid, but less accurate. Only implemented for points.
    //ST_DWithin — Returns true if the geometries are within a given distance
    // console.log(
    //   await this.database
    //     .$queryRaw`SELECT id, ST_DWithin(coordinate::geometry, ST_GeomFromText(${point}, 4326), 0.009), ST_DWithin(coordinate::geography, ST_GeomFromText(${point}, 4326), 900) as dd, ST_DistanceSphere(coordinate::geometry, ST_GeomFromText(${point}, 4326)), ST_DistanceSpheroid(coordinate::geometry, ST_GeomFromText(${point}, 4326)), ST_Distance(coordinate::geometry, ST_GeomFromText(${point}, 4326)), ST_Distance(coordinate::geography, ST_GeomFromText(${point}, 4326)) as ddd, ST_X(coordinate::geometry), ST_Y(coordinate::geometry)  FROM "UserLocation";`,
    // );
    // 미터(meter) 단위
    // ST_DistanceSphere(location::geometry, ST_MakePoint(${longitude}, ${latitude}))
    // const userLocation: { st_x: number; st_y: number }[] = await this.database
    //   .$queryRaw`SELECT ST_X(coordinate::geometry), ST_Y(coordinate::geometry)  FROM "User" WHERE "id" = ${id};`;

    const point = `POINT(${coordinate.longitude} ${coordinate.latitude})`;

    if (maleUserSearching) {
      await this.database
        .$queryRaw`UPDATE "MaleUserSearching" SET "coordinate" = ST_GeomFromText(${point}, 4326), "updateTime" = ${new Date()} WHERE "id" = ${id};`;
    }

    if (femaleUserSearching) {
      await this.database
        .$queryRaw`UPDATE "FemaleUserSearching" SET "coordinate" = ST_GeomFromText(${point}, 4326), "updateTime" = ${new Date()} WHERE "id" = ${id};`;
    }

    return true;
  }

  async updateThirdUserProfile(
    { id }: Fastify.CurrentUser,
    {
      profilePhoto,
      introduction,
      myHobby,
      viewOnLove,
      subPhotos,
      keywords,
    }: UpdateThirdUserProfileArgs,
  ): Promise<boolean> {
    const [user, userStory, userPhotos, userKeywords] = await Promise.all([
      this.database.user.findUnique({
        where: {
          id,
          deleteTime: null,
        },
        select: {
          signUpStage: true,
        },
      }),

      this.database.userStory.findMany({
        where: {
          userId: id,
        },
        select: {
          id: true,
          type: true,
          content: true,
        },
      }),

      this.database.userPhotoAndDocument.findMany({
        where: {
          userId: id,
          type: UserPhotoAndDocumentType.photo,
          deleteTime: null,
        },
        select: { id: true, url: true },
      }),

      this.database.userKeyword.findMany({
        where: {
          userId: id,
        },
        select: { id: true, keyword: true },
      }),
    ]);

    if (!user || user?.signUpStage < (SignUpStage.secondProfile as number)) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        signUpStage: user?.signUpStage,
      });
    }

    const existIntroduction = userStory.find(
      (story) => (story.type as UserStoryType) === UserStoryType.introduction,
    );
    const existMyHobby = userStory.find(
      (story) => (story.type as UserStoryType) === UserStoryType.myHobby,
    );
    const existViewOnLove = userStory.find(
      (story) => (story.type as UserStoryType) === UserStoryType.viewOnLove,
    );

    const newUserStory = [
      existIntroduction
        ? {
            id:
              introduction === existIntroduction.content
                ? null
                : existIntroduction.id,
            type: existIntroduction.type,
            content: introduction,
          }
        : {
            id: undefined,
            type: UserStoryType.introduction,
            content: introduction,
          },
      existMyHobby
        ? {
            id: myHobby === existMyHobby.content ? null : existMyHobby.id,
            type: existMyHobby.type,
            content: myHobby,
          }
        : {
            id: undefined,
            type: UserStoryType.myHobby,
            content: myHobby,
          },
      existViewOnLove
        ? {
            id:
              viewOnLove === existViewOnLove.content
                ? null
                : existViewOnLove.id,
            type: existViewOnLove.type,
            content: viewOnLove,
          }
        : {
            id: undefined,
            type: UserStoryType.viewOnLove,
            content: viewOnLove,
          },
    ];

    const createUserHistory = newUserStory.filter(
      (story) => story.id === undefined,
    );
    const updateUserHistory = newUserStory.filter((story) => story.id);
    const createUserPhotos = subPhotos
      ? subPhotos.filter(
          (photo) => !userPhotos.find((userPhoto) => userPhoto.url === photo),
        )
      : [];
    const deleteUserPhotos = userPhotos.filter(
      (userPhoto) => !subPhotos?.find((photo) => userPhoto.url === photo),
    );
    const createUserKeywords = keywords.filter(
      (keyword) =>
        !userKeywords.find((userKeyword) => userKeyword.keyword === keyword),
    );
    const deleteUserKeywords = userKeywords.filter(
      (userKeyword) =>
        !keywords.find((keyword) => userKeyword.keyword === keyword),
    );

    await this.database.$transaction(async (tx) => {
      await tx.user.update({
        where: {
          id,
        },
        data: {
          profilePhoto,
          updateTime: new Date(),
          stories: createUserHistory.length
            ? {
                createMany: {
                  data: createUserHistory,
                },
              }
            : undefined,
          keywords: createUserKeywords.length
            ? {
                createMany: {
                  data: createUserKeywords.map((keyword) => ({
                    keyword,
                  })),
                },
              }
            : undefined,
          photoAndDocuments: createUserPhotos.length
            ? {
                createMany: {
                  data: createUserPhotos.map((url) => ({
                    type: UserPhotoAndDocumentType.photo,
                    url,
                  })),
                },
              }
            : undefined,
          signUpStage: Math.max(user.signUpStage, SignUpStage.thirdProfile),
        },
        select: {
          id: true,
        },
      });

      await Promise.all(
        updateUserHistory.map(async (story) => {
          if (story.id) {
            await tx.userStory.update({
              where: {
                id: story.id,
              },
              data: {
                content: story.content,
                updateTime: new Date(),
              },
            });
          }
        }),
      );

      if (deleteUserKeywords.length) {
        await tx.userKeyword.deleteMany({
          where: {
            id: {
              in: deleteUserKeywords.map((userKeyword) => userKeyword.id),
            },
          },
        });
      }

      if (deleteUserPhotos.length) {
        await tx.userPhotoAndDocument.updateMany({
          where: {
            id: {
              in: deleteUserPhotos.map((userPhoto) => userPhoto.id),
            },
          },
          data: {
            deleteTime: new Date(),
          },
        });
      }
    });

    return true;
  }

  async upsertVoiceRecord(
    { id, gender }: Fastify.CurrentUser,
    { url }: UrlArgs,
  ): Promise<boolean> {
    const [
      user,
      existingVoiceRecord,
      matchingCriteria,
      maleUserSearching,
      femaleUserSearching,
    ] = await Promise.all([
      this.database.user.findUnique({
        where: {
          id,
          deleteTime: null,
        },
        select: {
          id: true,
          smoke: true,
          religion: true,
          birthDate: true,
          maritalStatus: true,
          longitude: true,
          latitude: true,
          signUpStage: true,
        },
      }),

      this.database.userPhotoAndDocument.findFirst({
        where: {
          userId: id,
          type: UserPhotoAndDocumentType.voiceRecord,
          deleteTime: null,
        },
        select: {
          id: true,
        },
      }),

      this.database.matchingCriteria.findUnique({
        where: { userId: id },
        select: {
          matchingDistance: true,
        },
      }),

      this.database.maleUserSearching.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
        },
      }),

      this.database.femaleUserSearching.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
        },
      }),
    ]);

    if (
      !user ||
      user?.signUpStage < (SignUpStage.importantQuestion as number)
    ) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        signUpStage: user?.signUpStage,
      });
    }

    await this.database.$transaction(async (tx) => {
      if (existingVoiceRecord) {
        await tx.userPhotoAndDocument.update({
          where: {
            id: existingVoiceRecord.id,
          },
          data: {
            url,
          },
          select: {
            id: true,
          },
        });
      } else {
        await tx.userPhotoAndDocument.create({
          data: {
            userId: id,
            type: UserPhotoAndDocumentType.voiceRecord,
            url,
          },

          select: {
            id: true,
          },
        });
      }

      if (user.signUpStage === (SignUpStage.importantQuestion as number)) {
        await tx.user.update({
          where: {
            id,
          },
          data: {
            signUpStage: SignUpStage.voiceRecord,
          },
        });
      }

      const point = `POINT(${user.longitude} ${user.latitude})`;

      if (gender === Gender.male && !maleUserSearching) {
        await tx.$queryRaw`INSERT INTO "MaleUserSearching" ("id", "smoke", "religion", "birthDate", "maritalStatus", "matchingDistance", "coordinate", "updateTime") VALUES (${id}, ${user.smoke}, ${user.religion}, ${user.birthDate}, ${user.maritalStatus}, ${matchingCriteria?.matchingDistance ?? 100000}, ST_GeomFromText(${point}, 4326), ${new Date()});`;
      }

      if (gender === Gender.female && !femaleUserSearching) {
        await tx.$queryRaw`INSERT INTO "FemaleUserSearching" ("id", "smoke", "religion", "birthDate", "maritalStatus", "matchingDistance", "coordinate", "updateTime") VALUES (${id}, ${user.smoke}, ${user.religion}, ${user.birthDate}, ${user.maritalStatus}, ${matchingCriteria?.matchingDistance ?? 100000}, ST_GeomFromText(${point}, 4326), ${new Date()});`;
      }
    });

    return true;
  }

  async getUserProfile({
    id,
    gender,
  }: Fastify.CurrentUser): Promise<GetUserProfileReply> {
    const user = await this.database.user.findUnique({
      where: {
        id,
        deleteTime: null,
      },
      select: {
        id: true,
        email: true,
        nickname: true,
        gender: true,
        birthDate: true,
        profilePhoto: true,
        maritalStatus: true,
        height: true,
        job: true,
        jobDuties: true,
        smoke: true,
        religion: true,
        country: true,
        areaLevel1: true,
        locality: true,
        longitude: true,
        latitude: true,
        photoAndDocuments: {
          where: {
            type: UserPhotoAndDocumentType.photo,
            deleteTime: null,
          },
          select: {
            url: true,
          },
        },
        keywords: {
          select: {
            keyword: true,
          },
        },
        stories: {
          select: {
            type: true,
            content: true,
          },
        },
        cocoaPoint: {
          select: {
            point: true,
          },
        },
        userQuestionnaires: {
          where: {
            deleteTime: null,
          },
          select: {
            questionnaireId: true,
            optionId: true,
            isImportant: true,
          },
        },
      },
    });

    if (!user) {
      throw new CustomError(CustomErrorCode.INTERNAL_SERVER_ERROR, {
        userId: id,
      });
    }

    const { mannerTemperature } = await this.chatService.getRecentEvaluations({
      id,
      gender,
    });

    return {
      cocoaPoint: user.cocoaPoint?.point ?? 0,
      mannerTemperature,
      userId: user.id,
      email: user.email,
      nickname: user.nickname,
      gender: user.gender,
      birthDate: user.birthDate && dayjs(user.birthDate).format('YYYY-MM-DD'),
      maritalStatus: user.maritalStatus,
      height: user.height,
      job: user.job,
      jobDuties: user.jobDuties,
      smoke: user.smoke,
      religion: user.religion,
      addressComponent:
        user.country && user.areaLevel1 && user.locality
          ? {
              country: user.country,
              areaLevel1: user.areaLevel1,
              locality: user.locality,
            }
          : null,
      profilePhoto: user.profilePhoto,
      subPhotos: user.photoAndDocuments.map((photo) => photo.url),
      keywords: user.keywords.map((keywords) => keywords.keyword),
      introduction:
        user.stories.find(
          (story) =>
            (story.type as UserStoryType) === UserStoryType.introduction,
        )?.content ?? null,
      myHobby:
        user.stories.find(
          (story) => (story.type as UserStoryType) === UserStoryType.myHobby,
        )?.content ?? null,
      viewOnLove:
        user.stories.find(
          (story) => (story.type as UserStoryType) === UserStoryType.viewOnLove,
        )?.content ?? null,
      coordinate:
        user.latitude && user.longitude
          ? {
              longitude: user.longitude,
              latitude: user.latitude,
            }
          : null,
      questionnaireAnswers: user.userQuestionnaires,
    };
  }

  async updateDevice(
    { id }: Fastify.CurrentUser,
    data: UpdateDeviceArgs,
  ): Promise<boolean> {
    await this.database.userDevice.upsert({
      where: {
        userId: id,
      },
      create: {
        userId: id,
        ...data,
        firstInstallTime: new Date(data.firstInstallTime),
      },
      update: {
        ...data,
        firstInstallTime: new Date(data.firstInstallTime),
        updateTime: new Date(),
      },
    });

    return true;
  }

  async setContactBlockList(
    { id }: Fastify.CurrentUser,
    data: SetContactBlockListArgs[],
  ): Promise<boolean> {
    const newPhoneNumberList = data.map((item) => item.phoneNumber);

    const [existingBlockList, phoneNumberUsers] = await Promise.all([
      this.database.contactBlockList.findMany({
        where: {
          userId: id,
        },
        select: {
          id: true,
          phoneNumber: true,
        },
      }),

      this.database.user.findMany({
        where: {
          phoneNumber: {
            in: newPhoneNumberList,
          },
        },
        select: {
          id: true,
          phoneNumber: true,
        },
      }),
    ]);

    const existingPhoneNumberList = existingBlockList.map(
      (item) => item.phoneNumber,
    );

    const createBlockList = data.filter(
      (item) => !existingPhoneNumberList.includes(item.phoneNumber),
    );
    const deleteBlockList = existingBlockList.filter(
      (block) => !newPhoneNumberList.includes(block.phoneNumber),
    );
    const updateBlockList = existingBlockList
      .filter((block) => newPhoneNumberList.includes(block.phoneNumber))
      .map((block) => {
        const updatedData = data.find(
          (item) => item.phoneNumber === block.phoneNumber,
        );
        return {
          ...block,
          ...updatedData,
        };
      });

    const phoneNumberToUserId = phoneNumberUsers.reduce(
      (acc, user) => {
        acc[user.phoneNumber ?? '_'] = user.id;
        return acc;
      },
      {} as Record<string, number>,
    );

    await this.database.$transaction(async (tx) => {
      if (createBlockList.length) {
        await tx.contactBlockList.createMany({
          data: createBlockList.map((item) => ({
            userId: id,
            contactId: item.contactId,
            name: item.name,
            phoneNumber: item.phoneNumber,
            blockUserId: phoneNumberToUserId[item.phoneNumber] ?? null,
          })),
        });
      }

      if (deleteBlockList.length) {
        await tx.contactBlockList.deleteMany({
          where: {
            id: {
              in: deleteBlockList.map((block) => block.id),
            },
          },
        });
      }

      if (updateBlockList.length) {
        await Promise.all(
          updateBlockList.map((block) =>
            tx.contactBlockList.update({
              where: {
                id: block.id,
              },
              data: {
                contactId: block.contactId,
                name: block.name,
                phoneNumber: block.phoneNumber,
                blockUserId: phoneNumberToUserId[block.phoneNumber] ?? null,
              },
            }),
          ),
        );
      }
    });

    return true;
  }

  async getContactBlockList({
    id,
  }: Fastify.CurrentUser): Promise<GetContactBlockListReply[]> {
    const existingBlockList = await this.database.contactBlockList.findMany({
      where: {
        userId: id,
      },
      select: {
        contactId: true,
        name: true,
        phoneNumber: true,
      },
    });

    return existingBlockList;
  }

  async setNotificationSetting(
    { id }: Fastify.CurrentUser,
    data: SetNotificationSettingArgs,
  ): Promise<boolean> {
    await this.database.userNotificationSetting.upsert({
      where: {
        userId: id,
      },
      create: {
        userId: id,
        ...data,
      },
      update: {
        ...data,
        updateTime: new Date(),
      },
      select: {
        id: true,
      },
    });

    return true;
  }

  async getNotificationSetting({
    id,
  }: Fastify.CurrentUser): Promise<GetNotificationSettingReply> {
    const notificationSettings =
      await this.database.userNotificationSetting.findUnique({
        where: {
          userId: id,
        },
        select: {
          chatMessage: true,
          newChatRoom: true,
          newLike: true,
          partnerVerification: true,
          referralReward: true,
        },
      });

    return {
      chatMessage: notificationSettings?.chatMessage ?? true,
      newChatRoom: notificationSettings?.newChatRoom ?? true,
      newLike: notificationSettings?.newLike ?? true,
      partnerVerification: notificationSettings?.partnerVerification ?? true,
      referralReward: notificationSettings?.referralReward ?? true,
    };
  }

  async getCompanyAndUniversityDocuments({
    id,
  }: Fastify.CurrentUser): Promise<GetCompanyAndUniversityDocumentReply[]> {
    const documents = await this.database.userPhotoAndDocument.findMany({
      where: {
        userId: id,
        type: {
          in: [
            UserPhotoAndDocumentType.universityDocument,
            UserPhotoAndDocumentType.companyDocument,
          ],
        },
        deleteTime: null,
      },
      select: {
        id: true,
        type: true,
        status: true,
        url: true,
      },
    });

    return documents.map((doc) => {
      const filename = decodeURIComponent(doc.url).split('/').pop() || '';
      const name = filename.split('.').slice(0, -1).join('.');
      const extension = filename.split('.').pop() || '';

      return {
        verificationId: doc.id,
        type: doc.type,
        status:
          (doc.status as UserDocumentStatus) ?? UserDocumentStatus.submitted,
        url: doc.url,
        fileName: name,
        format: extension,
      };
    });
  }

  async verifyCompanyAndUniversity(
    { id }: Fastify.CurrentUser,
    data: VerifyCompanyAndUniversityArgs[],
  ): Promise<boolean> {
    const existingDocuments = await this.database.userPhotoAndDocument.findMany(
      {
        where: {
          userId: id,
          type: {
            in: [
              UserPhotoAndDocumentType.universityDocument,
              UserPhotoAndDocumentType.companyDocument,
            ],
          },
          deleteTime: null,
        },
        select: {
          id: true,
          type: true,
          url: true,
        },
      },
    );

    const newDocuments = data.filter(
      (item) => !existingDocuments.some((doc) => doc.type === item.type),
    );
    const updatedDocuments = data.filter((item) =>
      existingDocuments.some(
        (doc) => doc.type === item.type && doc.url !== item.url,
      ),
    );

    await this.database.$transaction(async (tx) => {
      if (newDocuments.length) {
        await tx.userPhotoAndDocument.createMany({
          data: newDocuments.map((item) => ({
            userId: id,
            type: item.type,
            status: UserDocumentStatus.submitted,
            url: item.url,
          })),
        });
      }

      if (updatedDocuments.length) {
        await Promise.all(
          updatedDocuments.map((item) =>
            tx.userPhotoAndDocument.update({
              where: {
                id: existingDocuments.find((doc) => doc.type === item.type)?.id,
              },
              data: {
                status: UserDocumentStatus.submitted,
                url: item.url,
                createTime: new Date(),
              },
            }),
          ),
        );
      }
    });

    return true;
  }

  async deleteCompanyAndUniversity(
    { id }: Fastify.CurrentUser,
    { verificationId }: VerificationIdArgs,
  ): Promise<boolean> {
    const existingDocuments =
      await this.database.userPhotoAndDocument.findUnique({
        where: {
          id: verificationId,
          userId: id,
          type: {
            in: [
              UserPhotoAndDocumentType.universityDocument,
              UserPhotoAndDocumentType.companyDocument,
            ],
          },
          deleteTime: null,
        },
        select: {
          id: true,
        },
      });

    if (!existingDocuments) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        verificationId,
      });
    }

    await this.database.userPhotoAndDocument.update({
      where: {
        id: existingDocuments.id,
      },
      data: {
        deleteTime: new Date(),
      },
      select: {
        id: true,
      },
    });

    // TODO:: If the document is deleted, we might need to update the user's verification status or notify them.
    // For now, we just mark the document as deleted.

    return true;
  }
}
