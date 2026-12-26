import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createSessionToken, hashToken } from '../auth/password.js';
import {
  displayedDates,
  type DgroupFrequency,
} from '../dgroup/dgroup-frequency.js';
import { DgroupService } from '../dgroup/dgroup.service.js';
import { parseMeetingUpdate } from '../dgroup/dgroup.input.js';
import { GlcService } from '../glc/glc.service.js';
import { MembersService } from '../members/members.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  parseLeaderId,
  parseRosterRequest,
  parseToken,
  type RosterRequestType,
} from './reports.input.js';

export const REPORT_LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const personSelect = {
  id: true,
  firstName: true,
  lastName: true,
  membershipId: true,
} as const;

const curriculumSelect = {
  id: true,
  level: true,
  name: true,
  title: true,
  books: {
    orderBy: { number: 'asc' as const },
    select: {
      id: true,
      number: true,
      title: true,
      sessions: {
        orderBy: { number: 'asc' as const },
        select: { id: true, number: true, title: true },
      },
    },
  },
};

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dgroup: DgroupService,
    private readonly glc: GlcService,
    private readonly members: MembersService,
  ) {}

  async getLeaderReport(scope: string | undefined, leaderId: unknown) {
    const leader = await this.requireApprovedLeader(
      parseLeaderId(leaderId),
      scope,
    );
    return this.buildReport(leader.id);
  }

  async getLink(scope: string | undefined, leaderId: unknown) {
    const leader = await this.requireApprovedLeader(
      parseLeaderId(leaderId),
      scope,
    );
    const link = await this.prisma.leaderReportLink.findUnique({
      where: { leaderId: leader.id },
      select: { expiresAt: true },
    });
    if (!link || link.expiresAt.getTime() <= Date.now()) {
      return { active: false, expiresAt: null };
    }
    return { active: true, expiresAt: link.expiresAt.toISOString() };
  }

  async mintLink(scope: string | undefined, leaderId: unknown) {
    const leader = await this.requireApprovedLeader(
      parseLeaderId(leaderId),
      scope,
    );
    const { token, tokenHash } = createSessionToken();
    const expiresAt = new Date(Date.now() + REPORT_LINK_TTL_MS);
    await this.prisma.leaderReportLink.upsert({
      where: { leaderId: leader.id },
      create: { leaderId: leader.id, tokenHash, expiresAt },
      update: { tokenHash, expiresAt },
    });
    return {
      url: `${webBaseUrl()}/report/${token}`,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async revokeLink(scope: string | undefined, leaderId: unknown) {
    const leader = await this.requireApprovedLeader(
      parseLeaderId(leaderId),
      scope,
    );
    await this.prisma.leaderReportLink.deleteMany({
      where: { leaderId: leader.id },
    });
    return { revoked: true };
  }

  async getPublicReport(token: unknown) {
    const leaderId = await this.requireTokenLeader(token);
    return this.buildReport(leaderId);
  }

  async setPublicAttendance(
    token: unknown,
    meetingId: string,
    body: unknown,
  ) {
    const leaderId = await this.requireTokenLeader(token);
    await this.requireLedMeeting(leaderId, meetingId);
    return this.dgroup.setAttendance(undefined, meetingId, body);
  }

  async updatePublicMeeting(
    token: unknown,
    meetingId: string,
    body: unknown,
  ) {
    const leaderId = await this.requireTokenLeader(token);
    await this.requireLedMeeting(leaderId, meetingId);
    parseMeetingUpdate(body);
    return this.dgroup.updateMeeting(undefined, meetingId, body);
  }

  async startPublicGlc(token: unknown, memberId: string) {
    const leaderId = await this.requireTokenLeader(token);
    await this.requireReportPerson(leaderId, memberId);
    return this.glc.start(undefined, memberId);
  }

  async setPublicGlcAttended(
    token: unknown,
    memberId: string,
    sessionId: string,
    body: unknown,
  ) {
    const leaderId = await this.requireTokenLeader(token);
    await this.requireReportPerson(leaderId, memberId);
    return this.glc.setAttended(undefined, memberId, sessionId, body);
  }

  async searchPublicMembers(
    token: unknown,
    search?: unknown,
    meetingId?: unknown,
  ) {
    const leaderId = await this.requireTokenLeader(token);
    const id = typeof meetingId === 'string' ? meetingId.trim() : '';
    if (id) {
      await this.requireLedMeeting(leaderId, id);
    }
    const members = await this.dgroup.availableMembers(
      undefined,
      search,
      id || undefined,
    );
    return members.map((member) => ({
      id: member.id,
      firstName: member.firstName,
      lastName: member.lastName,
      membershipId: member.membershipId,
    }));
  }

  async createPublicRosterRequest(
    token: unknown,
    meetingId: string,
    body: unknown,
  ) {
    const leaderId = await this.requireTokenLeader(token);
    const parsed = parseRosterRequest({
      ...(body && typeof body === 'object' && !Array.isArray(body) ? body : {}),
      meetingId,
    });
    return this.createRosterRequest(leaderId, parsed);
  }

  async createPublicPendingMember(
    token: unknown,
    meetingId: string,
    body: unknown,
  ) {
    const leaderId = await this.requireTokenLeader(token);
    await this.requireLedMeeting(leaderId, meetingId);
    return this.members.createPendingInMeeting(undefined, {
      ...(body && typeof body === 'object' && !Array.isArray(body) ? body : {}),
      dgroupMeetingId: meetingId,
    });
  }

  async createAdminRosterRequest(
    scope: string | undefined,
    leaderId: unknown,
    body: unknown,
  ) {
    const leader = await this.requireApprovedLeader(
      parseLeaderId(leaderId),
      scope,
    );
    return this.createRosterRequest(leader.id, parseRosterRequest(body));
  }

  async listRosterRequests(scope?: string) {
    const rows = await this.prisma.leaderRosterRequest.findMany({
      where: {
        status: 'pending',
        ...(scope ? { leader: { branchId: scope } } : {}),
      },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        type: true,
        createdAt: true,
        reason: true,
        leader: { select: personSelect },
        meeting: { select: { id: true, name: true } },
        member: { select: personSelect },
      },
    });
    return rows.map((row) => ({
      id: row.id,
      type: row.type,
      createdAt: row.createdAt.toISOString(),
      reason: row.reason,
      leader: row.leader,
      meeting: row.meeting,
      member: row.member,
    }));
  }

  async approveRosterRequest(scope: string | undefined, requestId: string) {
    const request = await this.requirePendingRequest(requestId, scope);
    if (request.type === 'remove') {
      await this.dgroup.unassign(scope, request.meetingId, request.memberId);
    } else {
      await this.dgroup.assign(scope, request.meetingId, {
        memberId: request.memberId,
      });
    }
    await this.prisma.leaderRosterRequest.update({
      where: { id: request.id },
      data: { status: 'approved' },
    });
    return { id: request.id, status: 'approved' as const };
  }

  async denyRosterRequest(scope: string | undefined, requestId: string) {
    const request = await this.requirePendingRequest(requestId, scope);
    await this.prisma.leaderRosterRequest.update({
      where: { id: request.id },
      data: { status: 'denied' },
    });
    return { id: request.id, status: 'denied' as const };
  }

  private async createRosterRequest(
    leaderId: string,
    input: {
      meetingId: string;
      memberId: string;
      type: RosterRequestType;
      reason: string | null;
    },
  ) {
    await this.requireLedMeeting(leaderId, input.meetingId);
    if (input.type === 'remove') {
      await this.requireMeetingMember(input.meetingId, input.memberId, leaderId);
    } else {
      await this.requireAvailableMember(input.memberId, leaderId);
    }

    try {
      const created = await this.prisma.leaderRosterRequest.create({
        data: {
          leaderId,
          meetingId: input.meetingId,
          memberId: input.memberId,
          type: input.type,
          reason: input.reason,
        },
        select: {
          id: true,
          type: true,
          status: true,
          meetingId: true,
          memberId: true,
        },
      });
      return created;
    } catch (error) {
      if (prismaCode(error) === 'P2002') {
        throw new ConflictException(
          'This roster request is already waiting for admin.',
        );
      }
      throw error;
    }
  }

  private async buildReport(leaderId: string) {
    const [leader, meetings, levels] = await Promise.all([
      this.prisma.member.findUniqueOrThrow({
        where: { id: leaderId },
        select: {
          ...personSelect,
          branch: { select: { id: true, branch: true } },
        },
      }),
      this.prisma.dgroupMeeting.findMany({
        where: { leaderId },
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
            select: personSelect,
          },
          attendances: {
            orderBy: { date: 'asc' },
            select: { memberId: true, date: true },
          },
          rosterRequests: {
            where: { status: 'pending' },
            orderBy: { createdAt: 'asc' },
            select: {
              id: true,
              type: true,
              member: { select: personSelect },
            },
          },
        },
      }),
      this.prisma.glc.findMany({
        orderBy: { level: 'asc' },
        select: curriculumSelect,
      }),
    ]);

    const peopleIds = new Set<string>([leader.id]);
    for (const meeting of meetings) {
      for (const member of meeting.members) {
        peopleIds.add(member.id);
      }
    }

    const progressRows = await this.prisma.glcProgress.findMany({
      where: { memberId: { in: [...peopleIds] } },
      select: {
        memberId: true,
        sessions: { select: { sessionId: true, attended: true } },
      },
    });
    const progressByMember = new Map(
      progressRows.map((row) => [row.memberId, row]),
    );

    const people = await this.prisma.member.findMany({
      where: { id: { in: [...peopleIds] } },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: {
        ...personSelect,
        branch: { select: { id: true, branch: true } },
      },
    });

    return {
      leader,
      meetings: meetings.map((meeting) => {
        const dates = attendanceDates(
          meeting.attendances,
          meeting.frequency,
        );
        return {
          id: meeting.id,
          name: meeting.name,
          description: meeting.description,
          days: meeting.days,
          time: meeting.time,
          frequency: meeting.frequency,
          leader: {
            ...leader,
            attendedDates: dates.get(leader.id) ?? [],
          },
          members: meeting.members.map((member) => ({
            ...member,
            attendedDates: dates.get(member.id) ?? [],
          })),
          pendingRequests: meeting.rosterRequests,
        };
      }),
      glc: {
        levels,
        people: people.map((person) => {
          const progress = progressByMember.get(person.id);
          return {
            ...person,
            started: Boolean(progress),
            attendedSessionIds:
              progress?.sessions
                .filter((session) => session.attended)
                .map((session) => session.sessionId) ?? [],
          };
        }),
      },
    };
  }

  private async requireApprovedLeader(leaderId: string, scope?: string) {
    const leader = await this.prisma.member.findUnique({
      where: { id: leaderId },
      select: {
        id: true,
        isDgroupLeader: true,
        status: true,
        branchId: true,
      },
    });
    if (
      !leader ||
      !leader.isDgroupLeader ||
      leader.status !== 'approved' ||
      (scope && leader.branchId !== scope)
    ) {
      throw new NotFoundException('Dgroup leader not found');
    }
    return leader;
  }

  private async requireTokenLeader(token: unknown) {
    const value = parseToken(token);
    if (!value) {
      throw new NotFoundException('Report link not found');
    }
    const link = await this.prisma.leaderReportLink.findUnique({
      where: { tokenHash: hashToken(value) },
      select: {
        expiresAt: true,
        leader: {
          select: { id: true, isDgroupLeader: true, status: true },
        },
      },
    });
    if (
      !link ||
      link.expiresAt.getTime() <= Date.now() ||
      !link.leader.isDgroupLeader ||
      link.leader.status !== 'approved'
    ) {
      throw new NotFoundException('Report link not found');
    }
    return link.leader.id;
  }

  private async requireLedMeeting(leaderId: string, meetingId: string) {
    const meeting = await this.prisma.dgroupMeeting.findUnique({
      where: { id: meetingId },
      select: { id: true, leaderId: true },
    });
    if (!meeting || meeting.leaderId !== leaderId) {
      throw new NotFoundException('Dgroup meeting not found');
    }
    return meeting;
  }

  private async requireReportPerson(leaderId: string, memberId: string) {
    if (memberId === leaderId) {
      return;
    }
    const member = await this.prisma.member.findFirst({
      where: {
        id: memberId,
        dgroupMeeting: { leaderId },
      },
      select: { id: true },
    });
    if (!member) {
      throw new NotFoundException('Member not found');
    }
  }

  private async requireMeetingMember(
    meetingId: string,
    memberId: string,
    leaderId: string,
  ) {
    if (memberId === leaderId) {
      throw new ConflictException('The leader cannot be removed this way.');
    }
    const member = await this.prisma.member.findFirst({
      where: { id: memberId, dgroupMeetingId: meetingId },
      select: { id: true },
    });
    if (!member) {
      throw new NotFoundException('This member is not in this meeting.');
    }
  }

  private async requireAvailableMember(memberId: string, leaderId: string) {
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
    if (member.id === leaderId) {
      throw new ConflictException('The leader is already part of this meeting.');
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
  }

  private async requirePendingRequest(requestId: string, scope?: string) {
    const id = requestId.trim();
    const request = await this.prisma.leaderRosterRequest.findUnique({
      where: { id },
      select: {
        id: true,
        type: true,
        status: true,
        meetingId: true,
        memberId: true,
        leader: { select: { branchId: true } },
      },
    });
    if (!request || (scope && request.leader.branchId !== scope)) {
      throw new NotFoundException('Roster request not found');
    }
    if (request.status !== 'pending') {
      throw new ConflictException('This roster request is no longer pending.');
    }
    return request;
  }
}

function attendanceDates(
  rows: { memberId: string; date: Date }[],
  frequency: DgroupFrequency,
): Map<string, string[]> {
  const dates = new Map<string, string[]>();
  for (const row of rows) {
    const list = dates.get(row.memberId) ?? [];
    list.push(formatDate(row.date));
    dates.set(row.memberId, list);
  }
  for (const [memberId, list] of dates) {
    dates.set(memberId, displayedDates(list, frequency));
  }
  return dates;
}

function formatDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function webBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_WEB_URL ??
    process.env.WEB_ORIGIN ??
    'http://localhost:3000'
  ).replace(/\/$/, '');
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
