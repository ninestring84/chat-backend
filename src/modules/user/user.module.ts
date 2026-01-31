import { Module } from '@nestjs/common';

import { CacheModule } from '../cache/cache.module';
import { ChatModule } from '../chat/chat.module';
import { UserController } from './user.controller';
import { UserPatchService } from './user.patch.service';
import { UserService } from './user.service';

@Module({
  imports: [CacheModule, ChatModule],
  controllers: [UserController],
  providers: [UserService, UserPatchService],
})
export class UserModule {}
