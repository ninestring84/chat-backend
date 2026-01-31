import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { User } from '../../common/decorators/user.decorator';
import { SendHeartArgs, SetMatchingCriteriaArgs } from './dtos/matching.args';
import {
  GetMatchingCriteriaReply,
  GetWaitingListReply,
} from './dtos/matching.reply';
import { MatchingService } from './matching.service';

@ApiBearerAuth('token')
@ApiTags('matching API')
@UseGuards(ThrottlerGuard)
@Throttle({})
@Controller('matching')
export class MatchingController {
  constructor(private readonly matchingService: MatchingService) {}

  @ApiResponse({
    type: Boolean,
    description: 'send heart',
  })
  @Post('heart')
  async sendHeart(
    @User() user: Fastify.CurrentUser,
    @Body() data: SendHeartArgs,
  ): Promise<boolean> {
    return this.matchingService.sendHeart(user, data);
  }

  @ApiResponse({
    type: GetWaitingListReply,
    description: 'get waiting list',
  })
  @Get('waiting/list')
  async getWaitingList(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetWaitingListReply> {
    return this.matchingService.getWaitingList(user);
  }

  @ApiResponse({
    type: Boolean,
    description: 'set matching criteria',
  })
  @Post('matching/criteria')
  async setMatchingCriteria(
    @User() user: Fastify.CurrentUser,
    @Body() data: SetMatchingCriteriaArgs,
  ): Promise<boolean> {
    return this.matchingService.setMatchingCriteria(user, data);
  }

  @ApiResponse({
    type: GetMatchingCriteriaReply,
    description: 'get matching criteria',
  })
  @Get('matching/criteria')
  async getMatchingCriteria(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetMatchingCriteriaReply> {
    return this.matchingService.getMatchingCriteria(user);
  }
}
