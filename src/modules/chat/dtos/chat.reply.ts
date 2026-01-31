import { ApiProperty } from '@nestjs/swagger';

class Partner {
  @ApiProperty()
  id: number;

  @ApiProperty()
  nickname: string;

  @ApiProperty()
  profilePhoto: string;

  @ApiProperty()
  isOnline: boolean;

  @ApiProperty()
  lastActivateTime: Date;
}

export class CreateChatRoomReply {
  @ApiProperty()
  id: number;

  @ApiProperty()
  createTime: Date;

  @ApiProperty({ type: Partner })
  partner: Partner;
}

class LastMessageInfo {
  @ApiProperty()
  id: number;

  @ApiProperty()
  content: string;

  @ApiProperty()
  timestamp: Date;

  @ApiProperty()
  isRead: boolean;
}

export class GetChatRoomListReply {
  @ApiProperty()
  id: number;

  @ApiProperty()
  createTime: Date;

  @ApiProperty()
  status: number;

  @ApiProperty()
  unreadCount: number;

  @ApiProperty({ type: Partner })
  partner: Partner;

  @ApiProperty({ type: LastMessageInfo, nullable: true, required: false })
  lastMessage: LastMessageInfo | null;
}

class MessageSender {
  @ApiProperty()
  userId: number;

  @ApiProperty()
  nickname: string;

  @ApiProperty()
  profilePhoto: string;

  @ApiProperty({ type: Number, nullable: true, required: false })
  readCursor: number | null;
}

class ChatMessage {
  @ApiProperty()
  id: number;

  @ApiProperty()
  senderId: number;

  @ApiProperty()
  type: number;

  @ApiProperty()
  content: string;

  @ApiProperty()
  createTime: Date;
}

export class GetChatRoomMessageReply {
  @ApiProperty({ type: Number, nullable: true, required: false })
  cursor: number | null;

  @ApiProperty()
  size: number;

  @ApiProperty()
  roomId: number;

  @ApiProperty()
  status: number;

  @ApiProperty({ type: MessageSender })
  me: MessageSender;

  @ApiProperty({ type: MessageSender })
  partner: MessageSender;

  @ApiProperty({ type: ChatMessage, isArray: true })
  messages: ChatMessage[];

  @ApiProperty()
  hasMore: boolean;
}

export class GetChatEvaluationKeywordsReply {
  @ApiProperty()
  id: number;

  @ApiProperty()
  label: string;

  @ApiProperty()
  isPositive: boolean;
}

export class GetRecentEvaluationReply {
  @ApiProperty({ nullable: true, required: false, type: Number })
  mannerTemperature: number | null;

  @ApiProperty({
    type: 'array',
    items: {
      type: 'array',
      items: { $ref: '#/components/schemas/GetChatEvaluationKeywordsReply' },
    },
  })
  evaluationKeywords: GetChatEvaluationKeywordsReply[][];
}
