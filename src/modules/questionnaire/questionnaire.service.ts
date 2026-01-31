import { Injectable } from '@nestjs/common';
import { I18nContext } from 'nestjs-i18n';

import { Language } from '../../common/constants/appLabel';
import { SignUpStage } from '../../common/constants/authLabel';
import { CustomError, CustomErrorCode } from '../../common/error/custom.error';
import { DatabaseService } from '../database/database.service';
import {
  CheckImportantQuestionnaireArgs,
  UpdateQuestionnaireArgs,
} from './dtos/questionnaire.args';
import {
  GetQuestionnaireAnswersReply,
  GetQuestionnaireReply,
} from './dtos/questionnaire.reply';

@Injectable()
export class QuestionnaireService {
  constructor(private readonly database: DatabaseService) {}

  sendDdd(): boolean {
    // Create questionnaire first, then create options and content separately
    // const questionnaire = await this.database.questionnaire.create({
    //   data: {
    //     required: true,
    //     category: QuestionnaireCategory['Relationships'],
    //     content: {
    //       createMany: {
    //         data: [
    //           {
    //             language: Language.en,
    //             content:
    //               'Do you enjoy celebrating small anniversaries with your partner?',
    //           },
    //           {
    //             language: Language.ja,
    //             content: '恋愛における小さな記念日を祝うのは好きですか？',
    //           },
    //           {
    //             language: Language.ko,
    //             content: '연인과의 사소한 기념일을 챙기는 걸 좋아하시나요?',
    //           },
    //         ],
    //       },
    //     },
    //   },
    //   select: { id: true },
    // });
    // // Create options with their content
    // const optionsData = [
    //   [
    //     {
    //       language: Language.en,
    //       content: 'I enjoy celebrating small anniversaries with my partner.',
    //     },
    //     {
    //       language: Language.ja,
    //       content: '恋人と小さな記念日を祝うのが好きです。',
    //     },
    //     {
    //       language: Language.ko,
    //       content: '좋아해요, 소중한 날이에요',
    //     },
    //   ],
    //   [
    //     {
    //       language: Language.en,
    //       content: 'It depends on the situation.',
    //     },
    //     {
    //       language: Language.ja,
    //       content: '軽く祝えばいいんです。',
    //     },
    //     {
    //       language: Language.ko,
    //       content: '가볍게 챙기면 돼요',
    //     },
    //   ],
    //   [
    //     {
    //       language: Language.en,
    //       content: "I don't attach special meaning to it.",
    //     },
    //     {
    //       language: Language.ja,
    //       content: '特別な意味を持たせていません。',
    //     },
    //     {
    //       language: Language.ko,
    //       content: '특별한 의미를 두진 않아요',
    //     },
    //   ],
    //   //   [
    //   //     {
    //   //       language: 'en',
    //   //       content: 'Going on a solo trip',
    //   //     },
    //   //     {
    //   //       language: 'ja',
    //   //       content: '一人旅',
    //   //     },
    //   //     {
    //   //       language: 'ko',
    //   //       content: '혼자 여행',
    //   //     },
    //   //   ],
    // ];
    // // Create each option with its content
    // for (const contentData of optionsData) {
    //   await this.database.questionnaireOption.create({
    //     data: {
    //       questionnaireId: questionnaire.id,
    //       content: {
    //         createMany: {
    //           data: contentData.map((content) => ({
    //             ...content,
    //             questionnaireId: questionnaire.id,
    //           })),
    //         },
    //       },
    //     },
    //   });
    // }
    return true;
  }

