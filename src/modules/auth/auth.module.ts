import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { CacheModule } from '../cache/cache.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { OAuthService } from './oAuth.service';

@Module({
  imports: [JwtModule, HttpModule, CacheModule],
  controllers: [AuthController],
  providers: [AuthService, OAuthService],
})
export class AuthModule {}
