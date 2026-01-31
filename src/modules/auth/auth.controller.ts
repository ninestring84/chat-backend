import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { NoAuth } from '../../common/decorators/noAuth.decorator';
import { User } from '../../common/decorators/user.decorator';
import { AuthService } from './auth.service';
import {
  EmailArgs,
  LoginWithEmailArgs,
  LoginWithOAuthArgs,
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
import { OAuthService } from './oAuth.service';

@ApiBearerAuth('token')
@ApiTags('auth API')
@UseGuards(ThrottlerGuard)
@Throttle({})
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly oAuthService: OAuthService,
  ) {}

  @ApiResponse({
    type: EmailVerificationTokenReply,
    description: 'send verification email',
  })
  @NoAuth()
  @Post('send/verification/email')
  async sendVerificationEmail(
    @Body() data: EmailArgs,
  ): Promise<EmailVerificationTokenReply> {
    return this.authService.sendVerificationEmail(data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'verify email',
  })
  @NoAuth()
  @Post('verify/email')
  async verifyEmail(@Body() data: VerifyEmailArgs): Promise<boolean> {
    return this.authService.verifyEmail(data);
  }

  @ApiResponse({
    type: SignUpWithEmailReply,
    description: 'verify and signUp email',
  })
  @NoAuth()
  @Post('signUp/email')
  async signUpWithEmail(
    @Body() data: SignUpWithEmailArgs,
  ): Promise<SignUpWithEmailReply> {
    return this.authService.signUpWithEmail(data);
  }

  @ApiResponse({
    type: SendVerificationSmsReply,
    description: 'send verification code SMS to phone number',
  })
  @Post('send/verification/SMS')
  async sendVerificationSms(
    @User() user: Fastify.CurrentUser,
    @Body() data: PhoneNumberArgs,
  ): Promise<SendVerificationSmsReply> {
    return this.authService.sendVerificationSms(user, data);
  }

  @ApiResponse({
    type: VerifyPhoneNumberReply,
    description: 'verify and update phone number',
  })
  @Post('verify/update/phoneNumber')
  async verifyAndUpdatePhoneNumber(
    @User() user: Fastify.CurrentUser,
    @Body() data: VerifyAndUpdatePhoneNumberArgs,
  ): Promise<VerifyPhoneNumberReply> {
    return this.authService.verifyAndUpdatePhoneNumber(user, data);
  }

  @ApiResponse({
    type: GetCurrentRegisterStageReply,
    description: 'get current register stage',
  })
  @Get('stage')
  async getCurrentRegisterStage(
    @User() user: Fastify.CurrentUser,
  ): Promise<GetCurrentRegisterStageReply> {
    return this.authService.getCurrentRegisterStage(user);
  }

  @ApiResponse({
    type: LoginReply,
    description: 'login with email',
  })
  @NoAuth()
  @Post('login/email')
  async loginWithEmail(@Body() data: LoginWithEmailArgs): Promise<LoginReply> {
    return this.authService.loginWithEmail(data);
  }

  @ApiResponse({
    type: LoginReply,
    description: 'login with oAuth',
  })
  @NoAuth()
  @Post('login/oauth')
  async loginWithOAuth(@Body() data: LoginWithOAuthArgs): Promise<LoginReply> {
    return this.oAuthService.loginWithOAuth(data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'integrate with oAuth',
  })
  @NoAuth()
  @Post('integrate/oauth')
  async integrateWithOAuth(@Body() data: LoginWithOAuthArgs): Promise<boolean> {
    return this.oAuthService.integrateWithOAuth(data);
  }

  @ApiResponse({
    type: AuthTokenReply,
    description: 'auto login with refresh token',
  })
  @NoAuth()
  @Post('login/refresh')
  async refreshToken(
    @Headers('authorization') authorization: string,
  ): Promise<AuthTokenReply> {
    return this.authService.refreshToken({
      refreshToken: authorization?.replace('Bearer ', ''),
    });
  }

  @ApiResponse({
    type: Boolean,
    description: 'logout',
  })
  @Post('logout')
  async logout(@User() user: Fastify.CurrentUser): Promise<boolean> {
    return this.authService.logout(user);
  }

  @ApiResponse({
    type: Boolean,
    description: 'modify password',
  })
  @Patch('password')
  async modifyPassword(
    @User() user: Fastify.CurrentUser,
    @Body() data: ModifyPasswordArgs,
  ): Promise<boolean> {
    return this.authService.modifyPassword(user, data);
  }

  @ApiResponse({
    type: Boolean,
    description: 'delete user',
  })
  @Delete('delete')
  async deleteUser(@User() user: Fastify.CurrentUser): Promise<boolean> {
    return this.authService.deleteUser(user);
  }
}
