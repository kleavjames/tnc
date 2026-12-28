import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  displayedDates,
  meetingsPerMonth,
  weekIndex,
  type DgroupFrequency,
} from './dgroup-frequency.js';
import {
  parseAttendance,
  parseLeaderId,
  parseMeetingCreate,
  parseMeetingId,
  parseMeetingUpdate,
  parseMemberId,
  parseSearch,
} from './dgroup.input.js';

const RESULT_LIMIT = 8;

const meetingWriteSelect = {
  id: true,
  name: true,
  description: true,
  days: true,
  time: true,
  frequency: true,
} as const;

const leaderMeetingSelect = {
  id: true,
  name: true,
  days: true,
  time: true,
  leader: { select: { firstName: true, lastName: true } },
} as const;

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

const rosterLeaderSelect = {
  ...rosterPersonSelect,
  branch: { select: { id: true, branch: true } },
} as const;

const contains = (search: string) =>
  ({ contains: search, mode: 'insensitive' }) as const;

function formatDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** First and last calendar day of the 1–7 month slice that contains `date`. */
function weekRange(date: string): { start: Date; end: Date } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) {
    throw new BadRequestException('date must be YYYY-MM-DD');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const startDay = Math.floor((day - 1) / 7) * 7 + 1;
  return {
    start: new Date(Date.UTC(year, month - 1, startDay)),
    end: new Date(Date.UTC(year, month - 1, Math.min(startDay + 6, last))),
  };
}

/** Member filter for a branch scope. `undefined` matches every branch. */
function inBranch(scope: string | undefined): Prisma.MemberWhereInput {
  return scope ? { branchId: scope } : {};
}

