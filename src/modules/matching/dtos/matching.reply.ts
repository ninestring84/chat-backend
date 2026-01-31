import { ApiProperty } from '@nestjs/swagger';

export class Matching {
  @ApiProperty()
  userId: number;

  @ApiProperty()
  nickname: string;

  @ApiProperty()
  profilePhoto: string;

  @ApiProperty()
  lastActivateTime: Date;

  @ApiProperty()
  waitingStartTime: Date;
}

export class GetWaitingListReply {
  @ApiProperty({ type: [Matching] })
  received: Matching[];

  @ApiProperty({ type: [Matching] })
  requested: Matching[];
}

class AgeRangeReply {
  @ApiProperty()
  min: number;

  @ApiProperty()
  max: number;
}

export class GetMatchingCriteriaReply {
  @ApiProperty({ type: AgeRangeReply })
  ageRange: AgeRangeReply;

  @ApiProperty()
  distance: number;

  @ApiProperty({ nullable: true, required: false, type: Number })
  smokingPreference: number | null;

  @ApiProperty({ nullable: true, required: false, type: Number, isArray: true })
  religionPreference: number[] | null;

  @ApiProperty({ nullable: true, required: false, type: Number, isArray: true })
  maritalStatusPreference: number[] | null;
}
