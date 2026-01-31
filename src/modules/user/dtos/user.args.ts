import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  IsTimeZone,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

import { Device } from '../../../common/constants/appLabel';
import { ImageFormat, ImageType } from '../../../common/constants/imageLabel';
import {
  Gender,
  Job,
  MaritalStatus,
  Religion,
  UserPhotoAndDocumentType,
} from '../../../common/constants/userLabel';
import { PhoneNumberArgs } from '../../../modules/auth/dtos/auth.args';

export class GetPresignedUrlArgs {
  @ApiProperty({
    enum: ImageType,
    default: ImageType.USER_IMAGE,
    description: 'image type (1: user image)',
  })
  @IsEnum(ImageType)
  @IsInt()
  @Transform(({ value }: { value: string }) => Number(value))
  type: ImageType;

  @ApiProperty({
    enum: ImageFormat,
    default: ImageFormat.jpg,
    description: 'image format (jpeg | png | gif)',
  })
  @IsEnum(ImageFormat)
  @IsString()
  format: ImageFormat;

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    default: 'file-name',
    description: 'file name for the presigned URL',
  })
  @IsOptional()
  @IsString()
  @Length(1, 200)
  @Transform(({ value }: { value: string }) => value.trim())
  fileName: string | null;
}

export class CheckNicknameDuplicationArgs {
  @ApiProperty({
    type: String,
    default: 'nickname',
    description: 'nickname duplication check and update',
  })
  @IsString()
  @Length(1, 20)
  @Transform(({ value }: { value: string }) => value.trim())
  nickname: string;
}

export class Coordinate {
  @ApiProperty({
    type: Number,
    default: 126.7232206,
    description: 'longitude',
  })
  @IsLongitude()
  longitude: number;

  @ApiProperty({
    type: Number,
    default: 37.6069862,
    description: 'latitude',
  })
  @IsLatitude()
  latitude: number;
}

export class UpdateUserIdCardArgs {
  @ApiProperty({
    type: String,
    default: 'url',
    description: 'user id card url',
  })
  @IsString()
  @Length(1, 100)
  url: string;
}

export class SaveImmutableUserProfileArgs {
  @ApiProperty({
    type: String,
    default: 'name',
    description: 'user name',
  })
  @IsString()
  @Length(1, 20)
  @Transform(({ value }: { value: string }) => value.trim())
  name: string;

  @ApiProperty({
    enum: Gender,
    default: Gender.male,
    description: 'gender',
  })
  @IsEnum(Gender)
  @IsInt()
  gender: Gender;

  @ApiProperty({
    type: String,
    default: '2000-01-01',
    description: 'birth date',
  })
  @IsDateString()
  birthDate: string;
}

export class MaritalStatusArgs {
  @ApiProperty({
    enum: MaritalStatus,
    default: MaritalStatus.single,
    description: 'marital status',
  })
  @IsEnum(MaritalStatus)
  @IsInt()
  maritalStatus: MaritalStatus;
}

export class UpdateFirstUserProfileArgs extends MaritalStatusArgs {
  @ApiProperty({
    type: Boolean,
    default: true,
    description: 'smoking status',
  })
  @IsBoolean()
  smoke: boolean;

  @ApiProperty({
    enum: Religion,
    default: Religion.noReligion,
    description: 'religion',
  })
  @IsEnum(Religion)
  @IsInt()
  religion: Religion;
}

export class ModifyHeightArgs {
  @ApiProperty({
    type: Number,
    default: 180.1,
    description: 'height',
  })
  @IsNumber()
  @Min(50)
  @Max(300)
  height: number;
}

export class JobArgs {
  @ApiProperty({
    enum: Job,
    default: Job.professional,
    description: 'job',
  })
  @IsEnum(Job)
  @IsInt()
  job: Job;

  @ApiProperty({
    type: String,
    default: 'backend',
    description: 'job duties',
  })
  @IsString()
  @Length(1, 100)
  jobDuties: string;
}

