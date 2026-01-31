import { MailerService } from '@nestjs-modules/mailer';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config/dist/config.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import {
  AuthProvider,
  SignUpStage,
  VerificationKey,
} from '../../common/constants/authLabel';
import { AuthCacheKey } from '../../common/constants/cacheLabel';
import { verificationEmail } from '../../common/email/verification';
import { CustomError, CustomErrorCode } from '../../common/error/custom.error';
import { Environment } from '../../common/validators/env.validator';
import { CacheService } from '../cache/cache.service';
import { DatabaseService } from '../database/database.service';
import {
  EmailArgs,
  LoginWithEmailArgs,
  ModifyPasswordArgs,
  PhoneNumberArgs,
  SignUpWithEmailArgs,
  VerifyAndUpdatePhoneNumberArgs,
  VerifyEmailArgs,
} from './dtos/auth.args';
import {
  AuthTokenReply,
  EmailVerificationTokenReply,
  GetCurrentRegisterStageReply,
  LoginReply,
  SendVerificationSmsReply,
  SignUpWithEmailReply,
  VerifyPhoneNumberReply,
} from './dtos/auth.reply';

@Injectable()
export class AuthService {
  constructor(
    // private readonly i18n: I18nService<I18nTranslations>,
    private readonly mailerService: MailerService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly database: DatabaseService,
    private readonly cacheService: CacheService,
  ) {}

