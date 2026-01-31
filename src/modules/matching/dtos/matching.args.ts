import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  MatchingType,
  smokingPreference,
} from '../../../common/constants/searchingMatchingLabel';
import { MaritalStatus, Religion } from '../../../common/constants/userLabel';

export class SendHeartArgs {
  @ApiProperty({
    enum: MatchingType,
    default: MatchingType.SEND_HEART,
    description: 'matching type (1: send, 2: reply)',
  })
  @IsEnum(MatchingType)
  @IsInt()
  type: MatchingType;

  @ApiProperty({
    type: Number,
    default: 1,
    description: 'partner userId',
  })
  @IsInt()
  partnerId: number;
}

class AgeRangeArgs {
  @ApiProperty({
    type: Number,
    default: 18,
    description: 'minimum age',
  })
  @Min(18)
  @IsInt()
  min: number;

  @ApiProperty({
    type: Number,
    default: 45,
    description: 'maximum age',
  })
  @IsInt()
  @Max(45)
  max: number;
}

export class SetMatchingCriteriaArgs {
  @ApiProperty({
    type: AgeRangeArgs,
    default: { min: 18, max: 45 },
    description: 'age range',
  })
  @ValidateNested()
  @Type(() => AgeRangeArgs)
  ageRange: AgeRangeArgs;

  @ApiProperty({
    type: Number,
    default: 100000,
    description: 'distance in meters',
  })
  @IsInt()
  distance: number;

  @ApiProperty({
    enum: smokingPreference,
    default: smokingPreference.nonSmoker,
    nullable: true,
    required: false,
    description:
      'smoking preference (1: non-smoker, 2: smoker, 3: no preference)',
  })
  @IsOptional()
  @IsEnum(smokingPreference)
  @IsInt()
  smokingPreference: smokingPreference | null;

  @ApiProperty({
    enum: Religion,
    isArray: true,
    default: [Religion.noReligion, Religion.shinto, Religion.buddhism],
    nullable: true,
    required: false,
    description: 'religion preference (0: no religion, 1: shinto, 2: buddhism)',
  })
  @IsOptional()
  @IsInt({ each: true })
  @IsEnum(Religion, { each: true })
  @IsArray()
  @ArrayMaxSize(10)
  religionPreference: Religion[] | null;

  @ApiProperty({
    enum: MaritalStatus,
    isArray: true,
    default: [MaritalStatus.single, MaritalStatus.divorced],
    nullable: true,
    required: false,
    description: 'marital status preference (1: single, 2: divorced)',
  })
  @IsOptional()
  @IsInt({ each: true })
  @IsEnum(MaritalStatus, { each: true })
  @IsArray()
  @ArrayMaxSize(10)
  maritalStatusPreference: MaritalStatus[] | null;
}