class Address {
  @ApiProperty({
    type: String,
    default: 'japan',
    description: 'address country',
  })
  @IsString()
  @Length(1, 100)
  country: string;

  @ApiProperty({
    type: String,
    default: '서울',
    description: 'address area level 1',
  })
  @IsString()
  @Length(1, 100)
  areaLevel1: string;

  @ApiProperty({
    type: String,
    default: '강남',
    description: 'address locality',
  })
  @IsString()
  @Length(1, 100)
  locality: string;
}

export class UpdateSecondUserProfileArgs extends ModifyHeightArgs {
  @ApiProperty({
    enum: Job,
    default: Job.professional,
    description: 'job',
  })
  @IsEnum(Job)
  @IsInt()
  job: Job;

  @ApiProperty({
    type: String,
    default: 'backend',
    description: 'job duties',
  })
  @IsString()
  @Length(1, 100)
  jobDuties: string;

  @ApiProperty({
    type: Coordinate,
    default: { longitude: 126.7232206, latitude: 37.6069862 },
    description: 'coordinate',
  })
  @ValidateNested()
  @Type(() => Coordinate)
  coordinate: Coordinate;

  @ApiProperty({
    type: Address,
    default: { country: 'japan', areaLevel1: '서울', locality: '강남' },
    description: 'address',
  })
  @ValidateNested()
  @Type(() => Address)
  address: Address;
}

export class KeywordsArgs {
  @ApiProperty({
    type: String,
    isArray: true,
    default: ['developer'],
    description: 'user keywords',
  })
  @IsArray()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @Length(1, 10, { each: true })
  keywords: string[];
}

export class IntroductionArgs {
  @ApiProperty({
    type: String,
    default: 'developer',
    description: 'user view on life',
  })
  @IsString()
  @Length(1, 400)
  introduction: string;
}

export class MyHobbyArgs {
  @ApiProperty({
    type: String,
    default: 'developer',
    description: 'user view on hobby',
  })
  @IsString()
  @Length(1, 400)
  myHobby: string;
}

export class ViewOnLoveArgs {
  @ApiProperty({
    type: String,
    default: 'developer',
    description: 'user view on love',
  })
  @IsString()
  @Length(1, 400)
  viewOnLove: string;
}

export class ProfilePhotoArgs {
  @ApiProperty({
    type: String,
    default: 'url',
    description: 'profile photo url',
  })
  @IsString()
  @Length(1, 100)
  profilePhoto: string;
}

