import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotIn,
  IsNumberString,
  IsString,
  Length,
  Matches,
} from 'class-validator';

import { AuthProvider, AuthRule } from '../../../common/constants/authLabel';

export class EmailArgs {
  @ApiProperty({
    type: String,
    default: 'c0c0asong1004@gmail.com',
    description: 'email',
  })
  @IsEmail()
  email: string;
}

export class PhoneNumberArgs {
  @ApiProperty({
    type: String,
    default: '01011112222',
    description: 'phone number',
  })
  @IsNumberString()
  @Transform(({ value }: { value: string }) => value.replace(/\D/g, ''))
  phoneNumber: string;
}

export class VerifyEmailArgs {
  @ApiProperty({
    type: String,
    default: '00000',
    description: 'emailVerificationCode',
  })
  @IsNumberString()
  @Length(5, 5)
  emailVerificationCode: string;

  @ApiProperty({
    type: String,
    default: 'token',
    description: 'emailVerificationToken',
  })
  @IsString()
  emailVerificationToken: string;
}

export class SignUpWithEmailArgs extends EmailArgs {
  @ApiProperty({
    type: String,
    default: 'token',
    description: 'emailVerificationToken',
  })
  @IsString()
  emailVerificationToken: string;

  @ApiProperty({
    type: String,
    default: 'password',
    description: 'password',
  })
  @IsString()
  @Matches(AuthRule.PASSWORD)
  password: string;
}

export class VerifyAndUpdatePhoneNumberArgs {
  @ApiProperty({
    type: String,
    default: '00000',
    description: 'phoneVerificationCode',
  })
  @IsNumberString()
  @Length(5, 5)
  phoneVerificationCode: string;
}

export class LoginWithEmailArgs extends EmailArgs {
  @ApiProperty({
    type: String,
    default: 'password',
    description: 'password',
  })
  @IsString()
  @Matches(AuthRule.PASSWORD)
  password: string;
}

export class LoginWithOAuthArgs {
  @ApiProperty({
    enum: AuthProvider,
    default: AuthProvider.apple,
    description: '1: local, 2: apple, 3: line',
  })
  @IsInt()
  @IsNotIn([AuthProvider.local])
  @IsEnum(AuthProvider)
  authProvider: AuthProvider;

  @ApiProperty({
    type: String,
    default: 'token',
    description: 'token, line의 경우 id_token 보내주면 됨',
  })
  @IsString()
  accessToken: string;
}

export class ModifyPasswordArgs {
  @ApiProperty({
    type: String,
    default: 'password',
    description: 'current password',
  })
  @IsString()
  @Matches(AuthRule.PASSWORD)
  currentPassword: string;

  @ApiProperty({
    type: String,
    default: 'password',
    description: 'new password',
  })
  @IsString()
  @Matches(AuthRule.PASSWORD)
  newPassword: string;
}
