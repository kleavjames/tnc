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
import { ReportsService } from './reports.service.js';

@Controller('reports')
@UseGuards(AuthGuard)
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('roster-requests')
  listRosterRequests() {
    return this.reports.listRosterRequests();
  }

  @Post('roster-requests/:id/approve')
  approve(@Param('id') id: string) {
    return this.reports.approveRosterRequest(id);
  }

  @Post('roster-requests/:id/deny')
  deny(@Param('id') id: string) {
    return this.reports.denyRosterRequest(id);
  }

  @Get('leaders/:leaderId')
  getLeaderReport(@Param('leaderId') leaderId: string) {
    return this.reports.getLeaderReport(leaderId);
  }

  @Get('leaders/:leaderId/link')
  getLink(@Param('leaderId') leaderId: string) {
    return this.reports.getLink(leaderId);
  }

  @Post('leaders/:leaderId/link')
  mintLink(@Param('leaderId') leaderId: string) {
    return this.reports.mintLink(leaderId);
  }

  @Delete('leaders/:leaderId/link')
  revokeLink(@Param('leaderId') leaderId: string) {
    return this.reports.revokeLink(leaderId);
  }

  @Post('leaders/:leaderId/roster-requests')
  createRosterRequest(
    @Param('leaderId') leaderId: string,
    @Body() body: unknown,
  ) {
    return this.reports.createAdminRosterRequest(leaderId, body);
  }
}
