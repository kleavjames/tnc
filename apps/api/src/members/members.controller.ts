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
import { MembersService } from './members.service.js';

@Controller('members')
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @Post()
  create(@Body() body: unknown) {
    return this.members.create(body);
  }

  @Post('accepted')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('members')
  createAccepted(
    @BranchScope() scope: string | undefined,
    @Body() body: unknown,
  ) {
    return this.members.createAccepted(scope, body);
  }

  @Post('pending')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('dgroups')
  createPendingInMeeting(
    @BranchScope() scope: string | undefined,
    @Body() body: unknown,
  ) {
    return this.members.createPendingInMeeting(scope, body);
  }

  @Get()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('members')
  list(
    @BranchScope() scope: string | undefined,
    @Query()
    query: {
      status?: unknown;
      branchId?: unknown;
      search?: unknown;
    },
  ) {
    return this.members.list(scope, query);
  }

  @Get(':id')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('members')
  get(@BranchScope() scope: string | undefined, @Param('id') id: string) {
    return this.members.get(scope, id);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('members')
  update(
    @BranchScope() scope: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.members.update(scope, id, body);
  }

  @Post(':id/approve')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('members')
  approve(@BranchScope() scope: string | undefined, @Param('id') id: string) {
    return this.members.approve(scope, id);
  }

  @Post(':id/reject')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('members')
  reject(@BranchScope() scope: string | undefined, @Param('id') id: string) {
    return this.members.reject(scope, id);
  }

  @Delete(':id')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permission('members')
  remove(@BranchScope() scope: string | undefined, @Param('id') id: string) {
    return this.members.remove(scope, id);
  }
}
