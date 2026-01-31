import { ApiProperty } from '@nestjs/swagger';

export class EmailVerificationTokenReply {
  @ApiProperty({ nullable: true, required: false, type: String })
  emailVerificationToken: string | null;

  @ApiProperty()
  isEmailAvailable: boolean;

  @ApiProperty({ nullable: true, required: false, type: Number })
  authProvider: number | null;
}

export class SendVerificationSmsReply {
  @ApiProperty()
  isPhoneAvailable: boolean;
}

export class VerifyPhoneNumberReply {
  @ApiProperty()
  isVerified: boolean;
}

export class AuthTokenReply {
  @ApiProperty()
  userToken: string;

  @ApiProperty()
  refreshToken: string;
}

export class SignUpWithEmailReply extends AuthTokenReply {
  @ApiProperty()
  id: number;
}

export class LoginReply extends AuthTokenReply {
  @ApiProperty()
  id: number;

  @ApiProperty()
  email: string;

  @ApiProperty({ nullable: true, required: false, type: String })
  nickname: string | null;

  @ApiProperty()
  authProvider: number;

  @ApiProperty()
  stage: number;
}

export class GetCurrentRegisterStageReply {
  @ApiProperty()
  stage: number;
}
