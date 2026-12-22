import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import {
  BranchScope,
  Permission,
  PermissionGuard,
} from '../auth/permission.guard.js';
import { GlcService } from './glc.service.js';

@Controller('glc')
@UseGuards(AuthGuard, PermissionGuard)
@Permission('glc')
export class GlcController {
  constructor(private readonly glc: GlcService) {}

  @Get('attendance')
  listAttendance(@BranchScope() scope: string | undefined) {
    return this.glc.listAttendance(scope);
  }

  @Post('members/:memberId/progress')
  start(
    @BranchScope() scope: string | undefined,
    @Param('memberId') memberId: string,
  ) {
    return this.glc.start(scope, memberId);
  }

  @Get('members/:memberId/progress')
  getProgress(
    @BranchScope() scope: string | undefined,
    @Param('memberId') memberId: string,
  ) {
    return this.glc.getProgress(scope, memberId);
  }

  @Patch('members/:memberId/sessions/:sessionId')
  setAttended(
    @BranchScope() scope: string | undefined,
    @Param('memberId') memberId: string,
    @Param('sessionId') sessionId: string,
    @Body() body: unknown,
  ) {
    return this.glc.setAttended(scope, memberId, sessionId, body);
  }

  @Delete('members/:memberId/progress')
  remove(
    @BranchScope() scope: string | undefined,
    @Param('memberId') memberId: string,
  ) {
    return this.glc.remove(scope, memberId);
  }
}
