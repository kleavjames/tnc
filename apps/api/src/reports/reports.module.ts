import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DgroupModule } from '../dgroup/dgroup.module.js';
import { GlcModule } from '../glc/glc.module.js';
import { MembersModule } from '../members/members.module.js';
import { PublicReportsController } from './public-reports.controller.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  imports: [AuthModule, DgroupModule, GlcModule, MembersModule],
  controllers: [ReportsController, PublicReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
