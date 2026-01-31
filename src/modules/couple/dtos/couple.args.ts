import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsInt } from 'class-validator';

import { CoupleStage } from '../../../common/constants/coupleLabel';

export class RoomIdQueryArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'roomId',
  })
  @IsInt()
  @Transform(({ value }: { value: string }) => Number(value))
  roomId: number;
}

export class SendCoupleRequestArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'roomId',
  })
  @IsInt()
  roomId: number;

  @ApiProperty({
    type: Number,
    default: 1,
    description: 'userId',
  })
  @IsInt()
  userId: number;
}

export class ChangeCoupleStatusArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'coupleId',
  })
  @IsInt()
  coupleId: number;

  @ApiProperty({
    enum: CoupleStage,
    default: CoupleStage.confirm,
    description: 'status',
  })
  @IsEnum(CoupleStage)
  @IsInt()
  @IsIn([CoupleStage.confirm, CoupleStage.hold, CoupleStage.dismiss])
  status: CoupleStage;
}
