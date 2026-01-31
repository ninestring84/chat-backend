import { ApiProperty } from '@nestjs/swagger';

import { GetChatEvaluationKeywordsReply } from '../../../modules/chat/dtos/chat.reply';
import {
  AddressComponent,
  QuestionnaireAnswers,
} from '../../../modules/user/dtos/user.reply';

export class GetSearchingCriteriaReply {
  @ApiProperty({ type: Boolean })
  canFreeSearch: boolean;

  @ApiProperty()
  nextFreeSearchTime: Date;

  @ApiProperty()
  remainingFreeSearches: number;

  @ApiProperty({ nullable: true, required: false, type: Date })
  lastFreeSearchTime: Date | null;

  @ApiProperty()
  remainingFreeHearts: number;
}

export class SearchingResult {
  @ApiProperty()
  userId: number;

  @ApiProperty()
  searchingId: number;

  @ApiProperty()
  profilePhoto: string;

  @ApiProperty()
  nickname: string;

  @ApiProperty()
  birthDate: Date;

  @ApiProperty({ type: AddressComponent })
  addressComponent: AddressComponent;

  @ApiProperty()
  keywords: string[];

  @ApiProperty({ nullable: true, required: false, type: Number })
  mannerTemperature: number | null;

  @ApiProperty()
  isVerified: boolean;

  @ApiProperty()
  job: number;

  @ApiProperty({ nullable: true, required: false, type: String })
  jobDuties: string | null;

  @ApiProperty()
  maritalStatus: number;

  @ApiProperty({ type: QuestionnaireAnswers, isArray: true })
  questionnaireAnswers: QuestionnaireAnswers[];

  @ApiProperty({
    type: 'array',
    items: {
      type: 'array',
      items: { $ref: '#/components/schemas/GetChatEvaluationKeywordsReply' },
    },
  })
  evaluationKeywords: GetChatEvaluationKeywordsReply[][];

  @ApiProperty()
  expiresTime: Date;

  @ApiProperty()
  lastActiveTime: Date;

  @ApiProperty()
  searchingStatus: number;
}

export class ExecuteSearchingReply {
  @ApiProperty()
  searchingGroupId: number;

  @ApiProperty()
  consumedPoints: number;

  @ApiProperty()
  remainingPoints: number;

  @ApiProperty()
  searchTime: Date;

  @ApiProperty({ type: SearchingResult, isArray: true })
  results: SearchingResult[];
}

export class CheckSearchingReply {
  @ApiProperty()
  consumedPoints: number;

  @ApiProperty()
  remainingPoints: number;
}

export class GetSearchingProfileReply extends SearchingResult {
  @ApiProperty()
  isSentHeart: boolean;

  @ApiProperty()
  introduction: string;

  @ApiProperty()
  viewOnLove: string;

  @ApiProperty()
  myHobby: string;

  @ApiProperty()
  subPhotos: string[];
}
