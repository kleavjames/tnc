import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.service.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { AccountsService } from './accounts.service.js';

const superadmin: AuthUser = {
  id: 'u-super',
  username: 'kleavjames',
  role: 'superadmin',
  memberId: 'm-1',
  name: 'Kleavant James Olmedo',
  branchId: 'b-1',
};
const admin: AuthUser = { ...superadmin, id: 'u-admin', role: 'admin' };

const createdRow = {
  id: 'u-new',
  username: 'TNC-00002-26',
  role: 'finance',
  createdAt: new Date('2026-12-23T00:00:00Z'),
  member: {
    id: 'm-2',
    firstName: 'Jane',
    lastName: 'Doe',
    membershipId: 'TNC-00002-26',
  },
};

describe('AccountsService.create', () => {
  it('uses the membership ID as username and password', async () => {
    const create = vi.fn().mockResolvedValue(createdRow);
    const service = new AccountsService({
      member: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ membershipId: 'TNC-00002-26', user: null }),
      },
      user: { create },
    } as never);

    const account = await service.create(admin, undefined, {
      memberId: 'm-2',
      role: 'finance',
    });

    expect(account).toMatchObject({
      username: 'TNC-00002-26',
      role: 'finance',
      member: { name: 'Jane Doe' },
    });
    const data = create.mock.calls[0][0].data;
    expect(data).toMatchObject({
      username: 'TNC-00002-26',
      role: 'finance',
      memberId: 'm-2',
    });
    await expect(verifyPassword('TNC-00002-26', data.passwordHash)).resolves.toBe(
      true,
    );
  });

  it('rejects members without a membership ID', async () => {
    const service = new AccountsService({
      member: {
        findUnique: vi.fn().mockResolvedValue({ membershipId: null, user: null }),
      },
    } as never);
    await expect(
      service.create(admin, undefined, { memberId: 'm-2', role: 'finance' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects members that already have an account', async () => {
    const service = new AccountsService({
      member: {
        findUnique: vi.fn().mockResolvedValue({
          membershipId: 'TNC-00002-26',
          user: { id: 'u-old' },
        }),
      },
    } as never);
    await expect(
      service.create(admin, undefined, { memberId: 'm-2', role: 'finance' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects invalid roles and admins granting superadmin', async () => {
    const service = new AccountsService({} as never);
    await expect(
      service.create(admin, undefined, { memberId: 'm-2', role: 'owner' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(admin, undefined, { memberId: 'm-2', role: 'superadmin' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe('AccountsService.update and remove', () => {
  it('prevents changing your own role or deleting yourself', async () => {
    const service = new AccountsService({
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: superadmin.id, role: 'superadmin' }),
      },
    } as never);
    await expect(
      service.update(superadmin, undefined, superadmin.id, { role: 'admin' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.remove(superadmin, undefined, superadmin.id),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('prevents admins from managing a superadmin', async () => {
    const service = new AccountsService({
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'u-super', role: 'superadmin' }),
      },
    } as never);
    await expect(
      service.update(admin, undefined, 'u-super', { password: 'new-password' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.remove(admin, undefined, 'u-super')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});

describe('AccountsService.updateMe', () => {
  it('rejects a wrong current password', async () => {
    const update = vi.fn();
    const service = new AccountsService({
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ passwordHash: await hashPassword('right-one') }),
        update,
      },
    } as never);
    await expect(
      service.updateMe(admin, {
        currentPassword: 'wrong-one',
        newPassword: 'another-password',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(update).not.toHaveBeenCalled();
  });

  it('maps a taken username to a conflict', async () => {
    const service = new AccountsService({
      user: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ passwordHash: await hashPassword('right-one') }),
        update: vi.fn().mockRejectedValue({ code: 'P2002' }),
      },
    } as never);
    await expect(
      service.updateMe(admin, { currentPassword: 'right-one', username: 'taken' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