  async #checkVerificationToken({
    verificationToken,
  }: {
    verificationToken: string;
  }): Promise<{
    email?: string;
    now: number;
    key: VerificationKey;
  }> {
    try {
      const tokenDecode = await this.jwtService.verifyAsync<{
        email?: string;
        now: number;
        key: VerificationKey;
      }>(verificationToken, {
        secret: this.configService.get(Environment.JWT_TOKEN),
      });

      const cacheNow =
        tokenDecode?.key === VerificationKey.SIGN_UP_EMAIL_VERIFICATION
          ? await this.cacheService.get({
              key: `${AuthCacheKey.SIGN_UP_EMAIL_VERIFICATION_TOKEN}${tokenDecode?.email}`,
            })
          : tokenDecode?.key === VerificationKey.PASSWORD_EMAIL_VERIFICATION
            ? await this.cacheService.get({
                key: `${AuthCacheKey.PASSWORD_EMAIL_VERIFICATION_TOKEN}${tokenDecode?.email}`,
              })
            : null;

      if (Number(cacheNow) !== tokenDecode?.now) {
        throw new CustomError(CustomErrorCode.INVALID_TOKEN, {
          cacheNow,
          tokenDecode,
        });
      }

      return tokenDecode;
    } catch (error) {
      throw new CustomError(CustomErrorCode.INVALID_TOKEN, { error });
    }
  }

  async getUserToken({
    userId,
    gender,
  }: {
    userId: number;
    gender?: number | null;
  }): Promise<{ userToken: string; refreshToken: string }> {
    const now = new Date().getTime();

    const [userToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        {
          id: userId,
          now,
          gender,
        },
        {
          secret: this.configService.get(Environment.JWT_TOKEN),
          expiresIn: this.configService.get(Environment.JWT_TOKEN_EXPIRATION),
        },
      ),
      this.jwtService.signAsync(
        {
          id: userId,
          now,
        },
        {
          secret: this.configService.get(Environment.JWT_REFRESH_TOKEN),
          expiresIn: this.configService.get(
            Environment.JWT_REFRESH_TOKEN_EXPIRATION,
          ),
        },
      ),
    ]);

    await Promise.all([
      this.cacheService.set({
        key: `${AuthCacheKey.USER_TOKEN}${userId}`,
        value: now,
        seconds: 1000 * 60 * 60 * 12, // 12h
      }),
      this.cacheService.set({
        key: `${AuthCacheKey.USER_REFRESH_TOKEN}${userId}`,
        value: now,
        seconds: 1000 * 60 * 60 * 24 * 30, // 30d
      }),
    ]);

    return { userToken, refreshToken };
  }

  async sendVerificationEmail({
    email,
  }: EmailArgs): Promise<EmailVerificationTokenReply> {
    const existUser = await this.database.user.findFirst({
      where: {
        email,
        deleteTime: null,
      },
      select: {
        id: true,
        authProvider: true,
      },
    });

    if (existUser) {
      return {
        emailVerificationToken: null,
        isEmailAvailable: false,
        authProvider:
          (existUser.authProvider as AuthProvider) === AuthProvider.local
            ? null
            : existUser.authProvider,
      };
    }

    const now = new Date().getTime();
    const verificationCode = Math.floor(Math.random() * 100000)
      .toString()
      .padStart(5, '0');
    const emailVerificationToken = await this.jwtService.signAsync(
      {
        email,
        now,
        key: VerificationKey.SIGN_UP_EMAIL_VERIFICATION,
      },
      {
        secret: this.configService.get(Environment.JWT_TOKEN),
        expiresIn: '24h',
      },
    );

    await this.cacheService.set({
      key: `${AuthCacheKey.SIGN_UP_EMAIL_VERIFICATION_TOKEN}${email}`,
      value: now,
      seconds: 60 * 60 * 24,
    });
    await this.cacheService.set({
      key: `${AuthCacheKey.SIGN_UP_EMAIL_VERIFICATION_CODE}${email}`,
      value: verificationCode,
      seconds: 60 * 60 * 24,
    });

    await this.mailerService
      .sendMail(
        verificationEmail({
          email,
          verificationCode,
        }),
      )
      .catch((error) => {
        console.log('email error: ', error);
        this.database.errorLog
          .create({
            data: {
              status: 0,
              method: 'mail send',
              controller: 'auth',
              handler: 'sendVerificationEmail',
              reason: JSON.stringify(error),
            },
            select: {
              id: true,
            },
          })
          .catch((error) => {
            console.error('Error logging email error:', error);
          });
      });

    return {
      emailVerificationToken,
      isEmailAvailable: true,
      authProvider: null,
    };
  }

  async verifyEmail({
    emailVerificationCode,
    emailVerificationToken,
  }: VerifyEmailArgs): Promise<boolean> {
    const tokenDecode = await this.#checkVerificationToken({
      verificationToken: emailVerificationToken,
    });

    const verificationCode = await this.cacheService.get({
      key: `${AuthCacheKey.SIGN_UP_EMAIL_VERIFICATION_CODE}${tokenDecode?.email}`,
    });

    if (emailVerificationCode !== verificationCode || !tokenDecode?.email) {
      throw new CustomError(CustomErrorCode.INVALID_USER_INPUT, {
        emailVerificationCode,
        verificationCode,
      });
    }

    await this.cacheService.set({
      key: `${AuthCacheKey.SIGN_UP_EMAIL_VERIFICATION_RESULT}${tokenDecode?.email}`,
      value: 1,
      seconds: 60 * 60 * 24,
    });

    return true;
  }

  async signUpWithEmail({
    email,
    emailVerificationToken,
    password,
  }: SignUpWithEmailArgs): Promise<SignUpWithEmailReply> {
    const tokenDecode = await this.#checkVerificationToken({
      verificationToken: emailVerificationToken,
    });

    if (email !== tokenDecode?.email) {
      throw new CustomError(CustomErrorCode.INVALID_USER_INPUT, {
        tokenDecode,
        email,
      });
    }

    const verificationResult = await this.cacheService.get({
      key: `${AuthCacheKey.SIGN_UP_EMAIL_VERIFICATION_RESULT}${email}`,
    });

    if (!verificationResult) {
      throw new CustomError(CustomErrorCode.INVALID_TOKEN, {
        verificationResult,
        tokenDecode,
      });
    }

    const existsUser = await this.database.user.findFirst({
      where: {
        email: tokenDecode.email,
        deleteTime: null,
      },
      select: {
        id: true,
        email: true,
        nickname: true,
        phoneNumber: true,
      },
    });

    if (existsUser) {
      throw new CustomError(CustomErrorCode.DUPLICATE_EMAIL, {
        tokenDecode,
        existsUser,
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashPassword = await bcrypt.hash(password, salt);

    const user = await this.database.user.create({
      data: {
        authProvider: AuthProvider.local,
        email: tokenDecode.email,
        password: hashPassword,
      },
      select: {
        id: true,
        email: true,
        gender: true,
      },
    });

    const { userToken, refreshToken } = await this.getUserToken({
      userId: user.id,
      gender: user.gender,
    });

    return {
      id: user.id,
      userToken,
      refreshToken,
    };
  }

  async sendVerificationSms(
    { id }: Fastify.CurrentUser,
    { phoneNumber }: PhoneNumberArgs,
  ): Promise<SendVerificationSmsReply> {
    const isPhoneAvailable = !(await this.database.user.findFirst({
      where: {
        phoneNumber,
        deleteTime: null,
      },
      select: {
        id: true,
      },
    }));

    if (!isPhoneAvailable) {
      return {
        isPhoneAvailable,
      };
    }

    const verificationCode = Math.floor(Math.random() * 100000)
      .toString()
      .padStart(5, '0');

    await this.cacheService.set({
      key: `${AuthCacheKey.SIGN_UP_PHONE_NUMBER_VERIFICATION_NUMBER}${id}`,
      value: phoneNumber,
      seconds: 60 * 60 * 24,
    });

    await this.cacheService.set({
      key: `${AuthCacheKey.SIGN_UP_PHONE_NUMBER_VERIFICATION_CODE}${id}`,
      value: verificationCode,
      seconds: 60 * 60 * 24,
    });

    // TODO:: send text message
    // Your verification code is 00000
    console.log(`Your verification code is ${verificationCode}`);

    return {
      isPhoneAvailable,
    };
  }

  async verifyAndUpdatePhoneNumber(
    { id }: Fastify.CurrentUser,
    { phoneVerificationCode }: VerifyAndUpdatePhoneNumberArgs,
  ): Promise<VerifyPhoneNumberReply> {
    const phoneNumber = await this.cacheService.get({
      key: `${AuthCacheKey.SIGN_UP_PHONE_NUMBER_VERIFICATION_NUMBER}${id}`,
    });
    const verificationCode = await this.cacheService.get({
      key: `${AuthCacheKey.SIGN_UP_PHONE_NUMBER_VERIFICATION_CODE}${id}`,
    });

    if (phoneVerificationCode !== verificationCode || !phoneNumber) {
      throw new CustomError(CustomErrorCode.INVALID_USER_INPUT, {
        phoneVerificationCode,
        verificationCode,
      });
    }

    const user = await this.database.user.findFirst({
      where: {
        id,
        deleteTime: null,
      },
      select: {
        signUpStage: true,
      },
    });

    await this.database.user.update({
      where: {
        id,
      },
      data: {
        phoneNumber,
        updateTime: new Date(),
        signUpStage: Math.max(user?.signUpStage ?? 0, SignUpStage.phoneNumber),
      },
    });

    await this.database.contactBlockList.updateMany({
      where: {
        phoneNumber,
      },
      data: {
        blockUserId: id,
      },
    });

    return {
      isVerified: true,
    };
  }

  async loginWithEmail({
    email,
    password,
  }: LoginWithEmailArgs): Promise<LoginReply> {
    const user = await this.database.user.findFirst({
      where: {
        email,
        deleteTime: null,
      },
      select: {
        id: true,
        idCard: true,
        password: true,
        email: true,
        nickname: true,
        authProvider: true,
        gender: true,
        signUpStage: true,
      },
    });

    if (!user?.password || !(await bcrypt.compare(password, user.password))) {
      throw new CustomError(CustomErrorCode.LOGIN_FAIL, {
        email,
        wrongPassword: true,
      });
    }

    const { userToken, refreshToken } = await this.getUserToken({
      userId: user.id,
      gender: user.gender,
    });

    return {
      userToken,
      refreshToken,
      id: user.id,
      email: user.email,
      nickname: user.nickname,
      authProvider: user.authProvider,
      stage: user.signUpStage,
    };
  }

  async refreshToken({
    refreshToken: oldRefreshToken,
  }: {
    refreshToken: string;
  }): Promise<AuthTokenReply> {
    try {
      const tokenDecode = await this.jwtService.verifyAsync<{
        id: number;
        now: number;
      }>(oldRefreshToken, {
        secret: this.configService.get(Environment.JWT_REFRESH_TOKEN),
      });

      const redisData = await this.cacheService.get({
        key: `${AuthCacheKey.USER_REFRESH_TOKEN}${tokenDecode?.id}`,
      });

      if (Number(redisData) !== tokenDecode?.now) {
        throw new CustomError(CustomErrorCode.AUTO_LOGIN_FAIL, {
          redisData,
          tokenDecode,
        });
      }

      const user = await this.database.user.findFirst({
        where: {
          id: tokenDecode.id,
          deleteTime: null,
        },
        select: {
          id: true,
          gender: true,
        },
      });

      if (!user) {
        throw new CustomError(CustomErrorCode.AUTO_LOGIN_FAIL, {
          id: tokenDecode.id,
        });
      }

      const { userToken, refreshToken } = await this.getUserToken({
        userId: tokenDecode.id,
        gender: user.gender,
      });

      return {
        userToken,
        refreshToken,
      };
    } catch (error) {
      throw new CustomError(CustomErrorCode.AUTO_LOGIN_FAIL, {
        error,
      });
    }
  }

  async logout({ id }: Fastify.CurrentUser): Promise<boolean> {
    await Promise.all([
      this.cacheService.del({
        key: `${AuthCacheKey.USER_TOKEN}${id}`,
      }),
      this.cacheService.del({
        key: `${AuthCacheKey.USER_REFRESH_TOKEN}${id}`,
      }),
    ]);

    return true;
  }

  async getCurrentRegisterStage({
    id,
  }: Fastify.CurrentUser): Promise<GetCurrentRegisterStageReply> {
    const user = await this.database.user.findFirst({
      where: {
        id,
        deleteTime: null,
      },
      select: {
        signUpStage: true,
      },
    });

    if (!user) {
      throw new CustomError(CustomErrorCode.INTERNAL_SERVER_ERROR, { id });
    }

    return { stage: user.signUpStage };
  }

  async modifyPassword(
    { id }: Fastify.CurrentUser,
    { currentPassword, newPassword }: ModifyPasswordArgs,
  ): Promise<boolean> {
    const user = await this.database.user.findFirst({
      where: {
        id,
        deleteTime: null,
      },
      select: {
        password: true,
      },
    });

    if (!user) {
      throw new CustomError(CustomErrorCode.INTERNAL_SERVER_ERROR, { id });
    }

    if (
      !user?.password ||
      !(await bcrypt.compare(currentPassword, user.password))
    ) {
      throw new CustomError(CustomErrorCode.INVALID_USER_INPUT, {
        userId: id,
        wrongPassword: true,
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashPassword = await bcrypt.hash(newPassword, salt);

    await this.database.user.update({
      where: {
        id,
      },
      data: {
        password: hashPassword,
        updateTime: new Date(),
      },
    });

    return true;
  }

  async deleteUser({ id }: Fastify.CurrentUser): Promise<boolean> {
    const [user, maleUserSearching, femaleUserSearching] = await Promise.all([
      this.database.user.findUnique({
        where: {
          id,
          deleteTime: null,
        },
        select: {
          id: true,
        },
      }),

      this.database.maleUserSearching.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
        },
      }),

      this.database.femaleUserSearching.findFirst({
        where: {
          id,
        },
        select: {
          id: true,
        },
      }),
    ]);

    if (!user) {
      throw new CustomError(CustomErrorCode.INTERNAL_SERVER_ERROR, { id });
    }

    // TODO:: delete 다른 로직 처리...
    await this.database.$transaction(async (tx) => {
      await tx.user.update({
        where: {
          id,
        },
        data: {
          deleteTime: new Date(),
        },
      });

      if (maleUserSearching) {
        await tx.maleUserSearching.delete({
          where: {
            id,
          },
        });
      }

      if (femaleUserSearching) {
        await tx.femaleUserSearching.delete({
          where: {
            id,
          },
        });
      }
    });

    await Promise.all([
      this.cacheService.del({
        key: `${AuthCacheKey.USER_TOKEN}${id}`,
      }),
      this.cacheService.del({
        key: `${AuthCacheKey.USER_REFRESH_TOKEN}${id}`,
      }),
    ]);

    return true;
  }
}
