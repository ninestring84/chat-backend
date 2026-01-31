import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { User } from '../../common/decorators/user.decorator';
import { CoupleService } from './couple.service';
import {
  ChangeCoupleStatusArgs,
  RoomIdQueryArgs,
  SendCoupleRequestArgs,
} from './dtos/couple.args';
import { CoupleIdReply, GetCoupleStatusReply } from './dtos/couple.reply';

@ApiBearerAuth('token')
@ApiTags('couple API')
@UseGuards(ThrottlerGuard)
@Throttle({})
@Controller('couple')
export class CoupleController {
  constructor(private readonly coupleService: CoupleService) {}

  @ApiResponse({
    schema: {
      nullable: true,
      properties: {
        coupleId: { type: 'number', nullable: false },
        senderId: { type: 'number', nullable: false },
        status: { type: 'number', nullable: false },
        createTime: {
          type: 'string',
          format: 'date-time',
          nullable: false,
        },
      },
      required: ['coupleId', 'senderId', 'status', 'createTime'],
    },
    description: 'get couple status (nullable: 반환값이 null일 수 있음)',
  })
  @Get('status')
  async getCoupleStatus(
    @User() user: Fastify.CurrentUser,
    @Query() data: RoomIdQueryArgs,
  ): Promise<GetCoupleStatusReply | null> {
    return this.coupleService.getCoupleStatus(user, data);
  }

  @ApiResponse({
    type: CoupleIdReply,
    description: 'send couple request',
  })
  @Post()
  async sendCoupleRequest(
    @User() user: Fastify.CurrentUser,
    @Body() data: SendCoupleRequestArgs,
  ): Promise<CoupleIdReply> {
    return this.coupleService.sendCoupleRequest(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'change couple status',
  })
  @Patch('status')
  async changeCoupleStatus(
    @User() user: Fastify.CurrentUser,
    @Body() data: ChangeCoupleStatusArgs,
  ): Promise<boolean> {
    return this.coupleService.changeCoupleStatus(user, data);
  }
}