  async updateQuestionnaire(
    { id }: Fastify.CurrentUser,
    data: UpdateQuestionnaireArgs[],
  ): Promise<boolean> {
    if (data?.length === 0) {
      throw new CustomError(CustomErrorCode.INVALID_USER_INPUT, {
        data,
      });
    }

    const questionnaireIds = data.map((d) => d.questionId);
    const questionnaire = await this.database.questionnaire.findMany({
      where: {
        id: { in: questionnaireIds },
        deleteTime: null,
      },
      select: {
        id: true,
        options: {
          where: { id: { in: data.map((d) => d.optionId) } },
          select: { id: true },
        },
      },
    });

    if (
      !questionnaire ||
      questionnaire.length !== questionnaireIds.length ||
      questionnaire.find((q) => q.options.length === 0)
    ) {
      throw new CustomError(CustomErrorCode.NOT_EXIST_QUESTIONNAIRE, {
        data,
      });
    }

    const user = await this.database.user.findUnique({
      where: {
        id,
        deleteTime: null,
      },
      select: {
        signUpStage: true,
      },
    });

    if (!user || user?.signUpStage < (SignUpStage.thirdProfile as number)) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        signUpStage: user?.signUpStage,
      });
    }

    if (user.signUpStage === (SignUpStage.thirdProfile as number)) {
      await this.database.user.update({
        where: {
          id,
        },
        data: {
          signUpStage: SignUpStage.question,
        },
      });
    }

    const myQuestionnaire = await this.database.userQuestionnaire.findMany({
      where: {
        userId: id,
        questionnaireId: { in: questionnaireIds },
      },
      select: { id: true, questionnaireId: true },
    });

    const myQuestionnaireIds = myQuestionnaire.map((q) => q.questionnaireId);
    const newQuestionnaires = data.filter(
      (d) => !myQuestionnaireIds.includes(d.questionId),
    );
    const updateQuestionnaires = data.filter((d) =>
      myQuestionnaireIds.includes(d.questionId),
    );

    await this.database.$transaction(async (tx) => {
      if (newQuestionnaires.length) {
        await tx.userQuestionnaire.createMany({
          data: newQuestionnaires.map((d) => ({
            userId: id,
            questionnaireId: d.questionId,
            optionId: d.optionId,
          })),
        });
      }

      if (updateQuestionnaires.length) {
        await Promise.all(
          updateQuestionnaires.map(async (d) => {
            const myQuestionnaireItem = myQuestionnaire.find(
              (q) => q.questionnaireId === d.questionId,
            );

            if (!myQuestionnaireItem) {
              throw new CustomError(
                CustomErrorCode.NOT_EXIST_MY_QUESTIONNAIRE,
                {
                  data: d,
                },
              );
            }

            return tx.userQuestionnaire.update({
              where: { id: myQuestionnaireItem.id },
              data: { optionId: d.optionId },
            });
          }),
        );
      }
    });

    return true;
  }

  async getQuestionnaire(): Promise<GetQuestionnaireReply[]> {
    const lang =
      Language[I18nContext.current()?.lang as keyof typeof Language] ??
      Language.en;

    const questionnaires = await this.database.questionnaire.findMany({
      where: {
        deleteTime: null,
      },
      orderBy: [{ required: 'desc' }, { category: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        category: true,
        required: true,
        content: {
          where: { language: lang, questionnaireOptionId: null },
          select: {
            content: true,
          },
        },
        options: {
          select: {
            id: true,
            content: {
              where: { language: lang },
              select: {
                content: true,
              },
            },
          },
        },
      },
    });

    return questionnaires.map((q) => ({
      questionId: q.id,
      category: q.category ? q.category : null,
      required: q.required,
      content: q.content.at(0)?.content ?? '',
      options: q.options.map((o) => ({
        optionId: o.id,
        content: o.content.at(0)?.content ?? '',
      })),
    }));
  }

  async getQuestionnaireAnswers({
    id,
  }: Fastify.CurrentUser): Promise<GetQuestionnaireAnswersReply[]> {
    const userQuestionnaires = await this.database.userQuestionnaire.findMany({
      where: {
        userId: id,
        deleteTime: null,
      },
      select: {
        id: true,
        questionnaireId: true,
        optionId: true,
        isImportant: true,
      },
    });

    return userQuestionnaires.map((q) => ({
      questionId: q.questionnaireId,
      optionId: q.optionId,
      isImportant: q.isImportant,
    }));
  }

  async checkImportantQuestionnaire(
    { id }: Fastify.CurrentUser,
    { questionIds }: CheckImportantQuestionnaireArgs,
  ): Promise<boolean> {
    const currentImportantQuestionnaire =
      await this.database.userQuestionnaire.findMany({
        where: {
          userId: id,
          isImportant: true,
          deleteTime: null,
        },
        select: { id: true, questionnaireId: true },
      });

    const needUncheck = currentImportantQuestionnaire
      .filter((q) => !questionIds.includes(q.questionnaireId))
      .map((q) => q.id);

    const user = await this.database.user.findUnique({
      where: {
        id,
        deleteTime: null,
      },
      select: {
        signUpStage: true,
      },
    });

    if (!user || user?.signUpStage < (SignUpStage.question as number)) {
      throw new CustomError(CustomErrorCode.BAD_REQUEST, {
        userId: id,
        signUpStage: user?.signUpStage,
      });
    }

    if (user.signUpStage === (SignUpStage.question as number)) {
      await this.database.user.update({
        where: {
          id,
        },
        data: {
          signUpStage: SignUpStage.importantQuestion,
        },
      });
    }

    await this.database.$transaction(async (tx) => {
      if (needUncheck.length) {
        await tx.userQuestionnaire.updateMany({
          where: {
            id: { in: needUncheck },
          },
          data: {
            isImportant: false,
          },
        });
      }

      if (questionIds.length) {
        await tx.userQuestionnaire.updateMany({
          where: {
            userId: id,
            questionnaireId: { in: questionIds },
          },
          data: {
            isImportant: true,
            updateTime: new Date(),
          },
        });
      }
    });

    return true;
  }
}
