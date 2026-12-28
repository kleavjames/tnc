import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TelnyxService } from '../telnyx/telnyx.service.js';
import { lifeStageFor } from './life-stage.js';
import {
  parseMemberCreate,
  parseMemberFilters,
  parseMemberUpdate,
  type MemberUpdate,
} from './member.input.js';

const DEFAULT_ROLE = 'Member';

const memberSelect = {
  id: true,
  membershipId: true,
  firstName: true,
  lastName: true,
  mobileNumber: true,
  email: true,
  messengerName: true,
  birthdate: true,
  gender: true,
  civilStatus: true,
  lifeStage: true,
  isDgroupLeader: true,
  preTrueLife: true,
  trueLife: true,
  baptism: true,
  membershipType: true,
  status: true,
  createdAt: true,
  branch: { select: { id: true, name: true, branch: true } },
  roles: { select: { id: true, name: true } },
  dgroupMeeting: {
    select: {
      id: true,
      name: true,
      days: true,
      time: true,
      leader: { select: { firstName: true, lastName: true } },
    },
  },
  glcProgress: {
    select: {
      sessions: {
        where: { attended: true },
        select: { sessionId: true },
      },
    },
  },
  dgroupMeetings: {
    select: { id: true, name: true, description: true, days: true, time: true },
    orderBy: { createdAt: 'asc' },
  },
  dgroupInvitations: {
    orderBy: { createdAt: 'desc' },
    take: 1,
    select: {
      id: true,
      status: true,
      meeting: {
        select: {
          name: true,
          leader: { select: { firstName: true, lastName: true } },
        },
      },
    },
  },
  leaderReportLink: { select: { expiresAt: true } },
  user: { select: { id: true, role: true } },
} as const satisfies Prisma.MemberSelect;

type MemberRow = Prisma.MemberGetPayload<{ select: typeof memberSelect }>;

const curriculumSelect = {
  level: true,
  books: {
    orderBy: { number: 'asc' as const },
    select: {
      number: true,
      sessions: {
        orderBy: { number: 'asc' as const },
        select: { id: true, number: true },
      },
    },
  },
} as const;

type CurriculumLevel = {
  level: number;
  books: {
    number: number;
    sessions: { id: string; number: number }[];
  }[];
};

type GlcSummary = {
  completed: boolean;
  level: number;
  book: number;
  session: number;
} | null;

@Injectable()
export class MembersService {
  private readonly logger = new Logger(MembersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly telnyx: TelnyxService,
  ) {}

