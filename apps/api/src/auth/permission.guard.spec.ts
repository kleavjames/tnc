import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionGuard } from './permission.guard.js';

function context(role: string | undefined, method: string) {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({
      getRequest: () => ({
        method,
        headers: {},
        session: role ? { user: { role } } : undefined,
      }),
    }),
  } as never;
}

function guard(resource: string | null | undefined) {
  const reflector = {
    getAllAndOverride: vi.fn().mockReturnValue(resource),
  } as unknown as Reflector;
  return new PermissionGuard(reflector);
}

describe('PermissionGuard', () => {
  it('lets any signed-in user through routes without a resource', () => {
    expect(guard(null).canActivate(context('coordinator', 'PATCH'))).toBe(true);
    expect(guard(undefined).canActivate(context('finance', 'POST'))).toBe(true);
  });

  it('treats GET as read and other methods as write', () => {
    const members = guard('members');
    expect(members.canActivate(context('finance', 'GET'))).toBe(true);
    expect(() => members.canActivate(context('finance', 'POST'))).toThrow(
      ForbiddenException,
    );
    expect(members.canActivate(context('admin', 'DELETE'))).toBe(true);
  });

  it('rejects a coordinator writing members', () => {
    expect(() =>
      guard('members').canActivate(context('coordinator', 'PATCH')),
    ).toThrow(ForbiddenException);
    expect(guard('dgroups').canActivate(context('coordinator', 'POST'))).toBe(
      true,
    );
  });

  it('rejects missing sessions', () => {
    expect(() =>
      guard('dashboard').canActivate(context(undefined, 'GET')),
    ).toThrow(ForbiddenException);
  });
});
