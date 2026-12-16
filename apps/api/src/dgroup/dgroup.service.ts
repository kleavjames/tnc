import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  parseLeaderId,
  parseMeetingCreate,
  parseMemberId,
  parseSearch,
} from './dgroup.input.js';

const RESULT_LIMIT = 8;

const attendeeSelect = {
  id: true,
  firstName: true,
  lastName: true,
  membershipId: true,
} as const;

const rosterPersonSelect = {
  id: true,
  firstName: true,
  lastName: true,
} as const;

const contains = (search: string) =>
  ({ contains: search, mode: 'insensitive' }) as const;

/** Official or dgroup-only people who attend nothing, lead nothing, and have no pending invite. */
function availableWhere(search?: string): Prisma.MemberWhereInput {
  const where: Prisma.MemberWhereInput = {
    status: { in: ['approved', 'none'] },
    dgroupMeetingId: null,
    dgroupMeetings: { none: {} },
    dgroupInvitations: { none: { status: 'pending' } },
  };
  if (!search) {
    return where;
  }
  const match = contains(search);
  return {
    ...where,
    OR: [
      { firstName: match },
      { lastName: match },
      { email: match },
      { mobileNumber: match },
      { membershipId: match },
    ],
  };
}

@Injectable()
export class DgroupService {
  constructor(private readonly prisma: PrismaService) {}

  async createMeeting(body: unknown) {
    const data = parseMeetingCreate(body);
    const leader = await this.prisma.member.findUnique({
      where: { id: data.leaderId },
      select: { id: true, isDgroupLeader: true },
    });
    if (!leader) {
      throw new NotFoundException('Member not found');
    }
    if (!leader.isDgroupLeader) {
      throw new BadRequestException(
        'Only a dgroup leader can create a meeting.',
      );
    }
    return this.prisma.dgroupMeeting.create({
      data: {
        name: data.name,
        description: data.description,
        days: data.days,
        time: data.time,
        leaderId: leader.id,
      },
      select: {
        id: true,
        name: true,
        description: true,
        days: true,
        time: true,
      },
    });
  }

  listRosters() {
    return this.prisma.dgroupMeeting.findMany({
      orderBy: [{ leader: { lastName: 'asc' } }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        days: true,
        time: true,
        leader: { select: rosterPersonSelect },
        members: {
          orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
          select: rosterPersonSelect,
        },
      },
    });
  }

