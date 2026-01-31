import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt } from 'class-validator';

export class UpdateQuestionnaireArgs {
  @ApiProperty({
    type: Number,
    default: 1,
    description: 'question id',
  })
  @IsInt()
  questionId: number;

  @ApiProperty({
    type: Number,
    default: 1,
    description: 'option id',
  })
  @IsInt()
  optionId: number;
}

export class CheckImportantQuestionnaireArgs {
  @ApiProperty({
    type: Number,
    isArray: true,
    default: [1],
    description: 'question ids',
  })
  @IsInt({ each: true })
  @IsArray()
  questionIds: number[];
}
