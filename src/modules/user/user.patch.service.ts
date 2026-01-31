import { Injectable } from '@nestjs/common';

import {
  Gender,
  UserPhotoAndDocumentType,
  UserStoryType,
} from '../../common/constants/userLabel';
import { CustomError, CustomErrorCode } from '../../common/error/custom.error';
import { DatabaseService } from '../database/database.service';
import {
  IntroductionArgs,
  JobArgs,
  KeywordsArgs,
  MaritalStatusArgs,
  ModifyAddressAndCoordinateArgs,
  ModifyHeightArgs,
  MyHobbyArgs,
  ProfilePhotoArgs,
  SubPhotoArgs,
  ViewOnLoveArgs,
} from './dtos/user.args';

@Injectable()
export class UserPatchService {
  constructor(private readonly database: DatabaseService) {}

  async modifyAddressAndCoordinate(
    { id, gender }: Fastify.CurrentUser,
    { address, coordinate }: ModifyAddressAndCoordinateArgs,
  ): Promise<boolean> {
    if (!gender) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        gender,
      });
    }

    const [user, maleUserSearching, femaleUserSearching] = await Promise.all([
      this.database.user.findUnique({
        where: {
          id,
          deleteTime: null,
        },
        select: {
          country: true,
          areaLevel1: true,
          locality: true,
          longitude: true,
          latitude: true,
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

    const point = coordinate
      ? `POINT(${coordinate.longitude} ${coordinate.latitude})`
      : null;

    await this.database.$transaction(async (tx) => {
      await tx.user.update({
        where: {
          id,
        },
        data: {
          country: address?.country ?? user?.country,
          areaLevel1: address?.areaLevel1 ?? user?.areaLevel1,
          locality: address?.locality ?? user?.locality,
          longitude: coordinate?.longitude ?? user?.longitude,
          latitude: coordinate?.latitude ?? user?.latitude,
          updateTime: new Date(),
        },
        select: {
          id: true,
        },
      });

      if (coordinate) {
        switch (true) {
          case gender === Gender.male && !!maleUserSearching:
            await tx.$queryRaw`UPDATE "MaleUserSearching" SET "coordinate" = ST_GeomFromText(${point}, 4326), "updateTime" = ${new Date()} WHERE "id" = ${id};`;
            break;
          case gender === Gender.female && !!femaleUserSearching:
            await tx.$queryRaw`UPDATE "FemaleUserSearching" SET "coordinate" = ST_GeomFromText(${point}, 4326), "updateTime" = ${new Date()} WHERE "id" = ${id};`;
            break;
        }
      }
    });

    return true;
  }

  async modifyHeight(
    { id }: Fastify.CurrentUser,
    { height }: ModifyHeightArgs,
  ): Promise<boolean> {
    await this.database.user.update({
      where: {
        id,
      },
      data: {
        height,
        updateTime: new Date(),
      },
      select: {
        id: true,
      },
    });

    return true;
  }

  async modifyMaritalStatus(
    { id }: Fastify.CurrentUser,
    { maritalStatus }: MaritalStatusArgs,
  ): Promise<boolean> {
    await this.database.user.update({
      where: {
        id,
      },
      data: {
        maritalStatus,
        updateTime: new Date(),
      },
      select: {
        id: true,
      },
    });

    const [maleUserSearching, femaleUserSearching] = await Promise.all([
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

    if (maleUserSearching) {
      await this.database.maleUserSearching.update({
        where: {
          id,
        },
        data: {
          maritalStatus,
        },
        select: {
          id: true,
        },
      });
    }

    if (femaleUserSearching) {
      await this.database.femaleUserSearching.update({
        where: {
          id,
        },
        data: {
          maritalStatus,
        },
        select: {
          id: true,
        },
      });
    }

    return true;
  }

  async modifyJob(
    { id }: Fastify.CurrentUser,
    { job, jobDuties }: JobArgs,
  ): Promise<boolean> {
    await this.database.user.update({
      where: {
        id,
      },
      data: {
        job,
        jobDuties,
        updateTime: new Date(),
      },
      select: {
        id: true,
      },
    });

    return true;
  }

  async modifyKeywords(
    { id }: Fastify.CurrentUser,
    { keywords }: KeywordsArgs,
  ): Promise<boolean> {
    await this.database.$transaction(async (tx) => {
      await tx.userKeyword.deleteMany({
        where: {
          userId: id,
        },
      });

      await tx.userKeyword.createMany({
        data: keywords.map((keyword) => ({
          userId: id,
          keyword,
        })),
      });
    });
    return true;
  }

  async modifyIntroduction(
    { id }: Fastify.CurrentUser,
    { introduction }: IntroductionArgs,
  ): Promise<boolean> {
    const userIntroduction = await this.database.userStory.findFirst({
      where: {
        userId: id,
        type: UserStoryType.introduction,
      },
      select: {
        id: true,
      },
    });

    if (userIntroduction) {
      await this.database.userStory.update({
        where: {
          id: userIntroduction.id,
        },
        data: {
          content: introduction,
          updateTime: new Date(),
        },
      });
    } else {
      await this.database.userStory.create({
        data: {
          userId: id,
          type: UserStoryType.introduction,
          content: introduction,
        },
      });
    }

    return true;
  }

  async modifyMyHobby(
    { id }: Fastify.CurrentUser,
    { myHobby }: MyHobbyArgs,
  ): Promise<boolean> {
    const userHobby = await this.database.userStory.findFirst({
      where: {
        userId: id,
        type: UserStoryType.myHobby,
      },
      select: {
        id: true,
      },
    });

    if (userHobby) {
      await this.database.userStory.update({
        where: {
          id: userHobby.id,
        },
        data: {
          content: myHobby,
          updateTime: new Date(),
        },
      });
    } else {
      await this.database.userStory.create({
        data: {
          userId: id,
          type: UserStoryType.myHobby,
          content: myHobby,
        },
      });
    }

    return true;
  }

  async modifyViewOnLove(
    { id }: Fastify.CurrentUser,
    { viewOnLove }: ViewOnLoveArgs,
  ): Promise<boolean> {
    const userViewOnLove = await this.database.userStory.findFirst({
      where: {
        userId: id,
        type: UserStoryType.viewOnLove,
      },
      select: {
        id: true,
      },
    });

    if (userViewOnLove) {
      await this.database.userStory.update({
        where: {
          id: userViewOnLove.id,
        },
        data: {
          content: viewOnLove,
          updateTime: new Date(),
        },
      });
    } else {
      await this.database.userStory.create({
        data: {
          userId: id,
          type: UserStoryType.viewOnLove,
          content: viewOnLove,
        },
      });
    }

    return true;
  }

  async modifyProfilePhoto(
    { id }: Fastify.CurrentUser,
    { profilePhoto }: ProfilePhotoArgs,
  ): Promise<boolean> {
    await this.database.user.update({
      where: {
        id,
      },
      data: {
        profilePhoto,
        updateTime: new Date(),
      },
      select: {
        id: true,
      },
    });

    return true;
  }

  async modifySubPhotos(
    { id }: Fastify.CurrentUser,
    { subPhotos }: SubPhotoArgs,
  ): Promise<boolean> {
    await this.database.$transaction(async (tx) => {
      await tx.userPhotoAndDocument.updateMany({
        where: {
          userId: id,
          type: UserPhotoAndDocumentType.photo,
        },
        data: {
          deleteTime: new Date(),
        },
      });

      await tx.userPhotoAndDocument.createMany({
        data: subPhotos.map((subPhoto) => ({
          userId: id,
          type: UserPhotoAndDocumentType.photo,
          url: subPhoto,
        })),
      });
    });

    return true;
  }
}
