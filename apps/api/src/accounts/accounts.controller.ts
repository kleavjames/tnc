import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, type AuthedRequest } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.service.js';
import {
  AnySignedIn,
  BranchScope,
  Permission,
  PermissionGuard,
} from '../auth/permission.guard.js';
import { AccountsService } from './accounts.service.js';

@Controller('accounts')
@UseGuards(AuthGuard, PermissionGuard)
@Permission('accounts')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Patch('me')
  @AnySignedIn()
  updateMe(@Req() request: AuthedRequest, @Body() body: unknown) {
    return this.accounts.updateMe(actor(request), body);
  }

  @Get()
  list(@BranchScope() scope: string | undefined) {
    return this.accounts.list(scope);
  }

  @Post()
  create(
    @Req() request: AuthedRequest,
    @BranchScope() scope: string | undefined,
    @Body() body: unknown,
  ) {
    return this.accounts.create(actor(request), scope, body);
  }

  @Patch(':id')
  update(
    @Req() request: AuthedRequest,
    @BranchScope() scope: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.accounts.update(actor(request), scope, id, body);
  }

  @Delete(':id')
  remove(
    @Req() request: AuthedRequest,
    @BranchScope() scope: string | undefined,
    @Param('id') id: string,
  ) {
    return this.accounts.remove(actor(request), scope, id);
  }
}

function actor(request: AuthedRequest): AuthUser {
  const user = request.session?.user;
  if (!user) {
    throw new UnauthorizedException();
  }
  return user;
}
