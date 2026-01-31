import { ApiProperty } from '@nestjs/swagger';

import { Coordinate } from './user.args';

export class GetPresignedUrlReply {
  @ApiProperty()
  url: string;

  @ApiProperty()
  expiredTime: number;
}

export class AddressComponent {
  @ApiProperty()
  country: string;

  @ApiProperty()
  areaLevel1: string;

  @ApiProperty()
  locality: string;
}

export class QuestionnaireAnswers {
  @ApiProperty()
  questionnaireId: number;

  @ApiProperty()
  optionId: number;

  @ApiProperty()
  isImportant: boolean;
}

export class GetUserProfileReply {
  @ApiProperty()
  cocoaPoint: number;

  @ApiProperty({ nullable: true, required: false, type: Number })
  mannerTemperature: number | null;

  @ApiProperty()
  userId: number;

  @ApiProperty()
  email: string;

  @ApiProperty({ nullable: true, required: false, type: String })
  nickname: string | null;

  @ApiProperty({ nullable: true, required: false, type: Number })
  gender: number | null;

  @ApiProperty({ nullable: true, required: false, type: String })
  birthDate: string | null;

  @ApiProperty({ nullable: true, required: false, type: Number })
  maritalStatus: number | null;

  @ApiProperty({ nullable: true, required: false, type: Number })
  height: number | null;

  @ApiProperty({ nullable: true, required: false, type: Number })
  job: number | null;

  @ApiProperty({ nullable: true, required: false, type: String })
  jobDuties: string | null;

  @ApiProperty({ nullable: true, required: false, type: String })
  profilePhoto: string | null;

  @ApiProperty()
  subPhotos: string[];

  @ApiProperty()
  keywords: string[];

  @ApiProperty({ nullable: true, required: false, type: String })
  introduction: string | null;

  @ApiProperty({ nullable: true, required: false, type: String })
  myHobby: string | null;

  @ApiProperty({ nullable: true, required: false, type: String })
  viewOnLove: string | null;

  @ApiProperty({ nullable: true, required: false, type: Coordinate })
  coordinate: Coordinate | null;

  @ApiProperty({ nullable: true, required: false, type: Boolean })
  smoke: boolean | null;

  @ApiProperty({ nullable: true, required: false, type: Number })
  religion: number | null;

  @ApiProperty({ nullable: true, required: false, type: AddressComponent })
  addressComponent: AddressComponent | null;

  @ApiProperty({ type: QuestionnaireAnswers, isArray: true })
  questionnaireAnswers: QuestionnaireAnswers[];
}

export class GetContactBlockListReply {
  @ApiProperty({ nullable: true, required: false, type: String })
  contactId: string | null;

  @ApiProperty()
  name: string;

  @ApiProperty()
  phoneNumber: string;
}

export class GetNotificationSettingReply {
  @ApiProperty()
  chatMessage: boolean;

  @ApiProperty()
  newChatRoom: boolean;

  @ApiProperty()
  newLike: boolean;

  @ApiProperty()
  partnerVerification: boolean;

  @ApiProperty()
  referralReward: boolean;
}

export class GetCompanyAndUniversityDocumentReply {
  @ApiProperty()
  verificationId: number;

  @ApiProperty()
  type: number;

  @ApiProperty()
  status: number;

  @ApiProperty()
  url: string;

  @ApiProperty()
  fileName: string;

  @ApiProperty()
  format: string;
}
