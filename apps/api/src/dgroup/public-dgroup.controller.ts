import { Controller, Get, Param, Query } from '@nestjs/common';
import { DgroupService } from './dgroup.service.js';

/** Unauthenticated lookup used by the public registration form. */
@Controller('dgroup')
export class PublicDgroupController {
  constructor(private readonly dgroup: DgroupService) {}

  @Get('leader-meetings')
  search(
    @Query('search') search?: string,
    @Query('branchId') branchId?: string,
  ) {
    return this.dgroup.searchLeaderMeetings(search, branchId);
  }

  /** Meetings offered by a leader's "Join my dgroup" link. */
  @Get('leaders/:leaderId/meetings')
  meetingsOfLeader(@Param('leaderId') leaderId: string) {
    return this.dgroup.meetingsOfLeader(leaderId);
  }
}