  async list(
    scope: string | undefined,
    query: {
      status?: unknown;
      branchId?: unknown;
      search?: unknown;
    },
  ) {
    const filters = parseMemberFilters(query);
    const where: Prisma.MemberWhereInput = {};
    if (filters.status) {
      where.status = filters.status;
    }
    if (filters.branchId) {
      where.branchId = filters.branchId;
    }
    if (scope) {
      where.branchId = scope;
    }
    if (filters.search) {
      const contains = {
        contains: filters.search,
        mode: 'insensitive',
      } as const;
      where.OR = [
        { firstName: contains },
        { lastName: contains },
        { email: contains },
        { mobileNumber: contains },
        { membershipId: contains },
      ];
    }

    const [members, curriculum] = await Promise.all([
      this.prisma.member.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: memberSelect,
      }),
      this.curriculum(),
    ]);
    return members.map((member) => toMember(member, curriculum));
  }

  async get(scope: string | undefined, id: string) {
    const [member, curriculum] = await Promise.all([
      this.prisma.member.findUnique({
        where: { id },
        select: memberSelect,
      }),
      this.curriculum(),
    ]);
    if (!member || (scope && member.branch.id !== scope)) {
      throw new NotFoundException('Member not found');
    }
    return toMember(member, curriculum);
  }

  /** Public registration. Both forms wait for approval. */
  async create(body: unknown) {
    const { dgroupMeetings, dgroupMeetingId, ...profile } =
      parseMemberCreate(body);
    await this.requireBranch(profile.branchId);
    await this.requireUniqueName(profile.firstName, profile.lastName);
    if (dgroupMeetingId) {
      await this.requireJoinableMeeting(dgroupMeetingId);
    }

    const role = await this.prisma.role.findUnique({
      where: { name: DEFAULT_ROLE },
      select: { id: true },
    });

    return this.prisma.$transaction(async (tx) => {
      const member = await tx.member.create({
        data: {
          ...profile,
          lifeStage: lifeStageFor(profile.birthdate, profile.civilStatus),
          status: 'pending',
          roles: role ? { connect: { id: role.id } } : undefined,
          dgroupMeetings:
            dgroupMeetings.length > 0 ? { create: dgroupMeetings } : undefined,
        },
        select: { id: true, membershipId: true, status: true },
      });
      if (dgroupMeetingId) {
        await tx.dgroupInvitation.create({
          data: {
            meetingId: dgroupMeetingId,
            memberId: member.id,
            status: 'pending',
          },
        });
      }
      return member;
    });
  }

  /** Admin directory entry. Always an approved dgroup person, with no membership ID. */
  async createAccepted(scope: string | undefined, body: unknown) {
    const { dgroupMeetings, dgroupMeetingId, ...profile } =
      parseMemberCreate(body);
    if (scope) {
      profile.branchId = scope;
    }
    await this.requireBranch(profile.branchId);
    await this.requireUniqueName(profile.firstName, profile.lastName);
    if (dgroupMeetingId) {
      await this.requireJoinableMeeting(dgroupMeetingId, scope);
    }

    const role = await this.prisma.role.findUnique({
      where: { name: DEFAULT_ROLE },
      select: { id: true },
    });

    return this.prisma.$transaction(async (tx) => {
      return tx.member.create({
        data: {
          ...profile,
          lifeStage: lifeStageFor(profile.birthdate, profile.civilStatus),
          membershipType: 'dgroup',
          status: 'approved',
          roles: role ? { connect: { id: role.id } } : undefined,
          dgroupMeetings:
            dgroupMeetings.length > 0 ? { create: dgroupMeetings } : undefined,
          ...(dgroupMeetingId ? { dgroupMeetingId } : {}),
        },
        select: {
          id: true,
          membershipId: true,
          status: true,
          membershipType: true,
        },
      });
    });
  }

  /** Added from a leader report. Waits for approval, then joins the meeting. */
  async createPendingInMeeting(scope: string | undefined, body: unknown) {
    const { dgroupMeetings, dgroupMeetingId, ...profile } =
      parseMemberCreate(body);
    if (!dgroupMeetingId) {
      throw new BadRequestException('dgroupMeetingId is required');
    }
    profile.branchId = await this.requireJoinableMeeting(
      dgroupMeetingId,
      scope,
    );
    await this.requireUniqueName(profile.firstName, profile.lastName);

    const role = await this.prisma.role.findUnique({
      where: { name: DEFAULT_ROLE },
      select: { id: true },
    });

    return this.prisma.$transaction(async (tx) => {
      const member = await tx.member.create({
        data: {
          ...profile,
          lifeStage: lifeStageFor(profile.birthdate, profile.civilStatus),
          membershipType: 'dgroup',
          status: 'pending',
          roles: role ? { connect: { id: role.id } } : undefined,
          dgroupMeetings:
            dgroupMeetings.length > 0 ? { create: dgroupMeetings } : undefined,
        },
        select: { id: true, membershipId: true, status: true },
      });
      await tx.dgroupInvitation.create({
        data: {
          meetingId: dgroupMeetingId,
          memberId: member.id,
          status: 'pending',
        },
      });
      return member;
    });
  }

  async update(scope: string | undefined, id: string, body: unknown) {
    const data = parseMemberUpdate(body);
    await this.requireInScope(id, scope);
    if (scope && data.branchId && data.branchId !== scope) {
      throw new ForbiddenException(
        'You cannot move a member to another branch',
      );
    }
    if (data.branchId) {
      await this.requireBranch(data.branchId);
    }
    const { preTrueLife, trueLife, baptism, ...profile } = data;
    const update: Prisma.MemberUpdateInput = { ...profile };
    if (preTrueLife !== undefined) {
      update.preTrueLife = preTrueLife;
    }
    if (trueLife !== undefined) {
      update.trueLife = trueLife;
    }
    if (baptism !== undefined) {
      update.baptism = baptism;
    }
    if (data.birthdate || data.civilStatus) {
      update.lifeStage = await this.updatedLifeStage(id, data);
    }
    try {
      if (data.membershipType === 'member') {
        const promoted = await this.prisma.$transaction(async (tx) => {
          const current = await tx.member.findUnique({
            where: { id },
            select: { membershipId: true, status: true },
          });
          if (!current) {
            throw new NotFoundException('Member not found');
          }
          if (current.status === 'approved' && !current.membershipId) {
            const rows = await tx.$queryRaw<Array<{ membershipId: string }>>`
              SELECT tnc_membership_id() AS "membershipId"
            `;
            const membershipId = rows[0]?.membershipId;
            if (!membershipId) {
              throw new Error('Could not assign a membership ID');
            }
            update.membershipId = membershipId;
          }
          return tx.member.update({
            where: { id },
            data: update,
            select: memberSelect,
          });
        });
        if (typeof update.membershipId === 'string') {
          await this.notifyApproved(promoted);
        }
        return toMember(promoted, await this.curriculum());
      }

      const member = await this.prisma.member.update({
        where: { id },
        data: update,
        select: memberSelect,
      });
      return toMember(member, await this.curriculum());
    } catch (error) {
      throw mapMissing(error, 'Member not found');
    }
  }

  async approve(scope: string | undefined, id: string) {
    await this.requireInScope(id, scope);
    try {
      const approved = await this.prisma.$transaction(async (tx) => {
        const current = await tx.member.findUnique({
          where: { id },
          select: {
            membershipId: true,
            membershipType: true,
            status: true,
            dgroupMeetingId: true,
          },
        });
        if (!current) {
          throw new NotFoundException('Member not found');
        }

        const invitation = await tx.dgroupInvitation.findFirst({
          where: { memberId: id, status: 'pending' },
          select: { id: true, meetingId: true },
        });

        const data: Prisma.MemberUpdateInput = { status: 'approved' };
        if (current.membershipType === 'member' && !current.membershipId) {
          const rows = await tx.$queryRaw<Array<{ membershipId: string }>>`
            SELECT tnc_membership_id() AS "membershipId"
          `;
          const membershipId = rows[0]?.membershipId;
          if (!membershipId) {
            throw new Error('Could not assign a membership ID');
          }
          data.membershipId = membershipId;
        }

        if (invitation) {
          if (current.dgroupMeetingId) {
            throw new ConflictException(
              'This member already belongs to a dgroup meeting.',
            );
          }
          const accepted = await tx.dgroupInvitation.updateMany({
            where: { id: invitation.id, status: 'pending' },
            data: { status: 'accepted' },
          });
          if (accepted.count !== 1) {
            throw new ConflictException(
              'This invitation is no longer pending.',
            );
          }
          data.dgroupMeeting = { connect: { id: invitation.meetingId } };
        }

        const member = await tx.member.update({
          where: { id },
          data,
          select: memberSelect,
        });
        return {
          member: toMember(member, await this.curriculum()),
          alreadyApproved: current.status === 'approved',
        };
      });

      if (!approved.alreadyApproved) {
        await this.notifyApproved(approved.member);
      }
      return approved.member;
    } catch (error) {
      throw mapMissing(error, 'Member not found');
    }
  }

  async reject(scope: string | undefined, id: string) {
    await this.requireInScope(id, scope);
    try {
      await this.prisma.member.delete({ where: { id } });
    } catch (error) {
      throw mapMissing(error, 'Member not found');
    }
    return { deleted: true as const };
  }

  async remove(scope: string | undefined, id: string) {
    await this.requireInScope(id, scope);
    try {
      await this.prisma.member.delete({ where: { id } });
    } catch (error) {
      throw mapMissing(error, 'Member not found');
    }
    return { deleted: true as const };
  }

  private async notifyApproved(member: {
    mobileNumber: string;
    membershipId: string | null;
  }) {
    if (!member.membershipId) {
      return;
    }
    const text = `Your TNC membership is approved. Your membership ID is ${member.membershipId}.`;
    try {
      await this.telnyx.sendSms(member.mobileNumber, text);
    } catch (error) {
      this.logger.error(
        `Failed to text approval for ${member.membershipId}`,
        error,
      );
    }
  }

  private async requireUniqueName(firstName: string, lastName: string) {
    const existing = await this.prisma.member.findFirst({
      where: {
        firstName: { equals: firstName, mode: 'insensitive' },
        lastName: { equals: lastName, mode: 'insensitive' },
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        'This information is already added. Please register a different member.',
      );
    }
  }

  private async requireJoinableMeeting(meetingId: string, scope?: string) {
    const meeting = await this.prisma.dgroupMeeting.findUnique({
      where: { id: meetingId },
      select: {
        id: true,
        leader: {
          select: { isDgroupLeader: true, status: true, branchId: true },
        },
      },
    });
    if (
      !meeting ||
      !meeting.leader.isDgroupLeader ||
      meeting.leader.status !== 'approved' ||
      (scope && meeting.leader.branchId !== scope)
    ) {
      throw new BadRequestException('dgroupMeetingId is invalid');
    }
    return meeting.leader.branchId;
  }

  /** 404 when the member is missing or belongs to another branch than `scope`. */
  private async requireInScope(id: string, scope: string | undefined) {
    if (!scope) {
      return;
    }
    const member = await this.prisma.member.findUnique({
      where: { id },
      select: { branchId: true },
    });
    if (!member || member.branchId !== scope) {
      throw new NotFoundException('Member not found');
    }
  }

  /** Life stage after an edit. A field missing from the edit comes from the saved member. */
  private async updatedLifeStage(
    id: string,
    data: Pick<MemberUpdate, 'birthdate' | 'civilStatus'>,
  ) {
    let { birthdate, civilStatus } = data;
    if (!birthdate || !civilStatus) {
      const current = await this.prisma.member.findUnique({
        where: { id },
        select: { birthdate: true, civilStatus: true },
      });
      if (!current) {
        throw new NotFoundException('Member not found');
      }
      birthdate ??= current.birthdate;
      civilStatus ??= current.civilStatus;
    }
    return lifeStageFor(birthdate, civilStatus);
  }

  private async requireBranch(branchId: string) {
    const branch = await this.prisma.churchBranch.findUnique({
      where: { id: branchId },
      select: { id: true },
    });
    if (!branch) {
      throw new BadRequestException('branchId is invalid');
    }
  }

  private curriculum() {
    return this.prisma.glc.findMany({
      orderBy: { level: 'asc' },
      select: curriculumSelect,
    }) as Promise<CurriculumLevel[]>;
  }
}

