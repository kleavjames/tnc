import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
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
import { BndcService } from './bndc.service.js';

@Controller('bndc')
@UseGuards(AuthGuard, PermissionGuard)
@Permission('bndc')
export class BndcController {
  constructor(private readonly bndc: BndcService) {}

  @Get('registrations')
  list(@BranchScope() scope: string | undefined) {
    return this.bndc.list(scope);
  }

  @Get('available-members')
  availableMembers(
    @BranchScope() scope: string | undefined,
    @Query('search') search?: string,
  ) {
    return this.bndc.availableMembers(scope, search);
  }

  @Post('registrations')
  confirm(@BranchScope() scope: string | undefined, @Body() body: unknown) {
    return this.bndc.confirm(scope, body);
  }

  @Delete('registrations/:memberId')
  remove(
    @BranchScope() scope: string | undefined,
    @Param('memberId') memberId: string,
  ) {
    return this.bndc.remove(scope, memberId);
  }
}
