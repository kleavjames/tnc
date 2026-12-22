import type { AuthUser } from './auth.service.js';
import { RESOURCES, branchScope, can } from './permissions.js';

const user: AuthUser = {
  id: 'u-1',
  username: 'TNC-00001-26',
  role: 'admin',
  memberId: 'm-1',
  name: 'Jane Doe',
  branchId: 'b-1',
};

describe('can', () => {
  it('gives superadmin and admin write on everything', () => {
    for (const resource of RESOURCES) {
      expect(can('superadmin', resource, 'write')).toBe(true);
      expect(can('admin', resource, 'write')).toBe(true);
    }
  });

  it('gives finance read but never write', () => {
    for (const resource of RESOURCES) {
      expect(can('finance', resource, 'read')).toBe(true);
      expect(can('finance', resource, 'write')).toBe(false);
    }
  });

  it('limits coordinator to members, dgroups and glc, with a read-only dashboard', () => {
    expect(can('coordinator', 'members', 'write')).toBe(true);
    expect(can('coordinator', 'dgroups', 'write')).toBe(true);
    expect(can('coordinator', 'glc', 'write')).toBe(true);
    expect(can('coordinator', 'dashboard', 'read')).toBe(true);
    expect(can('coordinator', 'dashboard', 'write')).toBe(false);
    expect(can('coordinator', 'content', 'read')).toBe(false);
    expect(can('coordinator', 'accounts', 'read')).toBe(false);
  });

  it('limits editor to content, with a read-only dashboard', () => {
    expect(can('editor', 'content', 'write')).toBe(true);
    expect(can('editor', 'dashboard', 'read')).toBe(true);
    expect(can('editor', 'dgroups', 'read')).toBe(false);
    expect(can('editor', 'glc', 'read')).toBe(false);
    expect(can('editor', 'members', 'read')).toBe(false);
    expect(can('editor', 'pendingActions', 'read')).toBe(false);
  });

  it('gives member no admin access', () => {
    for (const resource of RESOURCES) {
      expect(can('member', resource, 'read')).toBe(false);
    }
  });
});

describe('branchScope', () => {
  it('is unlimited for a superadmin', () => {
    expect(branchScope({ ...user, role: 'superadmin' })).toBeUndefined();
    expect(
      branchScope({ ...user, role: 'superadmin', branchId: null }),
    ).toBeUndefined();
  });

  it('is the member branch for every other role', () => {
    expect(branchScope(user)).toBe('b-1');
    expect(branchScope({ ...user, role: 'finance' })).toBe('b-1');
  });

  it('refuses a non-superadmin without a branch', () => {
    expect(() => branchScope({ ...user, branchId: null })).toThrow();
  });
});
