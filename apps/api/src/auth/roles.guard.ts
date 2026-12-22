import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AccessRole } from '../generated/prisma/client.js';
import type { AuthedRequest } from './auth.guard.js';

const ROLES_KEY = 'roles';

export const Roles = (...roles: AccessRole[]) => SetMetadata(ROLES_KEY, roles);

/** Must run after AuthGuard so `request.session` is set. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<AccessRole[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!roles || roles.length === 0) {
      return true;
    }
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const role = request.session?.user.role;
    if (!role || !roles.includes(role)) {
      throw new ForbiddenException('You do not have access to this action');
    }
    return true;
  }
}
