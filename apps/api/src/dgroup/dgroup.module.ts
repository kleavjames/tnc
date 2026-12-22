import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DgroupController } from './dgroup.controller.js';
import { PublicDgroupController } from './public-dgroup.controller.js';
import { DgroupService } from './dgroup.service.js';

@Module({
  imports: [AuthModule],
  controllers: [DgroupController, PublicDgroupController],
  providers: [DgroupService],
  exports: [DgroupService],
})
export class DgroupModule {}
