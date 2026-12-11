import {
  Body,
  Controller,
  Get,
  Param,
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

  @Get('meetings')
  listMeetings(@Query('leaderId') leaderId?: string) {
    return this.dgroup.listMeetings(leaderId);
  }

  @Post('meetings')
  createMeeting(@Body() body: unknown) {
    return this.dgroup.createMeeting(body);
  }

  @Get('available-members')
  availableMembers(@Query('search') search?: string) {
    return this.dgroup.availableMembers(search);
  }

  @Post('meetings/:meetingId/members')
  assign(@Param('meetingId') meetingId: string, @Body() body: unknown) {
    return this.dgroup.assign(meetingId, body);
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
