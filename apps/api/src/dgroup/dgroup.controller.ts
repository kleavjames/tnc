import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { DgroupService } from './dgroup.service.js';

@Controller('dgroup')
@UseGuards(AuthGuard)
export class DgroupController {
  constructor(private readonly dgroup: DgroupService) {}

  @Get('rosters')
  listRosters() {
    return this.dgroup.listRosters();
  }

  @Get('meetings')
  listMeetings(@Query('leaderId') leaderId?: string) {
    return this.dgroup.listMeetings(leaderId);
  }

  @Get('leader-directory')
  listLeaderMeetings() {
    return this.dgroup.listLeaderMeetings();
  }

  @Get('attended-meeting')
  attendedMeeting(@Query('memberId') memberId?: string) {
    return this.dgroup.attendedMeeting(memberId);
  }

  @Post('meetings')
  createMeeting(@Body() body: unknown) {
    return this.dgroup.createMeeting(body);
  }

  @Patch('meetings/:meetingId')
  updateMeeting(@Param('meetingId') meetingId: string, @Body() body: unknown) {
    return this.dgroup.updateMeeting(meetingId, body);
  }

  @Delete('meetings/:meetingId')
  deleteMeeting(@Param('meetingId') meetingId: string) {
    return this.dgroup.deleteMeeting(meetingId);
  }

  @Get('available-members')
  availableMembers(
    @Query('search') search?: string,
    @Query('meetingId') meetingId?: string,
  ) {
    return this.dgroup.availableMembers(search, meetingId);
  }

  @Patch('meetings/:meetingId/attendance')
  setAttendance(@Param('meetingId') meetingId: string, @Body() body: unknown) {
    return this.dgroup.setAttendance(meetingId, body);
  }

  @Post('meetings/:meetingId/members')
  assign(@Param('meetingId') meetingId: string, @Body() body: unknown) {
    return this.dgroup.assign(meetingId, body);
  }

  @Post('meetings/:meetingId/pending-requests')
  requestPending(@Param('meetingId') meetingId: string, @Body() body: unknown) {
    return this.dgroup.requestPending(meetingId, body);
  }

  @Patch('meetings/:meetingId/members/:memberId')
  moveMember(
    @Param('meetingId') meetingId: string,
    @Param('memberId') memberId: string,
    @Body() body: unknown,
  ) {
    return this.dgroup.moveMember(meetingId, memberId, body);
  }

  @Delete('meetings/:meetingId/members/:memberId')
  unassign(
    @Param('meetingId') meetingId: string,
    @Param('memberId') memberId: string,
  ) {
    return this.dgroup.unassign(meetingId, memberId);
  }

  @Post('meetings/:meetingId/invitations')
  invite(@Param('meetingId') meetingId: string, @Body() body: unknown) {
    return this.dgroup.invite(meetingId, body);
  }

  @Post('invitations/:invitationId/accept')
  accept(@Param('invitationId') invitationId: string) {
    return this.dgroup.accept(invitationId);
  }

  @Post('invitations/:invitationId/reject')
  reject(@Param('invitationId') invitationId: string) {
    return this.dgroup.reject(invitationId);
  }
}
