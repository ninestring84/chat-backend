import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { User } from '../../common/decorators/user.decorator';
import { SearchingIdArgs, SearchingIdsArgs } from './dtos/searching.args';
import {
  CheckSearchingReply,
  ExecuteSearchingReply,
  GetSearchingCriteriaReply,
  GetSearchingProfileReply,
  SearchingResult,
} from './dtos/searching.reply';
import { SearchingService } from './searching.service';

@ApiBearerAuth('token')
@ApiTags('searching API')
@UseGuards(ThrottlerGuard)
@Throttle({})
@Controller('searching')
export class SearchingController {
  constructor(private readonly searchingService: SearchingService) {}

  @ApiResponse({
    type: GetSearchingCriteriaReply,
  })
  @Get('status')
  async getSearchingStatus(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetSearchingCriteriaReply> {
    return this.searchingService.getSearchingStatus(user);
  }

  @ApiResponse({
    type: ExecuteSearchingReply,
  })
  @Post()
  async executeSearching(
    @User() user: Fastify.CurrentUser,
  ): Promise<ExecuteSearchingReply> {
    return this.searchingService.executeSearching(user);
  }

  @ApiResponse({
    type: SearchingResult,
    isArray: true,
  })
  @Get()
  async getSearchingResults(
    @User() user: Fastify.CurrentUser,
    @Query() data: SearchingIdsArgs,
  ): Promise<SearchingResult[]> {
    return this.searchingService.getSearchingResults(user, data);
  }

  @ApiResponse({
    type: CheckSearchingReply,
  })
  @Post('profile')
  async checkSearchingProfile(
    @User() user: Fastify.CurrentUser,
    @Body() data: SearchingIdArgs,
  ): Promise<CheckSearchingReply> {
    return this.searchingService.checkSearchingProfile(user, data);
  }

  @ApiResponse({
    type: GetSearchingProfileReply,
  })
  @Get('profile')
  async getSearchingProfile(
    @User() user: Fastify.CurrentUser,
    @Query() data: SearchingIdArgs,
  ): Promise<GetSearchingProfileReply> {
    return this.searchingService.getSearchingProfile(user, data);
  }
}
