import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { DgroupService } from './dgroup.service.js';

function service(prisma: object) {
  return new DgroupService(prisma as never);
}

function withTransaction<T extends object>(prisma: T) {
  return {
    ...prisma,
    $transaction: (callback: (tx: T) => Promise<unknown>) => callback(prisma),
  };
}

const availableMember = {
  id: 'm2',
  firstName: 'Ana',
  lastName: 'Cruz',
  membershipId: 'TNC-00002-26',
  status: 'approved' as const,
  dgroupMeetingId: null,
  dgroupMeetings: [],
  dgroupInvitations: [],
};

const meeting = { id: 'meet1', leaderId: 'leader' };

const attendeeFields = {
  id: true,
  firstName: true,
  lastName: true,
  membershipId: true,
};

function assignPrisma(
  member: object | null = availableMember,
  foundMeeting: object | null = meeting,
) {
  return {
    dgroupMeeting: { findUnique: vi.fn().mockResolvedValue(foundMeeting) },
    member: {
      findUnique: vi.fn().mockResolvedValue(member),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    dgroupInvitation: { create: vi.fn() },
  };
}

/** A 2x a month meeting backed by an in-memory list of attendance dates. */
function monthly(initial: string[]) {
  let dates = [...initial];
  const day = (date: Date) => date.toISOString().slice(0, 10);
  type Range = { gte: Date; lt?: Date; lte?: Date; notIn?: Date[] };
  const matches = (value: string, range: Range) =>
    value >= day(range.gte) &&
    (!range.lt || value < day(range.lt)) &&
    (!range.lte || value <= day(range.lte)) &&
    !range.notIn?.some((date) => day(date) === value);
  const add = (date: Date) => {
    dates = [...new Set([...dates, day(date)])].sort();
  };
  const dgroup = service({
    $transaction: (steps: Promise<unknown>[]) => Promise.all(steps),
    dgroupMeeting: {
      findUnique: async () => ({ ...meeting, frequency: 'twice_monthly' }),
    },
    dgroupAttendance: {
      findMany: async ({ where }: { where: { date: Range } }) =>
        dates
          .filter((value) => matches(value, where.date))
          .map((value) => ({ date: new Date(`${value}T00:00:00.000Z`) })),
      createMany: async ({ data }: { data: { date: Date }[] }) =>
        data.forEach((row) => add(row.date)),
      upsert: async ({ create }: { create: { date: Date } }) =>
        add(create.date),
      deleteMany: async ({ where }: { where: { date: Range } }) => {
        dates = dates.filter((value) => !matches(value, where.date));
      },
    },
  });
  return { dgroup, stored: () => dates };
}

describe('DgroupService', () => {
  it('creates a meeting and marks the member as a dgroup leader', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'meet2' });
    const update = vi.fn().mockResolvedValue({ id: 'm2' });
    await service(
      withTransaction({
        member: {
          findUnique: vi.fn().mockResolvedValue({ id: 'm2' }),
          update,
        },
        dgroupMeeting: { create },
      }),
    ).createMeeting(undefined, {
      leaderId: ' m2 ',
      name: ' Youth ',
      description: ' Friday group ',
      days: ['friday', 'monday', 'friday'],
      time: '19:00',
    });

    expect(update).toHaveBeenCalledWith({
      where: { id: 'm2' },
      data: { isDgroupLeader: true },
    });
    expect(create).toHaveBeenCalledWith({
      data: {
        name: 'Youth',
        description: 'Friday group',
        days: ['monday', 'friday'],
        time: '19:00',
        frequency: 'weekly',
        leaderId: 'm2',
      },
      select: {
        id: true,
        name: true,
        description: true,
        days: true,
        time: true,
        frequency: true,
      },
    });
  });

  it('rejects a meeting when the leader is missing', async () => {
    const create = vi.fn();
    await expect(
      service({
        member: { findUnique: vi.fn().mockResolvedValue(null) },
        dgroupMeeting: { create },
      }).createMeeting(undefined, {
        leaderId: 'missing',
        name: 'Youth',
        days: ['friday'],
        time: '19:00',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(create).not.toHaveBeenCalled();
  });

  it('updates a meeting name, description, days, and time', async () => {
    const update = vi.fn().mockResolvedValue({
      id: 'meet1',
      name: 'Youth',
      description: 'Friday group',
      days: ['monday', 'friday'],
      time: '19:00',
    });
    const prisma = {
      dgroupMeeting: {
        findUnique: vi.fn().mockResolvedValue(meeting),
        update,
      },
    };

    await expect(
      service(prisma).updateMeeting(undefined, 'meet1', {
        name: ' Youth ',
        description: ' Friday group ',
        days: ['friday', 'monday', 'friday'],
        time: '19:00',
      }),
    ).resolves.toEqual({
      id: 'meet1',
      name: 'Youth',
      description: 'Friday group',
      days: ['monday', 'friday'],
      time: '19:00',
    });
    expect(update).toHaveBeenCalledWith({
      where: { id: 'meet1' },
      data: {
        name: 'Youth',
        description: 'Friday group',
        days: ['monday', 'friday'],
        time: '19:00',
      },
      select: {
        id: true,
        name: true,
        description: true,
        days: true,
        time: true,
        frequency: true,
      },
    });
  });

  it('rejects an update when the meeting is missing', async () => {
    const update = vi.fn();
    await expect(
      service({
        dgroupMeeting: {
          findUnique: vi.fn().mockResolvedValue(null),
          update,
        },
      }).updateMeeting(undefined, 'missing', {
        name: 'Youth',
        days: ['friday'],
        time: '19:00',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(update).not.toHaveBeenCalled();
  });

  it('rejects an update with a bad time or no days', async () => {
    const update = vi.fn();
    const findUnique = vi.fn();
    const prisma = {
      dgroupMeeting: { findUnique, update },
    };

    await expect(
      service(prisma).updateMeeting(undefined, 'meet1', {
        name: 'Youth',
        days: ['friday'],
        time: '7pm',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service(prisma).updateMeeting(undefined, 'meet1', {
        name: 'Youth',
        days: [],
        time: '19:00',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(update).not.toHaveBeenCalled();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('lists meetings by name when no leader is given', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await service({ dgroupMeeting: { findMany } }).listMeetings(undefined, '  ');

    expect(findMany).toHaveBeenCalledWith({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, days: true, time: true },
    });
  });

  it('lists every dgroup roster with its leader and members', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await service({ dgroupMeeting: { findMany } }).listRosters();

    expect(findMany).toHaveBeenCalledWith({
      orderBy: [{ leader: { lastName: 'asc' } }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        description: true,
        days: true,
        time: true,
        frequency: true,
        leader: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            branch: { select: { id: true, branch: true } },
          },
        },
        members: {
          orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
          select: { id: true, firstName: true, lastName: true },
        },
        attendances: {
          orderBy: { date: 'asc' },
          select: { memberId: true, date: true },
        },
      },
    });
  });

  it('groups attendance dates onto the leader and members', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'meet1',
        name: 'Youth',
        description: 'Friday group',
        days: ['friday'],
        time: '19:00',
        frequency: 'weekly',
        leader: {
          id: 'leader',
          firstName: 'Ada',
          lastName: 'Lovelace',
          branch: { id: 'b1', branch: 'Main' },
        },
        members: [{ id: 'm2', firstName: 'Ana', lastName: 'Cruz' }],
        attendances: [
          { memberId: 'm2', date: new Date('2026-12-15T00:00:00.000Z') },
          { memberId: 'leader', date: new Date('2026-12-08T00:00:00.000Z') },
          { memberId: 'm2', date: new Date('2026-12-01T00:00:00.000Z') },
        ],
      },
    ]);

    await expect(
      service({ dgroupMeeting: { findMany } }).listRosters(),
    ).resolves.toEqual([
      {
        id: 'meet1',
        name: 'Youth',
        description: 'Friday group',
        days: ['friday'],
        time: '19:00',
        frequency: 'weekly',
        branch: { id: 'b1', branch: 'Main' },
        leader: {
          id: 'leader',
          firstName: 'Ada',
          lastName: 'Lovelace',
          attendedDates: ['2026-12-08'],
        },
        members: [
          {
            id: 'm2',
            firstName: 'Ana',
            lastName: 'Cruz',
            attendedDates: ['2026-12-01', '2026-12-15'],
          },
        ],
      },
    ]);
  });

  it('stores the first day of the week when attendance is marked', async () => {
    const upsert = vi.fn().mockResolvedValue({});
    const dgroup = service({
      dgroupMeeting: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'meet1', leaderId: 'leader' }),
      },
      dgroupAttendance: { upsert },
    });

    await expect(
      dgroup.setAttendance(undefined, 'meet1', {
        memberId: 'leader',
        date: '2026-12-10',
        attended: true,
      }),
    ).resolves.toEqual({ attended: true });

    expect(upsert).toHaveBeenCalledWith({
      where: {
        meetingId_memberId_date: {
          meetingId: 'meet1',
          memberId: 'leader',
          date: new Date('2026-12-08T00:00:00.000Z'),
        },
      },
      create: {
        meetingId: 'meet1',
        memberId: 'leader',
        date: new Date('2026-12-08T00:00:00.000Z'),
      },
      update: {},
    });
  });

  it('removes every date in the week when attendance is cleared', async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 2 });
    const dgroup = service({
      dgroupMeeting: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'meet1', leaderId: 'leader' }),
      },
      member: {
        findFirst: vi.fn().mockResolvedValue({ id: 'm2' }),
      },
      dgroupAttendance: { deleteMany },
    });

    await dgroup.setAttendance(undefined, 'meet1', {
      memberId: 'm2',
      date: '2026-12-10',
      attended: false,
    });

    expect(deleteMany).toHaveBeenCalledWith({
      where: {
        meetingId: 'meet1',
        memberId: 'm2',
        date: {
          gte: new Date('2026-12-08T00:00:00.000Z'),
          lte: new Date('2026-12-14T00:00:00.000Z'),
        },
      },
    });
  });

  it('keeps a short final week inside the month', async () => {
    const upsert = vi.fn().mockResolvedValue({});
    const deleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const dgroup = service({
      dgroupMeeting: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'meet1', leaderId: 'leader' }),
      },
      dgroupAttendance: { upsert, deleteMany },
    });

    await dgroup.setAttendance(undefined, 'meet1', {
      memberId: 'leader',
      date: '2026-12-31',
      attended: true,
    });
    await dgroup.setAttendance(undefined, 'meet1', {
      memberId: 'leader',
      date: '2027-02-28',
      attended: false,
    });

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          date: new Date('2026-12-29T00:00:00.000Z'),
        }),
      }),
    );
    expect(deleteMany).toHaveBeenCalledWith({
      where: {
        meetingId: 'meet1',
        memberId: 'leader',
        date: {
          gte: new Date('2027-02-22T00:00:00.000Z'),
          lte: new Date('2027-02-28T00:00:00.000Z'),
        },
      },
    });
  });

  it('saves the frequency on create and update, and rejects unknown ones', async () => {
    const create = vi.fn().mockResolvedValue({});
    const update = vi.fn().mockResolvedValue({});
    const dgroup = service(
      withTransaction({
        member: {
          findUnique: vi.fn().mockResolvedValue({ id: 'm2' }),
          update: vi.fn(),
        },
        dgroupMeeting: {
          findUnique: vi.fn().mockResolvedValue(meeting),
          create,
          update,
        },
      }),
    );
    const body = {
      leaderId: 'm2',
      name: 'Youth',
      days: ['friday'],
      time: '19:00',
    };

    await dgroup.createMeeting(undefined, {
      ...body,
      frequency: 'twice_monthly',
    });
    expect(create.mock.calls[0]![0].data.frequency).toBe('twice_monthly');

    await dgroup.updateMeeting(undefined, 'meet1', {
      ...body,
      frequency: 'thrice_monthly',
    });
    expect(update.mock.calls[0]![0].data.frequency).toBe('thrice_monthly');

    // Left out means "keep the current one". Prisma ignores undefined.
    await dgroup.updateMeeting(undefined, 'meet1', body);
    expect(update.mock.calls[1]![0].data.frequency).toBeUndefined();

    await expect(
      dgroup.updateMeeting(undefined, 'meet1', { ...body, frequency: 'daily' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('settles a carried-over month before clearing one box', async () => {
    const { dgroup, stored } = monthly(['2026-12-15', '2026-12-22']);

    await dgroup.setAttendance(undefined, 'meet1', {
      memberId: 'leader',
      date: '2026-12-01',
      attended: false,
    });

    expect(stored()).toEqual(['2026-12-08']);
  });

  it('settles a full weekly month before clearing one box', async () => {
    const { dgroup, stored } = monthly([
      '2026-12-01',
      '2026-12-08',
      '2026-12-15',
      '2026-12-22',
      '2026-12-29',
    ]);

    await dgroup.setAttendance(undefined, 'meet1', {
      memberId: 'leader',
      date: '2026-12-08',
      attended: false,
    });

    expect(stored()).toEqual(['2026-12-01']);
  });

  it('checks a box without moving the others', async () => {
    const { dgroup, stored } = monthly(['2026-11-22', '2026-12-08']);

    await dgroup.setAttendance(undefined, 'meet1', {
      memberId: 'leader',
      date: '2026-12-01',
      attended: true,
    });

    expect(stored()).toEqual(['2026-11-22', '2026-12-01', '2026-12-08']);
  });

  it('rejects a week the group no longer tracks', async () => {
    const { dgroup, stored } = monthly(['2026-12-01']);

    await expect(
      dgroup.setAttendance(undefined, 'meet1', {
        memberId: 'leader',
        date: '2026-12-15',
        attended: true,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(stored()).toEqual(['2026-12-01']);
  });

  it('rejects attendance for someone outside the meeting', async () => {
    const upsert = vi.fn();
    const dgroup = service({
      dgroupMeeting: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: 'meet1', leaderId: 'leader' }),
      },
      member: { findFirst: vi.fn().mockResolvedValue(null) },
      dgroupAttendance: { upsert },
    });

    await expect(
      dgroup.setAttendance(undefined, 'meet1', {
        memberId: 'stranger',
        date: '2026-12-08',
        attended: true,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('returns the meeting a member belongs to, with its leader and members', async () => {
    const attended = {
      id: 'meet1',
      name: 'Friday',
      description: '',
      days: ['friday'],
      time: '19:00',
      leader: {
        id: 'leader',
        firstName: 'Ada',
        lastName: 'Lovelace',
        membershipId: 'TNC-00001-26',
      },
      members: [
        {
          id: 'm2',
          firstName: 'Ana',
          lastName: 'Cruz',
          membershipId: null,
        },
      ],
    };
    const findUnique = vi.fn().mockResolvedValue({ dgroupMeeting: attended });

    await expect(
      service({ member: { findUnique } }).attendedMeeting(undefined, ' m2 '),
    ).resolves.toEqual(attended);
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 'm2' },
      select: {
        dgroupMeeting: {
          select: {
            id: true,
            name: true,
            description: true,
            days: true,
            time: true,
            frequency: true,
            leader: { select: attendeeFields },
            members: {
              orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
              select: attendeeFields,
            },
          },
        },
      },
    });
  });

  it('returns null when the member belongs to no meeting', async () => {
    const findUnique = vi.fn().mockResolvedValue({ dgroupMeeting: null });

    await expect(
      service({ member: { findUnique } }).attendedMeeting(undefined, 'm2'),
    ).resolves.toBeNull();
  });

  it('rejects an attended meeting lookup when the member is missing', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);

    await expect(
      service({ member: { findUnique } }).attendedMeeting(undefined, 'missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service({ member: { findUnique } }).attendedMeeting(undefined, '  '),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(findUnique).toHaveBeenCalledTimes(1);
  });

  it('lists the meetings one leader runs, with attendees', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await service({ dgroupMeeting: { findMany } }).listMeetings(undefined, ' leader ');

    expect(findMany).toHaveBeenCalledWith({
      where: { leaderId: 'leader' },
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
          select: {
            id: true,
            firstName: true,
            lastName: true,
            membershipId: true,
            isDgroupLeader: true,
          },
        },
        invitations: {
          where: { status: 'pending' },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            member: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                membershipId: true,
              },
            },
          },
        },
      },
    });
  });

  it('returns no leader meetings until there is a query', async () => {
    const findMany = vi.fn();
    const dgroup = service({ dgroupMeeting: { findMany } });

    await expect(dgroup.searchLeaderMeetings('')).resolves.toEqual([]);
    await expect(dgroup.searchLeaderMeetings('   ')).resolves.toEqual([]);
    expect(findMany).not.toHaveBeenCalled();
  });

  it('lists every meeting led by an approved dgroup leader', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await service({ dgroupMeeting: { findMany } }).listLeaderMeetings();

    expect(findMany).toHaveBeenCalledWith({
      where: {
        leader: {
          isDgroupLeader: true,
          status: 'approved',
        },
      },
      orderBy: [{ leader: { lastName: 'asc' } }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        days: true,
        time: true,
        leader: { select: { firstName: true, lastName: true } },
      },
    });
  });

  it('searches meetings led by an approved dgroup leader', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await service({ dgroupMeeting: { findMany } }).searchLeaderMeetings(
      ' ana ',
    );

    const match = { contains: 'ana', mode: 'insensitive' };
    expect(findMany).toHaveBeenCalledWith({
      where: {
        leader: {
          isDgroupLeader: true,
          status: 'approved',
          OR: [{ firstName: match }, { lastName: match }],
        },
      },
      orderBy: [{ leader: { lastName: 'asc' } }, { name: 'asc' }],
      take: 8,
      select: {
        id: true,
        name: true,
        days: true,
        time: true,
        leader: { select: { firstName: true, lastName: true } },
      },
    });
  });

  it('filters leader meetings by branch without widening the scope', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const dgroup = service({ dgroupMeeting: { findMany } });
    const inBranch = (branchId: string) =>
      expect.objectContaining({
        where: { leader: expect.objectContaining({ branchId }) },
      });

    await dgroup.listLeaderMeetings(undefined, 'b2');
    expect(findMany).toHaveBeenLastCalledWith(inBranch('b2'));

    await dgroup.listLeaderMeetings('b1', 'b2');
    expect(findMany).toHaveBeenLastCalledWith(inBranch('b1'));

    await dgroup.searchLeaderMeetings('ana', 'b2');
    expect(findMany).toHaveBeenLastCalledWith(inBranch('b2'));
  });

  it('lists the meetings of one approved dgroup leader', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await service({ dgroupMeeting: { findMany } }).meetingsOfLeader('lead1');

    expect(findMany).toHaveBeenCalledWith({
      where: {
        leader: { id: 'lead1', isDgroupLeader: true, status: 'approved' },
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        days: true,
        time: true,
        leader: { select: { firstName: true, lastName: true } },
      },
    });
  });

  it('returns no search results until there is a query', async () => {
    const findMany = vi.fn();
    const dgroup = service({ member: { findMany } });

    await expect(dgroup.availableMembers(undefined, '')).resolves.toEqual([]);
    await expect(dgroup.availableMembers(undefined, '   ')).resolves.toEqual(
      [],
    );
    expect(findMany).not.toHaveBeenCalled();
  });

  it('searches approved members who are not attending a dgroup and have no pending invite', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await service({ member: { findMany } }).availableMembers(undefined, ' ana ');

    const match = { contains: 'ana', mode: 'insensitive' };
    expect(findMany).toHaveBeenCalledWith({
      where: {
        status: 'approved',
        dgroupMeetingId: null,
        dgroupInvitations: { none: { status: 'pending' } },
        OR: [
          { firstName: match },
          { lastName: match },
          { email: match },
          { mobileNumber: match },
          { membershipId: match },
        ],
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      take: 8,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        membershipId: true,
      },
    });
  });

  it('hides the leader of the meeting being searched', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const findUnique = vi.fn().mockResolvedValue(meeting);
    await service({
      member: { findMany },
      dgroupMeeting: { findUnique },
    }).availableMembers(undefined, 'ana', ' meet1 ');

    const match = { contains: 'ana', mode: 'insensitive' };
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 'meet1' },
      select: { id: true, leaderId: true },
    });
    expect(findMany).toHaveBeenCalledWith({
      where: {
        status: 'approved',
        dgroupMeetingId: null,
        dgroupInvitations: { none: { status: 'pending' } },
        id: { not: 'leader' },
        OR: [
          { firstName: match },
          { lastName: match },
          { email: match },
          { mobileNumber: match },
          { membershipId: match },
        ],
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      take: 8,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        membershipId: true,
      },
    });
  });

  it('assigns a free member without creating an invitation', async () => {
    const prisma = assignPrisma();
    const result = await service(prisma).assign(undefined, 'meet1', { memberId: ' m2 ' });

    expect(prisma.member.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'm2',
        status: 'approved',
        dgroupMeetingId: null,
        dgroupInvitations: { none: { status: 'pending' } },
      },
      data: { dgroupMeetingId: 'meet1' },
    });
    expect(prisma.dgroupInvitation.create).not.toHaveBeenCalled();
    expect(result).toEqual({
      id: 'm2',
      firstName: 'Ana',
      lastName: 'Cruz',
      membershipId: 'TNC-00002-26',
    });
  });

  it('rejects an assign when the meeting is missing', async () => {
    const prisma = assignPrisma(availableMember, null);
    await expect(
      service(prisma).assign(undefined, 'missing', { memberId: 'm2' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.member.updateMany).not.toHaveBeenCalled();
  });

  it('rejects an assign when the member is missing', async () => {
    const prisma = assignPrisma(null);
    await expect(
      service(prisma).assign(undefined, 'meet1', { memberId: 'm2' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.member.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    ['the meeting leader', { ...availableMember, id: 'leader' }, 'leader'],
    [
      'pending membership',
      { ...availableMember, status: 'pending' },
      'Only an approved member',
    ],
    [
      'already attending',
      { ...availableMember, dgroupMeetingId: 'other' },
      'belongs',
    ],
    [
      'already invited',
      { ...availableMember, dgroupInvitations: [{ id: 'inv' }] },
      'pending',
    ],
  ])(
    'rejects an assign when the member is %s',
    async (_label, member, message) => {
      const prisma = assignPrisma(member);
      await expect(
        service(prisma).assign(undefined, 'meet1', { memberId: 'm2' }),
      ).rejects.toThrow(message);
      expect(prisma.member.updateMany).not.toHaveBeenCalled();
    },
  );

  it('assigns a member who leads a different meeting', async () => {
    const prisma = assignPrisma({
      ...availableMember,
      dgroupMeetings: [{ id: 'led' }],
    });

    await expect(
      service(prisma).assign(undefined, 'meet1', { memberId: 'm2' }),
    ).resolves.toEqual({
      id: 'm2',
      firstName: 'Ana',
      lastName: 'Cruz',
      membershipId: 'TNC-00002-26',
    });
    expect(prisma.member.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'm2',
        status: 'approved',
        dgroupMeetingId: null,
        dgroupInvitations: { none: { status: 'pending' } },
      },
      data: { dgroupMeetingId: 'meet1' },
    });
  });

  it('rejects an assign that loses a race', async () => {
    const prisma = assignPrisma();
    prisma.member.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      service(prisma).assign(undefined, 'meet1', { memberId: 'm2' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('creates a pending invitation without assigning the meeting', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'inv1',
      meetingId: 'meet1',
      memberId: 'm2',
      status: 'pending',
    });
    const prisma = assignPrisma();
    prisma.dgroupInvitation.create = create;
    const result = await service(prisma).invite(undefined, 'meet1', { memberId: 'm2' });

    expect(create).toHaveBeenCalledWith({
      data: { meetingId: 'meet1', memberId: 'm2', status: 'pending' },
      select: { id: true, meetingId: true, memberId: true, status: true },
    });
    expect(prisma.member.updateMany).not.toHaveBeenCalled();
    expect(result.status).toBe('pending');
  });

  it('records a pending dgroup request without assigning the meeting', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'inv2',
      meetingId: 'meet1',
      memberId: 'm2',
      status: 'pending',
    });
    const prisma = {
      dgroupMeeting: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'meet1',
          leader: { isDgroupLeader: true, status: 'approved' },
        }),
      },
      member: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'm2',
          status: 'pending',
          dgroupMeetingId: null,
          dgroupInvitations: [],
        }),
      },
      dgroupInvitation: { create },
    };

    const result = await service(prisma).requestPending(undefined, 'meet1', {
      memberId: ' m2 ',
    });

    expect(prisma.dgroupMeeting.findUnique).toHaveBeenCalledWith({
      where: { id: 'meet1' },
      select: {
        id: true,
        leader: { select: { isDgroupLeader: true, status: true } },
      },
    });
    expect(create).toHaveBeenCalledWith({
      data: { meetingId: 'meet1', memberId: 'm2', status: 'pending' },
      select: { id: true, meetingId: true, memberId: true, status: true },
    });
    expect(result.status).toBe('pending');
  });

  it.each([
    [
      'approved',
      {
        id: 'm2',
        status: 'approved',
        dgroupMeetingId: null,
        dgroupInvitations: [],
      },
      ConflictException,
      'pending registration',
    ],
    [
      'already invited',
      {
        id: 'm2',
        status: 'pending',
        dgroupMeetingId: null,
        dgroupInvitations: [{ id: 'inv' }],
      },
      ConflictException,
      'pending dgroup invitation',
    ],
  ])(
    'rejects a pending request when the member is %s',
    async (_label, member, error, message) => {
      const create = vi.fn();
      const prisma = {
        dgroupMeeting: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'meet1',
            leader: { isDgroupLeader: true, status: 'approved' },
          }),
        },
        member: { findUnique: vi.fn().mockResolvedValue(member) },
        dgroupInvitation: { create },
      };

      await expect(
        service(prisma).requestPending(undefined, 'meet1', { memberId: 'm2' }),
      ).rejects.toBeInstanceOf(error);
      await expect(
        service(prisma).requestPending(undefined, 'meet1', { memberId: 'm2' }),
      ).rejects.toThrow(message);
      expect(create).not.toHaveBeenCalled();
    },
  );

  it('rejects a pending request when the meeting cannot be joined', async () => {
    const create = vi.fn();
    const prisma = {
      dgroupMeeting: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'meet1',
          leader: { isDgroupLeader: false, status: 'approved' },
        }),
      },
      member: { findUnique: vi.fn() },
      dgroupInvitation: { create },
    };

    await expect(
      service(prisma).requestPending(undefined, 'meet1', { memberId: 'm2' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.member.findUnique).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('turns a second pending invite into a conflict', async () => {
    const prisma = assignPrisma();
    prisma.dgroupInvitation.create = vi
      .fn()
      .mockRejectedValue({ code: 'P2002' });
    await expect(
      service(prisma).invite(undefined, 'meet1', { memberId: 'm2' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.member.updateMany).not.toHaveBeenCalled();
  });

  it('accepts a pending invitation and assigns the meeting', async () => {
    const prisma = withTransaction({
      dgroupInvitation: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'inv1',
          meetingId: 'meet1',
          memberId: 'm2',
          status: 'pending',
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      member: {
        findUnique: vi.fn().mockResolvedValue({ dgroupMeetingId: null }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    });

    const result = await service(prisma).accept(undefined, 'inv1');

    expect(prisma.dgroupInvitation.updateMany).toHaveBeenCalledWith({
      where: { id: 'inv1', status: 'pending' },
      data: { status: 'accepted' },
    });
    expect(prisma.member.updateMany).toHaveBeenCalledWith({
      where: { id: 'm2', dgroupMeetingId: null },
      data: { dgroupMeetingId: 'meet1' },
    });
    expect(result).toEqual({
      id: 'inv1',
      meetingId: 'meet1',
      memberId: 'm2',
      status: 'accepted',
    });
  });

  it('does not accept an invitation for a member who was assigned already', async () => {
    const prisma = withTransaction({
      dgroupInvitation: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'inv1',
          meetingId: 'meet1',
          memberId: 'm2',
          status: 'pending',
        }),
        updateMany: vi.fn(),
      },
      member: {
        findUnique: vi.fn().mockResolvedValue({ dgroupMeetingId: 'other' }),
        updateMany: vi.fn(),
      },
    });

    await expect(service(prisma).accept(undefined, 'inv1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.dgroupInvitation.updateMany).not.toHaveBeenCalled();
    expect(prisma.member.updateMany).not.toHaveBeenCalled();
  });

  it('rejects a pending invitation without assigning a meeting', async () => {
    const prisma = withTransaction({
      dgroupInvitation: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'inv1',
          meetingId: 'meet1',
          memberId: 'm2',
          status: 'pending',
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      member: { updateMany: vi.fn() },
    });

    const result = await service(prisma).reject(undefined, 'inv1');

    expect(prisma.dgroupInvitation.updateMany).toHaveBeenCalledWith({
      where: { id: 'inv1', status: 'pending' },
      data: { status: 'rejected' },
    });
    expect(prisma.member.updateMany).not.toHaveBeenCalled();
    expect(result.status).toBe('rejected');
  });

  it('leaves a closed invitation unchanged', async () => {
    const prisma = withTransaction({
      dgroupInvitation: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'inv1',
          meetingId: 'meet1',
          memberId: 'm2',
          status: 'rejected',
        }),
        updateMany: vi.fn(),
      },
    });
    const dgroup = service(prisma);

    await expect(dgroup.accept(undefined, 'inv1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    await expect(dgroup.reject(undefined, 'inv1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.dgroupInvitation.updateMany).not.toHaveBeenCalled();
  });

  it('returns not found for an unknown invitation', async () => {
    const prisma = withTransaction({
      dgroupInvitation: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    });
    const dgroup = service(prisma);

    await expect(dgroup.accept(undefined, 'missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(dgroup.reject(undefined, 'missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('moves an approved member to another meeting', async () => {
    const prisma = {
      dgroupMeeting: {
        findUnique: vi.fn().mockResolvedValue({ id: 'meet2', leaderId: 'leader' }),
      },
      member: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };

    await expect(
      service(prisma).moveMember(undefined, 'meet1', 'm2', { meetingId: ' meet2 ' }),
    ).resolves.toEqual({ moved: true });
    expect(prisma.dgroupMeeting.findUnique).toHaveBeenCalledWith({
      where: { id: 'meet2' },
      select: { id: true, leaderId: true },
    });
    expect(prisma.member.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'm2',
        dgroupMeetingId: 'meet1',
        status: 'approved',
      },
      data: { dgroupMeetingId: 'meet2' },
    });
  });

  it('rejects a move when the member is not in the source meeting', async () => {
    const prisma = {
      dgroupMeeting: {
        findUnique: vi.fn().mockResolvedValue({ id: 'meet2', leaderId: 'leader' }),
      },
      member: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    };

    await expect(
      service(prisma).moveMember(undefined, 'meet1', 'm2', { meetingId: 'meet2' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.member.updateMany).toHaveBeenCalled();
  });

  it('rejects a move to the same meeting or to a meeting the member leads', async () => {
    const updateMany = vi.fn();
    const findUnique = vi.fn().mockResolvedValue({
      id: 'meet2',
      leaderId: 'm2',
    });
    const prisma = {
      dgroupMeeting: { findUnique },
      member: { updateMany },
    };

    await expect(
      service(prisma).moveMember(undefined, 'meet1', 'm2', { meetingId: 'meet1' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service(prisma).moveMember(undefined, 'meet1', 'm2', { meetingId: 'meet2' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(updateMany).not.toHaveBeenCalled();
    expect(findUnique).toHaveBeenCalledTimes(1);
  });

  it('unassigns a member from a meeting', async () => {
    const prisma = {
      dgroupMeeting: { findUnique: vi.fn().mockResolvedValue(meeting) },
      member: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };

    await expect(service(prisma).unassign(undefined, 'meet1', 'm2')).resolves.toEqual({
      removed: true,
    });
    expect(prisma.member.updateMany).toHaveBeenCalledWith({
      where: { id: 'm2', dgroupMeetingId: 'meet1' },
      data: { dgroupMeetingId: null },
    });
  });

  it('rejects an unassign when the meeting is missing', async () => {
    const prisma = {
      dgroupMeeting: { findUnique: vi.fn().mockResolvedValue(null) },
      member: { updateMany: vi.fn() },
    };

    await expect(
      service(prisma).unassign(undefined, 'missing', 'm2'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.member.updateMany).not.toHaveBeenCalled();
  });

  it('deletes a meeting that has no members', async () => {
    const prisma = {
      dgroupMeeting: {
        findUnique: vi.fn().mockResolvedValue(meeting),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };

    await expect(service(prisma).deleteMeeting(undefined, 'meet1')).resolves.toEqual({
      deleted: true,
    });
    expect(prisma.dgroupMeeting.deleteMany).toHaveBeenCalledWith({
      where: { id: 'meet1', members: { none: {} } },
    });
  });

  it('rejects a delete when the meeting still has members', async () => {
    const prisma = {
      dgroupMeeting: {
        findUnique: vi.fn().mockResolvedValue(meeting),
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    };

    await expect(service(prisma).deleteMeeting(undefined, 'meet1')).rejects.toThrow(
      'This meeting still has members. Remove them before deleting it.',
    );
    expect(prisma.dgroupMeeting.deleteMany).toHaveBeenCalledWith({
      where: { id: 'meet1', members: { none: {} } },
    });
  });

  it('rejects a delete when the meeting is missing', async () => {
    const prisma = {
      dgroupMeeting: {
        findUnique: vi.fn().mockResolvedValue(null),
        deleteMany: vi.fn(),
      },
    };

    await expect(
      service(prisma).deleteMeeting(undefined, 'missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.dgroupMeeting.deleteMany).not.toHaveBeenCalled();
  });

  it('rejects an unassign when the member is not in that meeting', async () => {
    const prisma = {
      dgroupMeeting: { findUnique: vi.fn().mockResolvedValue(meeting) },
      member: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    };

    await expect(service(prisma).unassign(undefined, 'meet1', 'm2')).rejects.toThrow(
      'This member is not in this meeting.',
    );
    expect(prisma.member.updateMany).toHaveBeenCalledWith({
      where: { id: 'm2', dgroupMeetingId: 'meet1' },
      data: { dgroupMeetingId: null },
    });
  });
});
