import { ApiProperty, getSchemaPath } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';

import {
  ChatEvent,
  ChatMessageType,
} from '../../../common/constants/chatLabel';

export class CreateChatRoomArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'partner userId',
  })
  @IsInt()
  partnerId: number;
}

export class RoomIdArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'roomId',
  })
  @IsInt()
  roomId: number;
}

export class GetChatRoomMessagesArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'roomId',
  })
  @IsInt()
  @Transform(({ value }: { value: string }) => Number(value))
  roomId: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    required: false,
    default: null,
    description: 'message cursor',
  })
  @IsOptional()
  @IsInt()
  @Transform(({ value }: { value: string }) => Number(value))
  cursor: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    required: false,
    default: null,
    description: 'message size',
  })
  @IsOptional()
  @IsInt()
  @Transform(({ value }: { value: string }) => Number(value))
  size: number | null;
}

export class ChatMessageData {
  @ApiProperty({
    enum: ChatMessageType,
    default: ChatMessageType.text,
    description: 'chat message type',
  })
  @IsInt()
  @IsEnum(ChatMessageType)
  messageType: ChatMessageType;

  @ApiProperty({
    type: String,
    default: 'Hello',
    description: 'chat content',
  })
  @IsString()
  content: string;
}

export class ChatMessageIdData {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'read chat message id',
  })
  @IsInt()
  readChatMessageId: number;
}

export class ChatArgs {
  @ApiProperty({
    enum: ChatEvent,
    default: ChatEvent.SEND_MESSAGE,
    description: 'chat event type',
  })
  @IsEnum(ChatEvent)
  @IsInt()
  type: ChatEvent;

  @ApiProperty({
    type: Number,
    default: 1,
    description: 'roomId',
  })
  @IsInt()
  roomId: number;

  @ApiProperty({
    oneOf: [
      { $ref: getSchemaPath(ChatMessageData) },
      { $ref: getSchemaPath(ChatMessageIdData) },
    ],
    description: 'chat data',
  })
  @ValidateNested()
  @Type((type) => {
    if (type?.object?.type === ChatEvent.SEND_MESSAGE) {
      return ChatMessageData;
    } else {
      return ChatMessageIdData;
    }
  })
  @IsOptional()
  data: ChatMessageData | ChatMessageIdData | null;
}

export class ReportUserArgs extends RoomIdArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'partner userId',
  })
  @IsInt()
  partnerId: number;

  @ApiProperty({
    type: String,
    default: 'Inappropriate behavior',
    description: 'reason for reporting the user',
  })
  @IsString()
  @Length(1, 500)
  reason: string;
}

class EvaluationKeyword {
  @ApiProperty()
  id: number;

  @ApiProperty()
  label: string;

  @ApiProperty()
  isPositive: boolean;
}

export class EvaluateUserArgs extends RoomIdArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'partner userId',
  })
  @IsInt()
  partnerId: number;

  @ApiProperty({
    type: EvaluationKeyword,
    isArray: true,
    description: 'evaluation keywords',
  })
  @ValidateNested({ each: true })
  @Type(() => EvaluationKeyword)
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(5)
  evaluationKeywords: EvaluationKeyword[];
}
