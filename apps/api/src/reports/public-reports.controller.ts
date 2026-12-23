import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ReportsService } from './reports.service.js';

/** Unauthenticated leader reporting, scoped by a week-long share token. */
@Controller('public/reports')
export class PublicReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get(':token')
  getReport(@Param('token') token: string) {
    return this.reports.getPublicReport(token);
  }

  @Get(':token/available-members')
  searchMembers(
    @Param('token') token: string,
    @Query('search') search?: string,
    @Query('meetingId') meetingId?: string,
  ) {
    return this.reports.searchPublicMembers(token, search, meetingId);
  }

  @Patch(':token/meetings/:meetingId')
  updateMeeting(
    @Param('token') token: string,
    @Param('meetingId') meetingId: string,
    @Body() body: unknown,
  ) {
    return this.reports.updatePublicMeeting(token, meetingId, body);
  }

  @Patch(':token/meetings/:meetingId/attendance')
  setAttendance(
    @Param('token') token: string,
    @Param('meetingId') meetingId: string,
    @Body() body: unknown,
  ) {
    return this.reports.setPublicAttendance(token, meetingId, body);
  }

  @Post(':token/meetings/:meetingId/roster-requests')
  createRosterRequest(
    @Param('token') token: string,
    @Param('meetingId') meetingId: string,
    @Body() body: unknown,
  ) {
    return this.reports.createPublicRosterRequest(token, meetingId, body);
  }

  @Post(':token/meetings/:meetingId/pending-members')
  createPendingMember(
    @Param('token') token: string,
    @Param('meetingId') meetingId: string,
    @Body() body: unknown,
  ) {
    return this.reports.createPublicPendingMember(token, meetingId, body);
  }

  @Post(':token/members/:memberId/progress')
  startGlc(
    @Param('token') token: string,
    @Param('memberId') memberId: string,
  ) {
    return this.reports.startPublicGlc(token, memberId);
  }

  @Patch(':token/members/:memberId/sessions/:sessionId')
  setGlcAttended(
    @Param('token') token: string,
    @Param('memberId') memberId: string,
    @Param('sessionId') sessionId: string,
    @Body() body: unknown,
  ) {
    return this.reports.setPublicGlcAttended(
      token,
      memberId,
      sessionId,
      body,
    );
  }
}
