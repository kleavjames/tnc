import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard.js';

function context(role: string | undefined) {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({
      getRequest: () => ({
        headers: {},
        session: role ? { user: { role } } : undefined,
      }),
    }),
  } as never;
}

function guard(roles: string[] | undefined) {
  const reflector = {
    getAllAndOverride: vi.fn().mockReturnValue(roles),
  } as unknown as Reflector;
  return new RolesGuard(reflector);
}

describe('RolesGuard', () => {
  it('allows any signed-in user when no roles are required', () => {
    expect(guard(undefined).canActivate(context('finance'))).toBe(true);
  });

  it('allows a listed role', () => {
    expect(
      guard(['superadmin', 'admin']).canActivate(context('admin')),
    ).toBe(true);
  });

  it('rejects other roles and missing sessions', () => {
    const g = guard(['superadmin', 'admin']);
    expect(() => g.canActivate(context('coordinator'))).toThrow(
      ForbiddenException,
    );
    expect(() => g.canActivate(context(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
