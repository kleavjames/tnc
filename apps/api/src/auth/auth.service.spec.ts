import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { hashPassword, hashToken } from './password.js';

async function loginAs(
  role: string,
  member: { firstName: string; lastName: string; branchId: string } | null,
) {
  const create = vi.fn().mockResolvedValue({});
  const auth = new AuthService({
    user: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'u-1',
        username: 'someone',
        passwordHash: await hashPassword('secret-pass'),
        role,
        memberId: member ? 'm-1' : null,
        member,
      }),
    },
    session: { create },
  } as never);
  return { auth, create };
}

const jane = { firstName: 'Jane', lastName: 'Doe', branchId: 'b-1' };

describe('AuthService.login', () => {
  it('returns the member branch on the user', async () => {
    const { auth } = await loginAs('coordinator', jane);
    const result = await auth.login('someone', 'secret-pass');
    expect(result.user).toMatchObject({ role: 'coordinator', branchId: 'b-1' });
  });

  it('refuses member accounts', async () => {
    const { auth, create } = await loginAs('member', jane);
    await expect(auth.login('someone', 'secret-pass')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('refuses non-superadmins without a linked member', async () => {
    const { auth } = await loginAs('admin', null);
    await expect(auth.login('someone', 'secret-pass')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('lets a superadmin without a member sign in', async () => {
    const { auth } = await loginAs('superadmin', null);
    const result = await auth.login('someone', 'secret-pass');
    expect(result.user).toMatchObject({ role: 'superadmin', branchId: null });
  });

  it('still rejects a wrong password before checking access', async () => {
    const { auth } = await loginAs('member', jane);
    await expect(auth.login('someone', 'wrong-pass')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

describe('AuthService.logout', () => {
  it('deletes the session for the token hash', async () => {
    const token = 'opaque-session-token';
    const deleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const auth = new AuthService({ session: { deleteMany } } as never);

    await expect(auth.logout(token)).resolves.toEqual({ loggedOut: true });
    expect(deleteMany).toHaveBeenCalledWith({
      where: { tokenHash: hashToken(token) },
    });
  });

  it('is idempotent when no token is provided', async () => {
    const deleteMany = vi.fn();
    const auth = new AuthService({ session: { deleteMany } } as never);

    await expect(auth.logout('')).resolves.toEqual({ loggedOut: true });
    expect(deleteMany).not.toHaveBeenCalled();
  });
});
