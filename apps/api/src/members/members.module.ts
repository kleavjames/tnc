import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { TelnyxModule } from '../telnyx/telnyx.module.js';
import { MembersController } from './members.controller.js';
import { MembersService } from './members.service.js';

@Module({
  imports: [AuthModule, TelnyxModule],
  controllers: [MembersController],
  providers: [MembersService],
  exports: [MembersService],
})
export class MembersModule {}
