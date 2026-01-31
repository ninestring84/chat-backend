import {
  Body,
  Controller,
  Delete,
  Get,
  ParseArrayPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { User } from '../../common/decorators/user.decorator';
import {
  CheckNicknameDuplicationArgs,
  GetPresignedUrlArgs,
  IntroductionArgs,
  JobArgs,
  KeywordsArgs,
  MaritalStatusArgs,
  ModifyAddressAndCoordinateArgs,
  ModifyHeightArgs,
  MyHobbyArgs,
  ProfilePhotoArgs,
  SaveImmutableUserProfileArgs,
  SetContactBlockListArgs,
  SetNotificationSettingArgs,
  SubPhotoArgs,
  UpdateDeviceArgs,
  UpdateFirstUserProfileArgs,
  UpdateSecondUserProfileArgs,
  UpdateThirdUserProfileArgs,
  UpdateUserIdCardArgs,
  UrlArgs,
  VerificationIdArgs,
  VerifyCompanyAndUniversityArgs,
  ViewOnLoveArgs,
} from './dtos/user.args';
import {
  GetCompanyAndUniversityDocumentReply,
  GetContactBlockListReply,
  GetNotificationSettingReply,
  GetPresignedUrlReply,
  GetUserProfileReply,
} from './dtos/user.reply';
import { UserPatchService } from './user.patch.service';
import { UserService } from './user.service';

@ApiBearerAuth('token')
@ApiTags('user API')
@UseGuards(ThrottlerGuard)
@Throttle({})
@Controller('user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly userPatchService: UserPatchService,
  ) {}

  @ApiResponse({
    type: GetPresignedUrlReply,
    description: 'user presigned url',
  })
  @Get('presignedUrl')
  async getPresignedUrl(
    @User() user: Fastify.CurrentUser,
    @Query() data: GetPresignedUrlArgs,
  ): Promise<GetPresignedUrlReply> {
    return this.userService.getPresignedUrl(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'check and update nickname duplication',
  })
  @Post('nickname')
  async checkAndUpdateNickname(
    @User() user: Fastify.CurrentUser,
    @Body() data: CheckNicknameDuplicationArgs,
  ): Promise<boolean> {
    return await this.userService.checkAndUpdateNickname(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'save user id card',
  })
  @Post('idCard')
  async updateUserIdCard(
    @User() user: Fastify.CurrentUser,
    @Body() data: UpdateUserIdCardArgs,
  ): Promise<boolean> {
    return this.userService.updateUserIdCard(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'save immutable user profile',
  })
  @Post('profile/immutable')
  async saveImmutableUserProfile(
    @User() user: Fastify.CurrentUser,
    @Body() data: SaveImmutableUserProfileArgs,
  ): Promise<boolean> {
    return this.userService.saveImmutableUserProfile(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'update first user profile',
  })
  @Post('profile/first')
  async updateFirstUserProfile(
    @User() user: Fastify.CurrentUser,
    @Body() data: UpdateFirstUserProfileArgs,
  ): Promise<boolean> {
    return this.userService.updateFirstUserProfile(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'update second user profile',
  })
  @Post('profile/second')
  async updateSecondUserProfile(
    @User() user: Fastify.CurrentUser,
    @Body() data: UpdateSecondUserProfileArgs,
  ): Promise<boolean> {
    return this.userService.updateSecondUserProfile(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'update third user profile',
  })
  @Post('profile/third')
  async updateThirdUserProfile(
    @User() user: Fastify.CurrentUser,
    @Body() data: UpdateThirdUserProfileArgs,
  ): Promise<boolean> {
    return this.userService.updateThirdUserProfile(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'upsert third user profile',
  })
  @Post('voiceRecord')
  async upsertVoiceRecord(
    @User() user: Fastify.CurrentUser,
    @Body() data: UrlArgs,
  ): Promise<boolean> {
    return this.userService.upsertVoiceRecord(user, data);
  }

  @ApiResponse({
    type: GetUserProfileReply,
    description: 'get user profile',
  })
  @Get('profile')
  async getUserProfile(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetUserProfileReply> {
    return this.userService.getUserProfile(user);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify address and coordinate',
  })
  @Patch('address/coordinate')
  async modifyAddressAndCoordinate(
    @User() user: Fastify.CurrentUser,
    @Body() data: ModifyAddressAndCoordinateArgs,
  ): Promise<boolean> {
    return this.userPatchService.modifyAddressAndCoordinate(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'update device',
  })
  @Post('device')
  async updateDevice(
    @User() user: Fastify.CurrentUser,
    @Body() data: UpdateDeviceArgs,
  ): Promise<boolean> {
    return this.userService.updateDevice(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'set contact block list',
  })
  @Post('contact/blockList')
  @ApiBody({
    type: SetContactBlockListArgs,
    isArray: true,
    description: 'List of contact block list items',
  })
  async setContactBlockList(
    @User() user: Fastify.CurrentUser,
    @Body(
      new ParseArrayPipe({
        items: SetContactBlockListArgs,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    data: SetContactBlockListArgs[],
  ): Promise<boolean> {
    return this.userService.setContactBlockList(user, data);
  }

  @ApiResponse({
    type: GetContactBlockListReply,
    isArray: true,
    description: 'get contact block list',
  })
  @Get('contact/blockList')
  async getContactBlockList(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetContactBlockListReply[]> {
    return this.userService.getContactBlockList(user);
  }

  @ApiResponse({
    type: Boolean,
    description: 'set notification setting',
  })
  @Post('notification/setting')
  async setNotificationSetting(
    @User() user: Fastify.CurrentUser,
    @Body() data: SetNotificationSettingArgs,
  ): Promise<boolean> {
    return this.userService.setNotificationSetting(user, data);
  }

  @ApiResponse({
    type: GetNotificationSettingReply,
    description: 'get notification setting',
  })
  @Get('notification/setting')
  async getNotificationSetting(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetNotificationSettingReply> {
    return this.userService.getNotificationSetting(user);
  }

  @ApiResponse({
    type: GetCompanyAndUniversityDocumentReply,
    isArray: true,
    description: 'get company and university documents',
  })
  @Get('companyUniversity/documents')
  async getCompanyAndUniversityDocuments(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetCompanyAndUniversityDocumentReply[]> {
    return this.userService.getCompanyAndUniversityDocuments(user);
  }

  @ApiResponse({
    type: Boolean,
    description: 'verify company and university',
  })
  @Post('verify/companyUniversity')
  @ApiBody({
    type: VerifyCompanyAndUniversityArgs,
    isArray: true,
    description: 'List of company and university verification items',
  })
  async verifyCompanyAndUniversity(
    @User() user: Fastify.CurrentUser,
    @Body(
      new ParseArrayPipe({
        items: VerifyCompanyAndUniversityArgs,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    data: VerifyCompanyAndUniversityArgs[],
  ): Promise<boolean> {
    return this.userService.verifyCompanyAndUniversity(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'delete company and university',
  })
  @Delete('delete/companyUniversity')
  async deleteCompanyAndUniversity(
    @User() user: Fastify.CurrentUser,
    @Body() data: VerificationIdArgs,
  ): Promise<boolean> {
    return this.userService.deleteCompanyAndUniversity(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify user height',
  })
  @Patch('height')
  async modifyHeight(
    @User() user: Fastify.CurrentUser,
    @Body() data: ModifyHeightArgs,
  ): Promise<boolean> {
    return this.userPatchService.modifyHeight(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify user marital status',
  })
  @Patch('maritalStatus')
  async modifyMaritalStatus(
    @User() user: Fastify.CurrentUser,
    @Body() data: MaritalStatusArgs,
  ): Promise<boolean> {
    return this.userPatchService.modifyMaritalStatus(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify user job',
  })
  @Patch('job')
  async modifyJob(
    @User() user: Fastify.CurrentUser,
    @Body() data: JobArgs,
  ): Promise<boolean> {
    return this.userPatchService.modifyJob(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify user keywords',
  })
  @Patch('keywords')
  async modifyKeywords(
    @User() user: Fastify.CurrentUser,
    @Body() data: KeywordsArgs,
  ): Promise<boolean> {
    return this.userPatchService.modifyKeywords(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify user introduction',
  })
  @Patch('introduction')
  async modifyIntroduction(
    @User() user: Fastify.CurrentUser,
    @Body() data: IntroductionArgs,
  ): Promise<boolean> {
    return this.userPatchService.modifyIntroduction(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify user myHobby',
  })
  @Patch('myHobby')
  async modifyMyHobby(
    @User() user: Fastify.CurrentUser,
    @Body() data: MyHobbyArgs,
  ): Promise<boolean> {
    return this.userPatchService.modifyMyHobby(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify user viewOnLove',
  })
  @Patch('viewOnLove')
  async modifyViewOnLove(
    @User() user: Fastify.CurrentUser,
    @Body() data: ViewOnLoveArgs,
  ): Promise<boolean> {
    return this.userPatchService.modifyViewOnLove(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify user profile photo',
  })
  @Patch('profilePhoto')
  async modifyProfilePhoto(
    @User() user: Fastify.CurrentUser,
    @Body() data: ProfilePhotoArgs,
  ): Promise<boolean> {
    return this.userPatchService.modifyProfilePhoto(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify user sub photos',
  })
  @Patch('subPhotos')
  async modifySubPhotos(
    @User() user: Fastify.CurrentUser,
    @Body() data: SubPhotoArgs,
  ): Promise<boolean> {
    return this.userPatchService.modifySubPhotos(user, data);
  }
}
