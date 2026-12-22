import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthedRequest } from './auth.guard.js';
import { branchScope, can, type Resource } from './permissions.js';

const PERMISSION_KEY = 'permission';

/** GET requires read access to `resource`; every other method requires write. */
export const Permission = (resource: Resource) =>
  SetMetadata(PERMISSION_KEY, resource);

/** Overrides a class-level `@Permission` so any signed-in user may call the route. */
export const AnySignedIn = () => SetMetadata(PERMISSION_KEY, null);

/** Must run after AuthGuard so `request.session` is set. */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const resource = this.reflector.getAllAndOverride<
      Resource | null | undefined
    >(PERMISSION_KEY, [context.getHandler(), context.getClass()]);
    const request = context
      .switchToHttp()
      .getRequest<AuthedRequest & { method: string }>();
    const role = request.session?.user.role;
    if (!role) {
      throw new ForbiddenException('You do not have access to this action');
    }
    if (!resource) {
      return true;
    }
    const mode = request.method === 'GET' ? 'read' : 'write';
    if (!can(role, resource, mode)) {
      throw new ForbiddenException('You do not have access to this action');
    }
    return true;
  }
}

/** The signed-in user's branch, or `undefined` for a superadmin. Requires AuthGuard. */
export const BranchScope = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string | undefined => {
    const user = context.switchToHttp().getRequest<AuthedRequest>()
      .session?.user;
    if (!user) {
      throw new UnauthorizedException();
    }
    return branchScope(user);
  },
);
