import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import {
  BranchScope,
  Permission,
  PermissionGuard,
} from '../auth/permission.guard.js';
import { ReportsService } from './reports.service.js';

@Controller('reports')
@UseGuards(AuthGuard, PermissionGuard)
@Permission('dgroups')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('roster-requests')
  @Permission('pendingActions')
  listRosterRequests(@BranchScope() scope: string | undefined) {
    return this.reports.listRosterRequests(scope);
  }

  @Post('roster-requests/:id/approve')
  @Permission('pendingActions')
  approve(@BranchScope() scope: string | undefined, @Param('id') id: string) {
    return this.reports.approveRosterRequest(scope, id);
  }

  @Post('roster-requests/:id/deny')
  @Permission('pendingActions')
  deny(@BranchScope() scope: string | undefined, @Param('id') id: string) {
    return this.reports.denyRosterRequest(scope, id);
  }

  @Get('leaders/:leaderId')
  getLeaderReport(
    @BranchScope() scope: string | undefined,
    @Param('leaderId') leaderId: string,
  ) {
    return this.reports.getLeaderReport(scope, leaderId);
  }

  @Get('leaders/:leaderId/link')
  getLink(
    @BranchScope() scope: string | undefined,
    @Param('leaderId') leaderId: string,
  ) {
    return this.reports.getLink(scope, leaderId);
  }

  @Post('leaders/:leaderId/link')
  mintLink(
    @BranchScope() scope: string | undefined,
    @Param('leaderId') leaderId: string,
  ) {
    return this.reports.mintLink(scope, leaderId);
  }

  @Delete('leaders/:leaderId/link')
  revokeLink(
    @BranchScope() scope: string | undefined,
    @Param('leaderId') leaderId: string,
  ) {
    return this.reports.revokeLink(scope, leaderId);
  }

  @Post('leaders/:leaderId/roster-requests')
  createRosterRequest(
    @BranchScope() scope: string | undefined,
    @Param('leaderId') leaderId: string,
    @Body() body: unknown,
  ) {
    return this.reports.createAdminRosterRequest(scope, leaderId, body);
  }
}
