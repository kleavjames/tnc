import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { BndcController } from './bndc.controller.js';
import { BndcService } from './bndc.service.js';
import { PublicBndcController } from './public-bndc.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [BndcController, PublicBndcController],
  providers: [BndcService],
})
export class BndcModule {}
