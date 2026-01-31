import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { User } from '../../common/decorators/user.decorator';
import { ChatService } from './chat.service';
import {
  CreateChatRoomArgs,
  EvaluateUserArgs,
  GetChatRoomMessagesArgs,
  ReportUserArgs,
  RoomIdArgs,
} from './dtos/chat.args';
import {
  CreateChatRoomReply,
  GetChatEvaluationKeywordsReply,
  GetChatRoomListReply,
  GetChatRoomMessageReply,
  GetRecentEvaluationReply,
} from './dtos/chat.reply';

@ApiBearerAuth('token')
@ApiTags('chat API')
@UseGuards(ThrottlerGuard)
@Throttle({})
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @ApiResponse({
    type: CreateChatRoomReply,
    description: 'create chat room',
  })
  @Post('room')
  async createChatRoom(
    @User() user: Fastify.CurrentUser,
    @Body() data: CreateChatRoomArgs,
  ): Promise<CreateChatRoomReply> {
    return this.chatService.createChatRoom(user, data);
  }

  @ApiResponse({
    type: GetChatRoomListReply,
    isArray: true,
    description: 'get chat room list',
  })
  @Get('room/list')
  async getChatRoomList(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetChatRoomListReply[]> {
    return this.chatService.getChatRoomList(user);
  }

  @ApiResponse({
    type: GetChatRoomMessageReply,
    description: 'get chat room messages',
  })
  @Get('room/messages')
  async getChatRoomMessages(
    @User() user: Fastify.CurrentUser,
    @Query() data: GetChatRoomMessagesArgs,
  ): Promise<GetChatRoomMessageReply> {
    return this.chatService.getChatRoomMessages(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'delete chat room',
  })
  @Delete('room')
  async deleteChatRoom(
    @User() user: Fastify.CurrentUser,
    @Body() data: RoomIdArgs,
  ): Promise<boolean> {
    return this.chatService.deleteChatRoom(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'report user',
  })
  @Post('report/user')
  reportUser(
    @User() user: Fastify.CurrentUser,
    @Body() data: ReportUserArgs,
  ): Promise<boolean> {
    return this.chatService.reportUser(user, data);
  }

  @ApiResponse({
    type: GetChatEvaluationKeywordsReply,
    isArray: true,
    description: 'get chat evaluation keywords',
  })
  @Get('evaluation/keywords')
  getChatEvaluationKeywords(): GetChatEvaluationKeywordsReply[] {
    return this.chatService.getChatEvaluationKeywords();
  }

  @ApiResponse({
    type: GetRecentEvaluationReply,
    description: 'get recent evaluations',
  })
  @Get('recent/evaluation')
  async getRecentEvaluations(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetRecentEvaluationReply> {
    return this.chatService.getRecentEvaluations(user);
  }

  @ApiResponse({
    type: Boolean,
    description: 'evaluate user',
  })
  @Post('evaluate/user')
  async evaluateUser(
    @User() user: Fastify.CurrentUser,
    @Body() data: EvaluateUserArgs,
  ): Promise<boolean> {
    return this.chatService.evaluateUser(user, data);
  }
}
