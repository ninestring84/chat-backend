import { ApiProperty } from '@nestjs/swagger';

export class CoupleIdReply {
  @ApiProperty()
  coupleId: number;
}

export class GetCoupleStatusReply extends CoupleIdReply {
  @ApiProperty()
  senderId: number;

  @ApiProperty()
  status: number;

  @ApiProperty()
  createTime: Date;
}
