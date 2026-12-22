import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { parseMemberId, parseSearch } from './bndc.input.js';

export const BNDC_SLOT_TOTAL = 50;
const RESULT_LIMIT = 8;

const contains = (search: string) =>
  ({ contains: search, mode: 'insensitive' }) as const;

const registrationSelect = {
  id: true,
  createdAt: true,
  member: {
    select: {
      id: true,
      membershipId: true,
      firstName: true,
      lastName: true,
      mobileNumber: true,
      email: true,
      branch: { select: { id: true, name: true, branch: true } },
    },
  },
} as const;

const availableSelect = {
  id: true,
  firstName: true,
  lastName: true,
  membershipId: true,
} as const;

export type BndcRegistrationView = {
  id: string;
  memberId: string;
  membershipId: string | null;
  firstName: string;
  lastName: string;
  mobileNumber: string;
  email: string | null;
  branch: { id: string; name: string; branch: string };
  confirmedAt: string;
};

export type BndcAvailableMember = {
  id: string;
  firstName: string;
  lastName: string;
  membershipId: string | null;
};

export type BndcSlots = {
  total: number;
  confirmed: number;
  remaining: number;
};

@Injectable()
export class BndcService {
  constructor(private readonly prisma: PrismaService) {}

  async list(scope?: string): Promise<BndcRegistrationView[]> {
    const rows = await this.prisma.bndcRegistration.findMany({
      where: scope ? { member: { branchId: scope } } : undefined,
      select: registrationSelect,
      orderBy: [
        { member: { lastName: 'asc' } },
        { member: { firstName: 'asc' } },
      ],
    });
    return rows.map(toRegistration);
  }

  async availableMembers(
    scope: string | undefined,
    search?: unknown,
  ): Promise<BndcAvailableMember[]> {
    const text = parseSearch(search);
    if (!text) {
      return [];
    }

    return this.prisma.member.findMany({
      where: { ...availableWhere(text), ...(scope ? { branchId: scope } : {}) },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      take: RESULT_LIMIT,
      select: availableSelect,
    });
  }

  async confirm(
    scope: string | undefined,
    body: unknown,
  ): Promise<BndcRegistrationView> {
    const memberId = parseMemberId(body);
    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
      select: { id: true, status: true, branchId: true },
    });
    if (!member || (scope && member.branchId !== scope)) {
      throw new NotFoundException('Member not found');
    }
    if (member.status !== 'approved') {
      throw new BadRequestException('Only approved members can join BNDC');
    }

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const confirmed = await tx.bndcRegistration.count();
        if (confirmed >= BNDC_SLOT_TOTAL) {
          throw new ConflictException('BNDC is fully booked');
        }
        return tx.bndcRegistration.create({
          data: { memberId },
          select: registrationSelect,
        });
      });
      return toRegistration(created);
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      if (prismaCode(error) === 'P2002') {
        throw new ConflictException('This member is already confirmed for BNDC');
      }
      throw error;
    }
  }

  async remove(
    scope: string | undefined,
    memberId: string,
  ): Promise<{ deleted: true }> {
    if (scope) {
      const member = await this.prisma.member.findUnique({
        where: { id: memberId },
        select: { branchId: true },
      });
      if (member?.branchId !== scope) {
        throw new NotFoundException('This member is not confirmed for BNDC');
      }
    }
    try {
      await this.prisma.bndcRegistration.delete({ where: { memberId } });
    } catch (error) {
      if (prismaCode(error) === 'P2025') {
        throw new NotFoundException('This member is not confirmed for BNDC');
      }
      throw error;
    }
    return { deleted: true };
  }

  async slots(): Promise<BndcSlots> {
    const confirmed = await this.prisma.bndcRegistration.count();
    return {
      total: BNDC_SLOT_TOTAL,
      confirmed,
      remaining: Math.max(0, BNDC_SLOT_TOTAL - confirmed),
    };
  }
}

function availableWhere(search: string): Prisma.MemberWhereInput {
  const match = contains(search);
  return {
    status: 'approved',
    bndcRegistration: null,
    OR: [
      { firstName: match },
      { lastName: match },
      { email: match },
      { mobileNumber: match },
      { membershipId: match },
    ],
  };
}

function toRegistration(row: {
  id: string;
  createdAt: Date;
  member: {
    id: string;
    membershipId: string | null;
    firstName: string;
    lastName: string;
    mobileNumber: string;
    email: string | null;
    branch: { id: string; name: string; branch: string };
  };
}): BndcRegistrationView {
  return {
    id: row.id,
    memberId: row.member.id,
    membershipId: row.member.membershipId,
    firstName: row.member.firstName,
    lastName: row.member.lastName,
    mobileNumber: row.member.mobileNumber,
    email: row.member.email,
    branch: row.member.branch,
    confirmedAt: row.createdAt.toISOString(),
  };
}

function prismaCode(error: unknown): string | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  ) {
    return error.code;
  }
  return null;
}
