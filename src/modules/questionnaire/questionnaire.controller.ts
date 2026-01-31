import {
  Body,
  Controller,
  Get,
  ParseArrayPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { User } from '../../common/decorators/user.decorator';
import {
  CheckImportantQuestionnaireArgs,
  UpdateQuestionnaireArgs,
} from './dtos/questionnaire.args';
import {
  GetQuestionnaireAnswersReply,
  GetQuestionnaireReply,
} from './dtos/questionnaire.reply';
import { QuestionnaireService } from './questionnaire.service';

@ApiBearerAuth('token')
// @ApiSecurity('X-Language')
@ApiTags('questionnaire API')
@UseGuards(ThrottlerGuard)
@Throttle({})
@Controller('questionnaire')
export class QuestionnaireController {
  constructor(private readonly questionnaireService: QuestionnaireService) {}

  @ApiResponse({
    type: GetQuestionnaireReply,
    isArray: true,
    description: 'get questionnaire',
  })
  @Get()
  async getQuestionnaire(): Promise<GetQuestionnaireReply[]> {
    return this.questionnaireService.getQuestionnaire();
  }

  @ApiResponse({
    type: GetQuestionnaireAnswersReply,
    isArray: true,
    description: 'get questionnaire answers',
  })
  @Get('answers')
  async getQuestionnaireAnswers(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetQuestionnaireAnswersReply[]> {
    return this.questionnaireService.getQuestionnaireAnswers(user);
  }

  @ApiResponse({
    type: Boolean,
    description: 'update questionnaire',
  })
  @Post()
  @ApiBody({ type: UpdateQuestionnaireArgs, isArray: true, required: true })
  async updateQuestionnaire(
    @User() user: Fastify.CurrentUser,
    @Body(
      new ParseArrayPipe({
        items: UpdateQuestionnaireArgs,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    data: UpdateQuestionnaireArgs[],
  ): Promise<boolean> {
    return this.questionnaireService.updateQuestionnaire(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'check important questionnaire',
  })
  @Post('important')
  async checkImportantQuestionnaire(
    @User() user: Fastify.CurrentUser,
    @Body() data: CheckImportantQuestionnaireArgs,
  ): Promise<boolean> {
    return this.questionnaireService.checkImportantQuestionnaire(user, data);
  }
}
