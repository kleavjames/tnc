import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { AccessRole } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/auth.service.js';
import { hashPassword, verifyPassword } from '../auth/password.js';

export const ACCESS_ROLES = [
  'superadmin',
  'admin',
  'coordinator',
  'finance',
  'manager',
  'member',
] as const satisfies readonly AccessRole[];

const MIN_PASSWORD_LENGTH = 8;

const accountSelect = {
  id: true,
  username: true,
  role: true,
  createdAt: true,
  member: {
    select: { id: true, firstName: true, lastName: true, membershipId: true },
  },
} as const;

type AccountRow = {
  id: string;
  username: string;
  role: AccessRole;
  createdAt: Date;
  member: {
    id: string;
    firstName: string;
    lastName: string;
    membershipId: string | null;
  } | null;
};

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(scope: string | undefined) {
    const users = await this.prisma.user.findMany({
      where: scope ? { member: { branchId: scope } } : undefined,
      select: accountSelect,
      orderBy: { createdAt: 'asc' },
    });
    return users.map(toAccount);
  }

  async create(actor: AuthUser, scope: string | undefined, body: unknown) {
    const input = record(body);
    const memberId = requiredString(input.memberId, 'memberId');
    const role = parseRole(input.role);
    requireCanAssign(actor, role);

    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
      select: {
        membershipId: true,
        branchId: true,
        user: { select: { id: true } },
      },
    });
    if (!member || (scope && member.branchId !== scope)) {
      throw new NotFoundException('Member not found');
    }
    if (!member.membershipId) {
      throw new BadRequestException(
        'Member needs a membership ID before an account can be created',
      );
    }
    if (member.user) {
      throw new ConflictException('Member already has an account');
    }

    try {
      const user = await this.prisma.user.create({
        data: {
          username: member.membershipId,
          passwordHash: await hashPassword(member.membershipId),
          role,
          memberId,
        },
        select: accountSelect,
      });
      return toAccount(user);
    } catch (error) {
      throw mapUnique(error);
    }
  }

  async update(
    actor: AuthUser,
    scope: string | undefined,
    id: string,
    body: unknown,
  ) {
    const input = record(body);
    const role = input.role === undefined ? undefined : parseRole(input.role);
    const password =
      input.password === undefined ? undefined : parsePassword(input.password);
    if (role === undefined && password === undefined) {
      throw new BadRequestException('Nothing to update');
    }

    const target = await this.requireAccount(id, scope);
    requireCanManage(actor, target.role);
    if (role !== undefined) {
      if (target.id === actor.id && role !== target.role) {
        throw new BadRequestException('You cannot change your own role');
      }
      requireCanAssign(actor, role);
    }

    const [user] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: {
          ...(role !== undefined ? { role } : {}),
          ...(password !== undefined
            ? { passwordHash: await hashPassword(password) }
            : {}),
        },
        select: accountSelect,
      }),
      this.prisma.session.deleteMany({ where: { userId: id } }),
    ]);
    return toAccount(user);
  }

  async remove(actor: AuthUser, scope: string | undefined, id: string) {
    if (id === actor.id) {
      throw new BadRequestException('You cannot delete your own account');
    }
    const target = await this.requireAccount(id, scope);
    requireCanManage(actor, target.role);
    await this.prisma.user.delete({ where: { id } });
    return { deleted: true };
  }

  async updateMe(actor: AuthUser, body: unknown) {
    const input = record(body);
    const currentPassword =
      typeof input.currentPassword === 'string' ? input.currentPassword : '';
    const username =
      input.username === undefined
        ? undefined
        : requiredString(input.username, 'username');
    const newPassword =
      input.newPassword === undefined
        ? undefined
        : parsePassword(input.newPassword);
    if (username === undefined && newPassword === undefined) {
      throw new BadRequestException('Nothing to update');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: actor.id },
      select: { passwordHash: true },
    });
    if (
      !user ||
      !currentPassword ||
      !(await verifyPassword(currentPassword, user.passwordHash))
    ) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    try {
      const updated = await this.prisma.user.update({
        where: { id: actor.id },
        data: {
          ...(username !== undefined ? { username } : {}),
          ...(newPassword !== undefined
            ? { passwordHash: await hashPassword(newPassword) }
            : {}),
        },
        select: accountSelect,
      });
      return toAccount(updated);
    } catch (error) {
      throw mapUnique(error);
    }
  }

  private async requireAccount(id: string, scope: string | undefined) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, member: { select: { branchId: true } } },
    });
    if (!user || (scope && user.member?.branchId !== scope)) {
      throw new NotFoundException('Account not found');
    }
    return user;
  }
}

function toAccount(user: AccountRow) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    member: user.member
      ? {
          id: user.member.id,
          name: `${user.member.firstName} ${user.member.lastName}`,
          membershipId: user.member.membershipId,
        }
      : null,
  };
}

/** Only a superadmin can grant superadmin. */
function requireCanAssign(actor: AuthUser, role: AccessRole) {
  if (role === 'superadmin' && actor.role !== 'superadmin') {
    throw new ForbiddenException('Only a superadmin can grant superadmin');
  }
}

/** Only a superadmin can change or delete a superadmin account. */
function requireCanManage(actor: AuthUser, targetRole: AccessRole) {
  if (targetRole === 'superadmin' && actor.role !== 'superadmin') {
    throw new ForbiddenException('Only a superadmin can manage this account');
  }
}

function record(body: unknown): Record<string, unknown> {
  return body && typeof body === 'object'
    ? (body as Record<string, unknown>)
    : {};
}

function requiredString(value: unknown, field: string): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) {
    throw new BadRequestException(`${field} is required`);
  }
  return text;
}

function parseRole(value: unknown): AccessRole {
  if (
    typeof value !== 'string' ||
    !(ACCESS_ROLES as readonly string[]).includes(value)
  ) {
    throw new BadRequestException('role is invalid');
  }
  return value as AccessRole;
}

function parsePassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < MIN_PASSWORD_LENGTH) {
    throw new BadRequestException(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }
  return value;
}

function mapUnique(error: unknown): unknown {
  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    error.code === 'P2002'
  ) {
    return new ConflictException('Username is already taken');
  }
  return error;
}
