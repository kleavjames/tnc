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
import { Roles, RolesGuard } from '../auth/roles.guard.js';
import { AccountsService } from './accounts.service.js';

@Controller('accounts')
@UseGuards(AuthGuard, RolesGuard)
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Patch('me')
  updateMe(@Req() request: AuthedRequest, @Body() body: unknown) {
    return this.accounts.updateMe(actor(request), body);
  }

  @Get()
  @Roles('superadmin', 'admin')
  list() {
    return this.accounts.list();
  }

  @Post()
  @Roles('superadmin', 'admin')
  create(@Req() request: AuthedRequest, @Body() body: unknown) {
    return this.accounts.create(actor(request), body);
  }

  @Patch(':id')
  @Roles('superadmin', 'admin')
  update(
    @Req() request: AuthedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.accounts.update(actor(request), id, body);
  }

  @Delete(':id')
  @Roles('superadmin', 'admin')
  remove(@Req() request: AuthedRequest, @Param('id') id: string) {
    return this.accounts.remove(actor(request), id);
  }
}

function actor(request: AuthedRequest): AuthUser {
  const user = request.session?.user;
  if (!user) {
    throw new UnauthorizedException();
  }
  return user;
}
