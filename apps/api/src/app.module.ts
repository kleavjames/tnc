import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AccountsModule } from './accounts/accounts.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ArticlesModule } from './articles/articles.module.js';
import { BndcModule } from './bndc/bndc.module.js';
import { ChurchBranchesModule } from './church-branches/church-branches.module.js';
import { ContentModule } from './content/content.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { GlcModule } from './glc/glc.module.js';
import { MediaModule } from './media/media.module.js';
import { MembersModule } from './members/members.module.js';
import { SeriesModule } from './series/series.module.js';
import { AuthModule } from './auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StorageModule } from './storage/storage.module.js';
import { DgroupModule } from './dgroup/dgroup.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { PushModule } from './push/push.module.js';
import { TelnyxModule } from './telnyx/telnyx.module.js';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    AccountsModule,
    ArticlesModule,
    BndcModule,
    ChurchBranchesModule,
    ContentModule,
    DashboardModule,
    GlcModule,
    MediaModule,
    MembersModule,
    SeriesModule,
    StorageModule,
    DgroupModule,
    ReportsModule,
    TelnyxModule,
    PushModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