  listMeetings(leaderId?: unknown) {
    const leader = parseLeaderId(leaderId);
    if (!leader) {
      return this.prisma.dgroupMeeting.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, days: true, time: true },
      });
    }

    return this.prisma.dgroupMeeting.findMany({
      where: { leaderId: leader },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        days: true,
        time: true,
        members: {
          orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
          select: attendeeSelect,
        },
      },
    });
  }

  async availableMembers(search?: unknown) {
    const text = parseSearch(search);
    if (!text) {
      return [];
    }

    return this.prisma.member.findMany({
      where: availableWhere(text),
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      take: RESULT_LIMIT,
      select: attendeeSelect,
    });
  }

  /** Admin add. Sets the meeting immediately and does not create an invitation. */
  async assign(meetingId: string, body: unknown) {
    const memberId = parseMemberId(body);
    const meeting = await this.requireMeeting(meetingId);
    const member = await this.requireAvailable(memberId, meeting.leaderId);
    const updated = await this.prisma.member.updateMany({
      where: { id: memberId, ...availableWhere() },
      data: { dgroupMeetingId: meetingId },
    });
    if (updated.count !== 1) {
      throw new ConflictException(
        'This member cannot be added to a dgroup meeting.',
      );
    }
    return {
      id: member.id,
      firstName: member.firstName,
      lastName: member.lastName,
      membershipId: member.membershipId,
    };
  }

  /** Admin remove. Clears the meeting assignment and does not delete the member. */
  async unassign(meetingId: string, memberId: string) {
    await this.requireMeeting(meetingId);
    const updated = await this.prisma.member.updateMany({
      where: { id: memberId, dgroupMeetingId: meetingId },
      data: { dgroupMeetingId: null },
    });
    if (updated.count !== 1) {
      throw new NotFoundException('This member is not in this meeting.');
    }
    return { removed: true };
  }

  async invite(meetingId: string, body: unknown) {
    const memberId = parseMemberId(body);
    const meeting = await this.requireMeeting(meetingId);
    await this.requireAvailable(memberId, meeting.leaderId);
    try {
      return await this.prisma.dgroupInvitation.create({
        data: { meetingId, memberId, status: 'pending' },
        select: {
          id: true,
          meetingId: true,
          memberId: true,
          status: true,
        },
      });
    } catch (error) {
      if (prismaCode(error) === 'P2002') {
        throw new ConflictException(
          'This member already has a pending dgroup invitation.',
        );
      }
      throw error;
    }
  }

  accept(invitationId: string) {
    return this.prisma.$transaction(async (tx) => {
      const invitation = await this.requirePending(tx, invitationId);
      const member = await tx.member.findUnique({
        where: { id: invitation.memberId },
        select: { dgroupMeetingId: true },
      });
      if (!member) {
        throw new NotFoundException('Member not found');
      }
      if (member.dgroupMeetingId) {
        throw new ConflictException(
          'This member already belongs to a dgroup meeting.',
        );
      }

      const updated = await tx.dgroupInvitation.updateMany({
        where: { id: invitationId, status: 'pending' },
        data: { status: 'accepted' },
      });
      if (updated.count !== 1) {
        throw new ConflictException('This invitation is no longer pending.');
      }
      const assigned = await tx.member.updateMany({
        where: { id: invitation.memberId, dgroupMeetingId: null },
        data: { dgroupMeetingId: invitation.meetingId },
      });
      if (assigned.count !== 1) {
        throw new ConflictException(
          'This member already belongs to a dgroup meeting.',
        );
      }
      return { ...invitation, status: 'accepted' as const };
    });
  }

  reject(invitationId: string) {
    return this.prisma.$transaction(async (tx) => {
      const invitation = await this.requirePending(tx, invitationId);
      const updated = await tx.dgroupInvitation.updateMany({
        where: { id: invitationId, status: 'pending' },
        data: { status: 'rejected' },
      });
      if (updated.count !== 1) {
        throw new ConflictException('This invitation is no longer pending.');
      }
      return { ...invitation, status: 'rejected' as const };
    });
  }

  private async requireMeeting(meetingId: string) {
    const meeting = await this.prisma.dgroupMeeting.findUnique({
      where: { id: meetingId },
      select: { id: true, leaderId: true },
    });
    if (!meeting) {
      throw new NotFoundException('Dgroup meeting not found');
    }
    return meeting;
  }

  private async requireAvailable(memberId: string, leaderId: string) {
    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
      select: {
        ...attendeeSelect,
        status: true,
        dgroupMeetingId: true,
        dgroupMeetings: { select: { id: true }, take: 1 },
        dgroupInvitations: {
          where: { status: 'pending' },
          select: { id: true },
          take: 1,
        },
      },
    });
    if (!member) {
      throw new NotFoundException('Member not found');
    }
    if (member.id === leaderId) {
      throw new ConflictException(
        'The leader is already part of this meeting.',
      );
    }
    if (member.status !== 'approved' && member.status !== 'none') {
      throw new ConflictException(
        'Only an approved or dgroup-only member can join a dgroup meeting.',
      );
    }
    if (member.dgroupMeetingId || member.dgroupMeetings.length > 0) {
      throw new ConflictException(
        'This member already belongs to a dgroup meeting.',
      );
    }
    if (member.dgroupInvitations.length > 0) {
      throw new ConflictException(
        'This member already has a pending dgroup invitation.',
      );
    }
    return member;
  }

  private async requirePending(
    tx: Prisma.TransactionClient,
    invitationId: string,
  ) {
    const invitation = await tx.dgroupInvitation.findUnique({
      where: { id: invitationId },
      select: { id: true, meetingId: true, memberId: true, status: true },
    });
    if (!invitation) {
      throw new NotFoundException('Dgroup invitation not found');
    }
    if (invitation.status !== 'pending') {
      throw new ConflictException('This invitation is no longer pending.');
    }
    return invitation;
  }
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
