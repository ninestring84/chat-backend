import { ApiProperty } from '@nestjs/swagger';

class QuestionnaireOption {
  @ApiProperty()
  optionId: number;

  @ApiProperty()
  content: string;
}

export class GetQuestionnaireReply {
  @ApiProperty()
  questionId: number;

  @ApiProperty({ required: false, nullable: true, type: Number })
  category: number | null;

  @ApiProperty()
  required: boolean;

  @ApiProperty()
  content: string;

  @ApiProperty({ type: [QuestionnaireOption] })
  options: QuestionnaireOption[];
}

export class GetQuestionnaireAnswersReply {
  @ApiProperty()
  questionId: number;

  @ApiProperty()
  optionId: number;

  @ApiProperty()
  isImportant: boolean;
}