export class SubPhotoArgs {
  @ApiProperty({
    type: String,
    isArray: true,
    nullable: true,
    required: false,
    default: ['url'],
    description: 'user sub photos',
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Length(1, 100, { each: true })
  subPhotos: string[];
}

export class UpdateThirdUserProfileArgs extends KeywordsArgs {
  @ApiProperty({
    type: String,
    default: 'url',
    description: 'profile photo url',
  })
  @IsString()
  @Length(1, 100)
  profilePhoto: string;

  @ApiProperty({
    type: String,
    isArray: true,
    nullable: true,
    required: false,
    default: ['url'],
    description: 'user sub photos',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Length(1, 100, { each: true })
  subPhotos: string[] | null;

  @ApiProperty({
    type: String,
    default: 'developer',
    description: 'user view on life',
  })
  @IsString()
  @Length(1, 400)
  introduction: string;

  @ApiProperty({
    type: String,
    default: 'developer',
    description: 'user view on hobby',
  })
  @IsString()
  @Length(1, 400)
  myHobby: string;

  @ApiProperty({
    type: String,
    default: 'developer',
    description: 'user view on love',
  })
  @IsString()
  @Length(1, 400)
  viewOnLove: string;
}

export class ModifyAddressAndCoordinateArgs {
  @ApiProperty({
    type: Coordinate,
    nullable: true,
    required: false,
    default: { longitude: 126.7232206, latitude: 37.6069862 },
    description: 'coordinate',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => Coordinate)
  coordinate: Coordinate | null;

  @ApiProperty({
    type: Address,
    nullable: true,
    required: false,
    default: { country: 'japan', areaLevel1: '서울', locality: '강남' },
    description: 'address',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => Address)
  address: Address | null;
}

export class UpdateDeviceArgs {
  @ApiProperty({
    type: String,
    default: 'device-id',
    description: 'device id',
  })
  @IsString()
  @Length(1, 100)
  deviceId: string;

  @ApiProperty({
    type: String,
    default: 'en',
    description: 'language',
  })
  @IsString()
  @Length(1, 10)
  language: string;

  @ApiProperty({
    type: String,
    default: 'fcm-token',
    description: 'fcm token',
  })
  @IsString()
  @Length(1, 200)
  fcmToken: string;

  @ApiProperty({
    enum: Device,
    default: Device.ios,
    description: 'device type (ios | android)',
  })
  @IsEnum(Device)
  @IsNumber()
  platform: Device;

  @ApiProperty({
    type: String,
    default: 'os-version',
    description: 'os version',
  })
  @IsString()
  @Length(1, 100)
  osVersion: string;

  @ApiProperty({
    type: String,
    default: 'app-version',
    description: 'app version',
  })
  @IsString()
  @Length(1, 100)
  appVersion: string;

  @ApiProperty({
    type: String,
    default: 'device-model',
    description: 'device model',
  })
  @IsString()
  @Length(1, 100)
  deviceModel: string;

  @ApiProperty({
    type: String,
    default: '2000-01-01 00:00:00',
    description: 'first install time',
  })
  @IsDateString()
  firstInstallTime: string;

  @ApiProperty({
    type: String,
    default: 'install-referrer',
    description: 'install referrer',
  })
  @IsString()
  @Length(1, 100)
  installReferrer: string;

  @ApiProperty({
    type: String,
    default: 'carrier',
    description: 'carrier',
  })
  @IsString()
  @Length(1, 100)
  carrier: string;

  @ApiProperty({
    type: String,
    default: 'Asia/Seoul',
    description: 'user timezone',
  })
  @IsString()
  @IsTimeZone()
  @Length(1, 100)
  timezone: string;
}

export class SetContactBlockListArgs extends PhoneNumberArgs {
  @ApiProperty({
    type: String,
    required: false,
    nullable: true,
    default: 'contact-id',
    description: 'contact id',
  })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  contactId: string | null;

  @ApiProperty({
    type: String,
    default: 'name',
    description: 'acquaintance name',
  })
  @IsString()
  @Length(1, 100)
  name: string;
}

export class SetNotificationSettingArgs {
  @ApiProperty({
    type: Boolean,
    default: true,
    description: 'chatMessage',
  })
  @IsBoolean()
  chatMessage: boolean;

  @ApiProperty({
    type: Boolean,
    default: true,
    description: 'newChatRoom',
  })
  @IsBoolean()
  newChatRoom: boolean;

  @ApiProperty({
    type: Boolean,
    default: true,
    description: 'newLike',
  })
  @IsBoolean()
  newLike: boolean;

  @ApiProperty({
    type: Boolean,
    default: true,
    description: 'partnerVerification',
  })
  @IsBoolean()
  partnerVerification: boolean;

  @ApiProperty({
    type: Boolean,
    default: true,
    description: 'referralReward',
  })
  @IsBoolean()
  referralReward: boolean;
}

export class UrlArgs {
  @ApiProperty({
    type: String,
    default: 'url.jpg',
    description: 'url',
  })
  @IsString()
  @Length(1, 500)
  url: string;
}

export class VerifyCompanyAndUniversityArgs extends UrlArgs {
  @ApiProperty({
    type: Number,
    default: 2,
    description: 'type (2: university, 3: company)',
  })
  @IsInt()
  @IsIn([
    UserPhotoAndDocumentType.universityDocument,
    UserPhotoAndDocumentType.companyDocument,
  ])
  type: number;
}

export class VerificationIdArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'verification id',
  })
  @IsInt()
  verificationId: number;
}
