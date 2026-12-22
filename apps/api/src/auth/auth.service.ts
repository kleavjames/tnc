import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { AccessRole } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  SESSION_TTL_MS,
  createSessionToken,
  hashToken,
  verifyPassword,
} from './password.js';

export type AuthUser = {
  id: string;
  username: string;
  role: AccessRole;
  memberId: string | null;
  name: string | null;
  /** Church branch of the linked member. Null only for a superadmin without a member. */
  branchId: string | null;
};

export type AuthSession = {
  user: AuthUser;
  expiresAt: Date;
};

const userInclude = {
  member: { select: { firstName: true, lastName: true, branchId: true } },
} as const;

type UserRow = {
  id: string;
  username: string;
  role: AccessRole;
  memberId: string | null;
  member: { firstName: string; lastName: string; branchId: string } | null;
};

export function toAuthUser(user: UserRow): AuthUser {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    memberId: user.memberId,
    name: user.member
      ? `${user.member.firstName} ${user.member.lastName}`
      : null,
    branchId: user.member?.branchId ?? null,
  };
}

/** Throws when this user may not use the admin portal. */
export function requireAdminPortalAccess(user: UserRow): void {
  if (user.role === 'member') {
    throw new ForbiddenException(
      'Member accounts sign in through the mobile app',
    );
  }
  if (user.role !== 'superadmin' && !user.member) {
    throw new ForbiddenException(
      'This account is not linked to a member. Ask an admin to link it.',
    );
  }
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(username: string, password: string): Promise<{
    token: string;
    expiresAt: string;
    user: AuthUser;
  }> {
    const user = username
      ? await this.prisma.user.findUnique({
          where: { username },
          include: userInclude,
        })
      : null;
    const valid =
      user !== null && password.length > 0
        ? await verifyPassword(password, user.passwordHash)
        : false;

    if (!user || !valid) {
      throw new UnauthorizedException('Invalid username or password');
    }
    requireAdminPortalAccess(user);

    const { token, tokenHash } = createSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.prisma.session.create({
      data: { tokenHash, userId: user.id, expiresAt },
    });

    return {
      token,
      expiresAt: expiresAt.toISOString(),
      user: toAuthUser(user),
    };
  }

  async requireSession(token: string): Promise<AuthSession> {
    if (!token) {
      throw new UnauthorizedException();
    }

    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: { include: userInclude } },
    });
    if (!session) {
      throw new UnauthorizedException();
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await this.prisma.session.delete({ where: { id: session.id } });
      throw new UnauthorizedException();
    }

    const user = toAuthUser(session.user);
    if (
      user.role === 'member' ||
      (user.role !== 'superadmin' && !user.branchId)
    ) {
      throw new UnauthorizedException();
    }

    return {
      user,
      expiresAt: session.expiresAt,
    };
  }

  async logout(token: string): Promise<{ loggedOut: true }> {
    if (!token) {
      return { loggedOut: true };
    }
    await this.prisma.session.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
    return { loggedOut: true };
  }
}