/** Approved people who attend nothing and have no pending invite. */
function availableWhere(
  search?: string,
  scope?: string,
): Prisma.MemberWhereInput {
  const where: Prisma.MemberWhereInput = {
    status: 'approved',
    dgroupMeetingId: null,
    dgroupInvitations: { none: { status: 'pending' } },
    ...inBranch(scope),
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

  async createMeeting(scope: string | undefined, body: unknown) {
    const data = parseMeetingCreate(body);
    const leader = await this.prisma.member.findUnique({
      where: { id: data.leaderId },
      select: { id: true },
    });
    if (!leader || !(await this.inScope(leader.id, scope))) {
      throw new NotFoundException('Member not found');
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.member.update({
        where: { id: leader.id },
        data: { isDgroupLeader: true },
      });
      return tx.dgroupMeeting.create({
        data: {
          name: data.name,
          description: data.description,
          days: data.days,
          time: data.time,
          frequency: data.frequency ?? 'weekly',
          leaderId: leader.id,
        },
        select: meetingWriteSelect,
      });
    });
  }

  async updateMeeting(
    scope: string | undefined,
    meetingId: string,
    body: unknown,
  ) {
    const data = parseMeetingUpdate(body);
    await this.requireMeeting(meetingId, scope);
    return this.prisma.dgroupMeeting.update({
      where: { id: meetingId },
      data: {
        name: data.name,
        description: data.description,
        days: data.days,
        time: data.time,
        frequency: data.frequency,
      },
      select: meetingWriteSelect,
    });
  }

  async listRosters(scope?: string) {
    const meetings = await this.prisma.dgroupMeeting.findMany({
      where: scope ? { leader: { branchId: scope } } : undefined,
      orderBy: [{ leader: { lastName: 'asc' } }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        description: true,
        days: true,
        time: true,
        frequency: true,
        leader: { select: rosterLeaderSelect },
        members: {
          orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
          select: rosterPersonSelect,
        },
        attendances: {
          orderBy: { date: 'asc' },
          select: { memberId: true, date: true },
        },
      },
    });

    return meetings.map((meeting) => {
      const dates = new Map<string, string[]>();
      for (const row of meeting.attendances) {
        const list = dates.get(row.memberId) ?? [];
        list.push(formatDate(row.date));
        dates.set(row.memberId, list);
      }
      const withDates = <T extends { id: string }>(person: T) => ({
        ...person,
        attendedDates: displayedDates(
          dates.get(person.id) ?? [],
          meeting.frequency,
        ),
      });
      const { branch, ...leader } = meeting.leader;
      return {
        id: meeting.id,
        name: meeting.name,
        description: meeting.description,
        days: meeting.days,
        time: meeting.time,
        frequency: meeting.frequency,
        branch,
        leader: withDates(leader),
        members: meeting.members.map(withDates),
      };
    });
  }

  async setAttendance(
    scope: string | undefined,
    meetingId: string,
    body: unknown,
  ) {
    const { memberId, date, attended } = parseAttendance(body);
    const { start, end } = weekRange(date);
    const meeting = await this.prisma.dgroupMeeting.findUnique({
      where: { id: meetingId },
      select: { id: true, leaderId: true, frequency: true },
    });
    if (!meeting || !(await this.inScope(meeting.leaderId, scope))) {
      throw new NotFoundException('Meeting not found');
    }
    if (meeting.leaderId !== memberId) {
      const member = await this.prisma.member.findFirst({
        where: { id: memberId, dgroupMeetingId: meeting.id },
        select: { id: true },
      });
      if (!member) {
        throw new NotFoundException('Member not found');
      }
    }
    const perMonth = meetingsPerMonth(meeting.frequency);
    if (perMonth !== null) {
      if (weekIndex(start.getUTCDate()) >= perMonth) {
        throw new BadRequestException(
          'This dgroup changed how often it meets. Refresh the page and try again.',
        );
      }
      await this.settleMonth(meeting.id, memberId, start, meeting.frequency);
    }
    if (attended) {
      await this.prisma.dgroupAttendance.upsert({
        where: {
          meetingId_memberId_date: {
            meetingId: meeting.id,
            memberId,
            date: start,
          },
        },
        create: { meetingId: meeting.id, memberId, date: start },
        update: {},
      });
    } else {
      await this.prisma.dgroupAttendance.deleteMany({
        where: {
          meetingId: meeting.id,
          memberId,
          date: { gte: start, lte: end },
        },
      });
    }
    return { attended };
  }

  /**
   * Rewrites one person's month to the boxes on screen, so the next change
   * touches only its own box. Does nothing unless a later week is stored.
   */
  private async settleMonth(
    meetingId: string,
    memberId: string,
    date: Date,
    frequency: DgroupFrequency,
  ) {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const inMonth = {
      meetingId,
      memberId,
      date: {
        gte: new Date(Date.UTC(year, month, 1)),
        lt: new Date(Date.UTC(year, month + 1, 1)),
      },
    };
    const perMonth = meetingsPerMonth(frequency);
    const rows = await this.prisma.dgroupAttendance.findMany({
      where: inMonth,
      select: { date: true },
    });
    if (
      perMonth === null ||
      rows.every((row) => weekIndex(row.date.getUTCDate()) < perMonth)
    ) {
      return;
    }
    const boxes = displayedDates(
      rows.map((row) => formatDate(row.date)),
      frequency,
    ).map((day) => new Date(`${day}T00:00:00.000Z`));
    await this.prisma.$transaction([
      this.prisma.dgroupAttendance.createMany({
        data: boxes.map((day) => ({ meetingId, memberId, date: day })),
        skipDuplicates: true,
      }),
      this.prisma.dgroupAttendance.deleteMany({
        where: { ...inMonth, date: { ...inMonth.date, notIn: boxes } },
      }),
    ]);
  }

  /** The one meeting this person attends, with its leader and members. */
  async attendedMeeting(scope: string | undefined, memberId: unknown) {
    const id = parseLeaderId(memberId);
    if (!id) {
      throw new NotFoundException('Member not found');
    }
    if (!(await this.inScope(id, scope))) {
      throw new NotFoundException('Member not found');
    }
    const member = await this.prisma.member.findUnique({
      where: { id },
      select: {
        dgroupMeeting: {
          select: {
            id: true,
            name: true,
            description: true,
            days: true,
            time: true,
            frequency: true,
            leader: { select: attendeeSelect },
            members: {
              orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
              select: attendeeSelect,
            },
          },
        },
      },
    });
    if (!member) {
      throw new NotFoundException('Member not found');
    }
    return member.dgroupMeeting;
  }

  listMeetings(scope: string | undefined, leaderId?: unknown) {
    const leader = parseLeaderId(leaderId);
    const branch = scope ? { leader: { branchId: scope } } : {};
    if (!leader) {
      return this.prisma.dgroupMeeting.findMany({
        where: scope ? branch : undefined,
        orderBy: { name: 'asc' },
        select: { id: true, name: true, days: true, time: true },
      });
    }

    return this.prisma.dgroupMeeting.findMany({
      where: { leaderId: leader, ...branch },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        days: true,
        time: true,
        frequency: true,
        members: {
          orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
          select: { ...attendeeSelect, isDgroupLeader: true },
        },
        invitations: {
          where: { status: 'pending' },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            member: { select: attendeeSelect },
          },
        },
      },
    });
  }

  /**
   * Every meeting led by an approved dgroup leader. Admin directory.
   * `branchId` only applies to viewers who are not limited to a branch.
   */
  listLeaderMeetings(scope?: string, branchId?: unknown) {
    return this.prisma.dgroupMeeting.findMany({
      where: {
        leader: {
          isDgroupLeader: true,
          status: 'approved',
          ...inBranch(scope ?? parseSearch(branchId)),
        },
      },
      orderBy: [{ leader: { lastName: 'asc' } }, { name: 'asc' }],
      select: leaderMeetingSelect,
    });
  }

  /** Meetings whose leader is an approved dgroup leader. Public registration search. */
  async searchLeaderMeetings(search?: unknown, branchId?: unknown) {
    const text = parseSearch(search);
    if (!text) {
      return [];
    }
    const match = contains(text);
    return this.prisma.dgroupMeeting.findMany({
      where: {
        leader: {
          isDgroupLeader: true,
          status: 'approved',
          OR: [{ firstName: match }, { lastName: match }],
          ...inBranch(parseSearch(branchId)),
        },
      },
      orderBy: [{ leader: { lastName: 'asc' } }, { name: 'asc' }],
      take: RESULT_LIMIT,
      select: leaderMeetingSelect,
    });
  }

  /** One approved leader's meetings. Public, so an unknown leader is just empty. */
  meetingsOfLeader(leaderId: string) {
    return this.prisma.dgroupMeeting.findMany({
      where: {
        leader: { id: leaderId, isDgroupLeader: true, status: 'approved' },
      },
      orderBy: { name: 'asc' },
      select: leaderMeetingSelect,
    });
  }

  async availableMembers(
    scope: string | undefined,
    search?: unknown,
    meetingId?: unknown,
  ) {
    const text = parseSearch(search);
    if (!text) {
      return [];
    }

    const where = availableWhere(text, scope);
    const id = typeof meetingId === 'string' ? meetingId.trim() : '';
    if (id) {
      const meeting = await this.requireMeeting(id, scope);
      where.id = { not: meeting.leaderId };
    }

    return this.prisma.member.findMany({
      where,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      take: RESULT_LIMIT,
      select: attendeeSelect,
    });
  }

  /** Admin add. Sets the meeting immediately and does not create an invitation. */
  async assign(scope: string | undefined, meetingId: string, body: unknown) {
    const memberId = parseMemberId(body);
    const meeting = await this.requireMeeting(meetingId, scope);
    const member = await this.requireAvailable(
      memberId,
      meeting.leaderId,
      scope,
    );
    const updated = await this.prisma.member.updateMany({
      where: { id: memberId, ...availableWhere(undefined, scope) },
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

  /** Moves an approved member from this meeting to another. Attendance history stays. */
  async moveMember(
    scope: string | undefined,
    meetingId: string,
    memberId: string,
    body: unknown,
  ) {
    const targetId = parseMeetingId(body);
    if (targetId === meetingId) {
      throw new BadRequestException('Choose a different dgroup meeting.');
    }
    if (scope) {
      await this.requireMeeting(meetingId, scope);
    }
    const target = await this.requireMeeting(targetId, scope);
    if (target.leaderId === memberId) {
      throw new ConflictException(
        'The leader is already part of this meeting.',
      );
    }
    const updated = await this.prisma.member.updateMany({
      where: {
        id: memberId,
        dgroupMeetingId: meetingId,
        status: 'approved',
      },
      data: { dgroupMeetingId: target.id },
    });
    if (updated.count !== 1) {
      throw new NotFoundException('This member is not in this meeting.');
    }
    return { moved: true };
  }

  /** Admin remove. Clears the meeting assignment and does not delete the member. */
  async unassign(
    scope: string | undefined,
    meetingId: string,
    memberId: string,
  ) {
    await this.requireMeeting(meetingId, scope);
    const updated = await this.prisma.member.updateMany({
      where: { id: memberId, dgroupMeetingId: meetingId },
      data: { dgroupMeetingId: null },
    });
    if (updated.count !== 1) {
      throw new NotFoundException('This member is not in this meeting.');
    }
    return { removed: true };
  }

  /** Deletes a meeting only when nobody is assigned to it. */
  async deleteMeeting(scope: string | undefined, meetingId: string) {
    await this.requireMeeting(meetingId, scope);
    const deleted = await this.prisma.dgroupMeeting.deleteMany({
      where: { id: meetingId, members: { none: {} } },
    });
    if (deleted.count !== 1) {
      throw new ConflictException(
        'This meeting still has members. Remove them before deleting it.',
      );
    }
    return { deleted: true };
  }

  /** Pending registration asks to join. Approval later accepts and assigns. */
  async requestPending(
    scope: string | undefined,
    meetingId: string,
    body: unknown,
  ) {
    const memberId = parseMemberId(body);
    const meeting = await this.requireLedMeeting(meetingId, scope);
    if (!(await this.inScope(memberId, scope))) {
      throw new NotFoundException('Member not found');
    }
    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
      select: {
        id: true,
        status: true,
        dgroupMeetingId: true,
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
    if (member.status !== 'pending') {
      throw new ConflictException(
        'Only a pending registration can request a dgroup.',
      );
    }
    if (member.dgroupMeetingId) {
      throw new ConflictException(
        'This member already belongs to a dgroup meeting.',
      );
    }
    if (member.dgroupInvitations.length > 0) {
      throw new ConflictException(
        'This member already has a pending dgroup invitation.',
      );
    }
    return this.prisma.dgroupInvitation.create({
      data: { meetingId: meeting.id, memberId, status: 'pending' },
      select: { id: true, meetingId: true, memberId: true, status: true },
    });
  }

  async invite(scope: string | undefined, meetingId: string, body: unknown) {
    const memberId = parseMemberId(body);
    const meeting = await this.requireMeeting(meetingId, scope);
    await this.requireAvailable(memberId, meeting.leaderId, scope);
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

  accept(scope: string | undefined, invitationId: string) {
    return this.prisma.$transaction(async (tx) => {
      const invitation = await this.requirePending(tx, invitationId, scope);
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

  reject(scope: string | undefined, invitationId: string) {
    return this.prisma.$transaction(async (tx) => {
      const invitation = await this.requirePending(tx, invitationId, scope);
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

  private async requireLedMeeting(meetingId: string, scope?: string) {
    const meeting = await this.prisma.dgroupMeeting.findUnique({
      where: { id: meetingId },
      select: {
        id: true,
        leader: { select: { isDgroupLeader: true, status: true } },
      },
    });
    if (
      !meeting ||
      !meeting.leader.isDgroupLeader ||
      meeting.leader.status !== 'approved' ||
      (scope && !(await this.meetingInScope(this.prisma, meeting.id, scope)))
    ) {
      throw new BadRequestException('This dgroup meeting cannot be joined.');
    }
    return meeting;
  }

  /** 404 when the meeting is missing or its leader is outside `scope`. */
  private async requireMeeting(meetingId: string, scope?: string) {
    const meeting = await this.prisma.dgroupMeeting.findUnique({
      where: { id: meetingId },
      select: { id: true, leaderId: true },
    });
    if (!meeting || !(await this.inScope(meeting.leaderId, scope))) {
      throw new NotFoundException('Dgroup meeting not found');
    }
    return meeting;
  }

  /** Whether the member belongs to `scope`. Always true without a scope. */
  private async inScope(memberId: string, scope?: string): Promise<boolean> {
    if (!scope) {
      return true;
    }
    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
      select: { branchId: true },
    });
    return member?.branchId === scope;
  }

  private async requireAvailable(
    memberId: string,
    leaderId: string,
    scope?: string,
  ) {
    if (!(await this.inScope(memberId, scope))) {
      throw new NotFoundException('Member not found');
    }
    const member = await this.prisma.member.findUnique({
      where: { id: memberId },
      select: {
        ...attendeeSelect,
        status: true,
        dgroupMeetingId: true,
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
    if (member.status !== 'approved') {
      throw new ConflictException(
        'Only an approved member can join a dgroup meeting.',
      );
    }
    if (member.dgroupMeetingId) {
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
    scope?: string,
  ) {
    const invitation = await tx.dgroupInvitation.findUnique({
      where: { id: invitationId },
      select: { id: true, meetingId: true, memberId: true, status: true },
    });
    if (
      !invitation ||
      (scope && !(await this.meetingInScope(tx, invitation.meetingId, scope)))
    ) {
      throw new NotFoundException('Dgroup invitation not found');
    }
    if (invitation.status !== 'pending') {
      throw new ConflictException('This invitation is no longer pending.');
    }
    return invitation;
  }

  private async meetingInScope(
    tx: Prisma.TransactionClient,
    meetingId: string,
    scope: string,
  ): Promise<boolean> {
    const meeting = await tx.dgroupMeeting.findUnique({
      where: { id: meetingId },
      select: { leader: { select: { branchId: true } } },
    });
    return meeting?.leader.branchId === scope;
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