function toMember(member: MemberRow, curriculum: CurriculumLevel[]) {
  const { dgroupInvitations, glcProgress, leaderReportLink, user, ...rest } =
    member;
  return {
    ...rest,
    account: user ?? null,
    birthdate: member.birthdate.toISOString().slice(0, 10),
    createdAt: member.createdAt.toISOString(),
    dgroupRequest: toDgroupRequest(dgroupInvitations),
    glc: glcSummary(glcProgress, curriculum),
    reportLinkActive: isReportLinkActive(leaderReportLink),
  };
}

function isReportLinkActive(
  link: MemberRow['leaderReportLink'] | undefined,
): boolean {
  return Boolean(link && link.expiresAt.getTime() > Date.now());
}

function glcSummary(
  progress: MemberRow['glcProgress'] | undefined,
  curriculum: CurriculumLevel[],
): GlcSummary {
  if (!progress) {
    return null;
  }

  const attended = new Set(
    progress.sessions.map((session) => session.sessionId),
  );
  let last: GlcSummary = {
    completed: true,
    level: 0,
    book: 0,
    session: 0,
  };

  for (const level of curriculum) {
    for (const book of level.books) {
      for (const session of book.sessions) {
        last = {
          completed: false,
          level: level.level,
          book: book.number,
          session: session.number,
        };
        if (!attended.has(session.id)) {
          return last;
        }
      }
    }
  }

  return { ...last, completed: true };
}

function toDgroupRequest(
  invitations: MemberRow['dgroupInvitations'] | undefined,
) {
  const latest = invitations?.[0];
  if (!latest || latest.status === 'accepted') {
    return null;
  }
  return {
    id: latest.id,
    status:
      latest.status === 'pending'
        ? ('pending' as const)
        : ('declined' as const),
    leaderName: `${latest.meeting.leader.firstName} ${latest.meeting.leader.lastName}`,
    meetingName: latest.meeting.name,
  };
}

function mapMissing(error: unknown, message: string): unknown {
  return prismaCode(error) === 'P2025' ? new NotFoundException(message) : error;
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
