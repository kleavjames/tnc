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
import {
  BranchScope,
  Permission,
  PermissionGuard,
} from '../auth/permission.guard.js';
import { DgroupService } from './dgroup.service.js';

@Controller('dgroup')
@UseGuards(AuthGuard, PermissionGuard)
@Permission('dgroups')
export class DgroupController {
  constructor(private readonly dgroup: DgroupService) {}

  @Get('rosters')
  listRosters(@BranchScope() scope: string | undefined) {
    return this.dgroup.listRosters(scope);
  }

  @Get('meetings')
  listMeetings(
    @BranchScope() scope: string | undefined,
    @Query('leaderId') leaderId?: string,
  ) {
    return this.dgroup.listMeetings(scope, leaderId);
  }

  @Get('leader-directory')
  listLeaderMeetings(
    @BranchScope() scope: string | undefined,
    @Query('branchId') branchId?: string,
  ) {
    return this.dgroup.listLeaderMeetings(scope, branchId);
  }

  @Get('attended-meeting')
  attendedMeeting(
    @BranchScope() scope: string | undefined,
    @Query('memberId') memberId?: string,
  ) {
    return this.dgroup.attendedMeeting(scope, memberId);
  }

  @Post('meetings')
  createMeeting(
    @BranchScope() scope: string | undefined,
    @Body() body: unknown,
  ) {
    return this.dgroup.createMeeting(scope, body);
  }

  @Patch('meetings/:meetingId')
  updateMeeting(
    @BranchScope() scope: string | undefined,
    @Param('meetingId') meetingId: string,
    @Body() body: unknown,
  ) {
    return this.dgroup.updateMeeting(scope, meetingId, body);
  }

  @Delete('meetings/:meetingId')
  deleteMeeting(
    @BranchScope() scope: string | undefined,
    @Param('meetingId') meetingId: string,
  ) {
    return this.dgroup.deleteMeeting(scope, meetingId);
  }

  @Get('available-members')
  availableMembers(
    @BranchScope() scope: string | undefined,
    @Query('search') search?: string,
    @Query('meetingId') meetingId?: string,
  ) {
    return this.dgroup.availableMembers(scope, search, meetingId);
  }

  @Patch('meetings/:meetingId/attendance')
  setAttendance(
    @BranchScope() scope: string | undefined,
    @Param('meetingId') meetingId: string,
    @Body() body: unknown,
  ) {
    return this.dgroup.setAttendance(scope, meetingId, body);
  }

  @Post('meetings/:meetingId/members')
  assign(
    @BranchScope() scope: string | undefined,
    @Param('meetingId') meetingId: string,
    @Body() body: unknown,
  ) {
    return this.dgroup.assign(scope, meetingId, body);
  }

  @Post('meetings/:meetingId/pending-requests')
  requestPending(
    @BranchScope() scope: string | undefined,
    @Param('meetingId') meetingId: string,
    @Body() body: unknown,
  ) {
    return this.dgroup.requestPending(scope, meetingId, body);
  }

  @Patch('meetings/:meetingId/members/:memberId')
  moveMember(
    @BranchScope() scope: string | undefined,
    @Param('meetingId') meetingId: string,
    @Param('memberId') memberId: string,
    @Body() body: unknown,
  ) {
    return this.dgroup.moveMember(scope, meetingId, memberId, body);
  }

  @Delete('meetings/:meetingId/members/:memberId')
  unassign(
    @BranchScope() scope: string | undefined,
    @Param('meetingId') meetingId: string,
    @Param('memberId') memberId: string,
  ) {
    return this.dgroup.unassign(scope, meetingId, memberId);
  }

  @Post('meetings/:meetingId/invitations')
  invite(
    @BranchScope() scope: string | undefined,
    @Param('meetingId') meetingId: string,
    @Body() body: unknown,
  ) {
    return this.dgroup.invite(scope, meetingId, body);
  }

  @Post('invitations/:invitationId/accept')
  accept(
    @BranchScope() scope: string | undefined,
    @Param('invitationId') invitationId: string,
  ) {
    return this.dgroup.accept(scope, invitationId);
  }

  @Post('invitations/:invitationId/reject')
  reject(
    @BranchScope() scope: string | undefined,
    @Param('invitationId') invitationId: string,
  ) {
    return this.dgroup.reject(scope, invitationId);
  }
}
