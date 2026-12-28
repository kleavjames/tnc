import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { MembersService } from './members.service.js';

function service(
  prisma: object,
  telnyx: { sendSms: (...args: never[]) => unknown } = { sendSms: vi.fn() },
) {
  const db = prisma as { glc?: { findMany: unknown } };
  if (!db.glc) {
    db.glc = { findMany: vi.fn().mockResolvedValue([]) };
  }
  return new MembersService(prisma as never, telnyx as never);
}

function withTransaction<T extends object>(prisma: T) {
  return {
    ...prisma,
    $transaction: (callback: (tx: T) => Promise<unknown>) => callback(prisma),
  };
}

function dgroupRequest(invitation: { id: string; meetingId: string } | null) {
  return {
    findFirst: vi.fn().mockResolvedValue(invitation),
    updateMany: vi.fn().mockResolvedValue({ count: 1 }),
  };
}

const approvedRow = {
  id: 'm1',
  birthdate: new Date('1994-06-12T00:00:00.000Z'),
  createdAt: new Date('2026-11-11T00:00:00.000Z'),
  status: 'approved' as const,
};

const body = {
  firstName: 'Mara',
  lastName: 'Santos',
  mobileNumber: '09171234567',
  birthdate: '1994-06-12',
  gender: 'female',
  civilStatus: 'married',
  branchId: 'b1',
};

describe('MembersService', () => {
  it('creates a pending member with the Member role', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'm1',
      membershipId: null,
      status: 'pending',
    });
    const result = await service(
      withTransaction({
        churchBranch: { findUnique: vi.fn().mockResolvedValue({ id: 'b1' }) },
        role: { findUnique: vi.fn().mockResolvedValue({ id: 'r1' }) },
        member: { findFirst: vi.fn().mockResolvedValue(null), create },
        dgroupInvitation: { create: vi.fn() },
      }),
    ).create({ ...body, status: 'approved', roles: ['admin'] });

    expect(create).toHaveBeenCalledTimes(1);
    const { data } = create.mock.calls[0][0];
    expect(data.status).toBe('pending');
    expect(data.membershipId).toBeUndefined();
    expect(data.roles).toEqual({ connect: { id: 'r1' } });
    expect(data.dgroupMeetings).toBeUndefined();
    expect(data.dgroupMeetingId).toBeUndefined();
    expect(result).toEqual({
      id: 'm1',
      membershipId: null,
      status: 'pending',
    });
  });

  it('creates a dgroup registrant as pending', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'm1',
      membershipId: null,
      status: 'pending',
    });
    const result = await service(
      withTransaction({
        churchBranch: { findUnique: vi.fn().mockResolvedValue({ id: 'b1' }) },
        role: { findUnique: vi.fn().mockResolvedValue({ id: 'r1' }) },
        member: { findFirst: vi.fn().mockResolvedValue(null), create },
        dgroupInvitation: { create: vi.fn() },
      }),
    ).create({ ...body, membershipType: 'dgroup' });

    const { data } = create.mock.calls[0][0];
    expect(data.status).toBe('pending');
    expect(data.membershipType).toBe('dgroup');
    expect(result).toEqual({
      id: 'm1',
      membershipId: null,
      status: 'pending',
    });
  });

  it('creates the leader meetings with the member', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'm1' });
    await service(
      withTransaction({
        churchBranch: { findUnique: vi.fn().mockResolvedValue({ id: 'b1' }) },
        role: { findUnique: vi.fn().mockResolvedValue(null) },
        member: { findFirst: vi.fn().mockResolvedValue(null), create },
        dgroupInvitation: { create: vi.fn() },
      }),
    ).create({
      ...body,
      isDgroupLeader: true,
      dgroupMeetings: [{ name: 'Youth', days: ['friday'], time: '19:00' }],
    });

    const { data } = create.mock.calls[0][0];
    expect(data.roles).toBeUndefined();
    expect(data.dgroupMeetings).toEqual({
      create: [
        { name: 'Youth', description: '', days: ['friday'], time: '19:00' },
      ],
    });
  });

  it('stores a pending dgroup request without assigning the meeting', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'm1',
      membershipId: null,
      status: 'pending',
    });
    const invite = vi.fn().mockResolvedValue({ id: 'inv1' });
    const prisma = withTransaction({
      churchBranch: { findUnique: vi.fn().mockResolvedValue({ id: 'b1' }) },
      role: { findUnique: vi.fn().mockResolvedValue({ id: 'r1' }) },
      member: { findFirst: vi.fn().mockResolvedValue(null), create },
      dgroupMeeting: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'meet1',
          leader: { isDgroupLeader: true, status: 'approved' },
        }),
      },
      dgroupInvitation: { create: invite },
    });

    await service(prisma).create({ ...body, dgroupMeetingId: ' meet1 ' });

    expect(create.mock.calls[0][0].data.dgroupMeetingId).toBeUndefined();
    expect(invite).toHaveBeenCalledWith({
      data: { meetingId: 'meet1', memberId: 'm1', status: 'pending' },
    });
  });

  it('rejects a meeting that is not led by an approved dgroup leader', async () => {
    const create = vi.fn();
    const prisma = {
      churchBranch: { findUnique: vi.fn().mockResolvedValue({ id: 'b1' }) },
      member: { findFirst: vi.fn().mockResolvedValue(null), create },
      dgroupMeeting: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'meet1',
          leader: { isDgroupLeader: true, status: 'pending' },
        }),
      },
    };

    await expect(
      service(prisma).create({ ...body, dgroupMeetingId: 'meet1' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a registration when the first and last name already exist', async () => {
    const create = vi.fn();
    const findFirst = vi.fn().mockResolvedValue({ id: 'existing' });
    await expect(
      service({
        churchBranch: { findUnique: vi.fn().mockResolvedValue({ id: 'b1' }) },
        role: { findUnique: vi.fn().mockResolvedValue({ id: 'r1' }) },
        member: { findFirst, create },
      }).create({ ...body, firstName: ' mara ', lastName: ' santos ' }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(findFirst).toHaveBeenCalledWith({
      where: {
        firstName: { equals: 'mara', mode: 'insensitive' },
        lastName: { equals: 'santos', mode: 'insensitive' },
      },
      select: { id: true },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('creates an approved dgroup member without a membership id', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'm1',
      membershipId: null,
      status: 'approved',
      membershipType: 'dgroup',
    });
    const invite = vi.fn();
    const result = await service(
      withTransaction({
        churchBranch: { findUnique: vi.fn().mockResolvedValue({ id: 'b1' }) },
        role: { findUnique: vi.fn().mockResolvedValue({ id: 'r1' }) },
        member: { findFirst: vi.fn().mockResolvedValue(null), create },
        dgroupInvitation: { create: invite },
      }),
    ).createAccepted(undefined, {
      ...body,
      membershipType: 'member',
      status: 'pending',
    });

    const { data } = create.mock.calls[0][0];
    expect(data.status).toBe('approved');
    expect(data.membershipType).toBe('dgroup');
    expect(data.membershipId).toBeUndefined();
    expect(data.roles).toEqual({ connect: { id: 'r1' } });
    expect(data.dgroupMeeting).toBeUndefined();
    expect(invite).not.toHaveBeenCalled();
    expect(result).toEqual({
      id: 'm1',
      membershipId: null,
      status: 'approved',
      membershipType: 'dgroup',
    });
  });

  it('places an admin-created member in the chosen meeting', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'm1',
      membershipId: null,
      status: 'approved',
    });
    const invite = vi.fn();
    await service(
      withTransaction({
        churchBranch: { findUnique: vi.fn().mockResolvedValue({ id: 'b1' }) },
        role: { findUnique: vi.fn().mockResolvedValue({ id: 'r1' }) },
        member: { findFirst: vi.fn().mockResolvedValue(null), create },
        dgroupMeeting: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'meet1',
            leader: { isDgroupLeader: true, status: 'approved' },
          }),
        },
        dgroupInvitation: { create: invite },
      }),
    ).createAccepted(undefined, { ...body, dgroupMeetingId: ' meet1 ' });

    expect(create.mock.calls[0][0].data.dgroupMeetingId).toBe('meet1');
    expect(create.mock.calls[0][0].data.membershipId).toBeUndefined();
    expect(invite).not.toHaveBeenCalled();
  });

  it('creates leader meetings for an admin-created member', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'm1',
      membershipId: null,
      status: 'approved',
    });
    await service(
      withTransaction({
        churchBranch: { findUnique: vi.fn().mockResolvedValue({ id: 'b1' }) },
        role: { findUnique: vi.fn().mockResolvedValue(null) },
        member: { findFirst: vi.fn().mockResolvedValue(null), create },
        dgroupInvitation: { create: vi.fn() },
      }),
    ).createAccepted(undefined, {
      ...body,
      isDgroupLeader: true,
      dgroupMeetings: [{ name: 'Youth', days: ['friday'], time: '19:00' }],
    });

    const { data } = create.mock.calls[0][0];
    expect(data.membershipType).toBe('dgroup');
    expect(data.status).toBe('approved');
    expect(data.dgroupMeetings).toEqual({
      create: [
        { name: 'Youth', description: '', days: ['friday'], time: '19:00' },
      ],
    });
  });

  it('rejects an unknown branch without creating a member', async () => {
    const create = vi.fn();
    await expect(
      service({
        churchBranch: { findUnique: vi.fn().mockResolvedValue(null) },
        member: { create },
      }).create(body),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('creates a pending member invited to the leader meeting in the leader branch', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'm1',
      membershipId: null,
      status: 'pending',
    });
    const invite = vi.fn().mockResolvedValue({ id: 'inv1' });
    const result = await service(
      withTransaction({
        role: { findUnique: vi.fn().mockResolvedValue({ id: 'r1' }) },
        member: { findFirst: vi.fn().mockResolvedValue(null), create },
        dgroupMeeting: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'meet1',
            leader: {
              isDgroupLeader: true,
              status: 'approved',
              branchId: 'b-a',
            },
          }),
        },
        dgroupInvitation: { create: invite },
      }),
    ).createPendingInMeeting('b-a', {
      ...body,
      branchId: 'b-b',
      dgroupMeetingId: 'meet1',
    });

    const { data } = create.mock.calls[0][0];
    expect(data.branchId).toBe('b-a');
    expect(data.status).toBe('pending');
    expect(data.membershipType).toBe('dgroup');
    expect(data.dgroupMeetingId).toBeUndefined();
    expect(invite).toHaveBeenCalledWith({
      data: { meetingId: 'meet1', memberId: 'm1', status: 'pending' },
    });
    expect(result).toEqual({ id: 'm1', membershipId: null, status: 'pending' });
  });

  it('rejects a pending member for a meeting outside the branch scope', async () => {
    const create = vi.fn();
    await expect(
      service({
        member: { findFirst: vi.fn().mockResolvedValue(null), create },
        dgroupMeeting: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'meet1',
            leader: {
              isDgroupLeader: true,
              status: 'approved',
              branchId: 'b-b',
            },
          }),
        },
      }).createPendingInMeeting('b-a', { ...body, dgroupMeetingId: 'meet1' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('requires a meeting for a pending member from a report', async () => {
    const create = vi.fn();
    await expect(
      service({ member: { create } }).createPendingInMeeting(undefined, body),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
  });

  it('assigns a membership id when approving a member who has none', async () => {
    const update = vi.fn().mockResolvedValue({
      ...approvedRow,
      membershipId: 'TNC-00002-26',
      mobileNumber: '09171234567',
    });
    const queryRaw = vi
      .fn()
      .mockResolvedValue([{ membershipId: 'TNC-00002-26' }]);
    const sendSms = vi.fn().mockResolvedValue({});
    const prisma = {
      member: {
        findUnique: vi.fn().mockResolvedValue({
          membershipId: null,
          membershipType: 'member',
          status: 'pending',
        }),
        update,
      },
      dgroupInvitation: dgroupRequest(null),
      $queryRaw: queryRaw,
    };
    const member = await service(withTransaction(prisma), { sendSms }).approve(
      undefined,
      'm1',
    );

    expect(queryRaw).toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'm1' },
        data: { status: 'approved', membershipId: 'TNC-00002-26' },
      }),
    );
    expect(member.status).toBe('approved');
    expect(member.membershipId).toBe('TNC-00002-26');
    expect(member.birthdate).toBe('1994-06-12');
    expect(sendSms).toHaveBeenCalledWith(
      '09171234567',
      'Your TNC membership is approved. Your membership ID is TNC-00002-26.',
    );
  });

  it('approves a member without replacing an existing membership id', async () => {
    const update = vi.fn().mockResolvedValue({
      ...approvedRow,
      membershipId: 'TNC-00001-26',
      mobileNumber: '09171234567',
    });
    const queryRaw = vi.fn();
    const sendSms = vi.fn();
    const prisma = {
      member: {
        findUnique: vi.fn().mockResolvedValue({
          membershipId: 'TNC-00001-26',
          membershipType: 'member',
          status: 'pending',
        }),
        update,
      },
      dgroupInvitation: dgroupRequest(null),
      $queryRaw: queryRaw,
    };
    const member = await service(withTransaction(prisma), { sendSms }).approve(
      undefined,
      'm1',
    );

    expect(queryRaw).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'm1' },
        data: { status: 'approved' },
      }),
    );
    expect(member.membershipId).toBe('TNC-00001-26');
    expect(sendSms).toHaveBeenCalledWith(
      '09171234567',
      'Your TNC membership is approved. Your membership ID is TNC-00001-26.',
    );
  });

  it('approves a dgroup registrant without a membership id', async () => {
    const update = vi.fn().mockResolvedValue({
      ...approvedRow,
      membershipId: null,
      membershipType: 'dgroup',
      mobileNumber: '09171234567',
    });
    const queryRaw = vi.fn();
    const sendSms = vi.fn();
    const prisma = {
      member: {
        findUnique: vi.fn().mockResolvedValue({
          membershipId: null,
          membershipType: 'dgroup',
          status: 'pending',
        }),
        update,
      },
      dgroupInvitation: dgroupRequest(null),
      $queryRaw: queryRaw,
    };

    const member = await service(withTransaction(prisma), { sendSms }).approve(
      undefined,
      'm1',
    );

    expect(queryRaw).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'm1' },
        data: { status: 'approved' },
      }),
    );
    expect(member.status).toBe('approved');
    expect(member.membershipId).toBeNull();
    expect(sendSms).not.toHaveBeenCalled();
  });

  it('does not text a member who is already approved', async () => {
    const update = vi.fn().mockResolvedValue({
      ...approvedRow,
      membershipId: 'TNC-00001-26',
      mobileNumber: '09171234567',
    });
    const sendSms = vi.fn();
    const prisma = {
      member: {
        findUnique: vi.fn().mockResolvedValue({
          membershipId: 'TNC-00001-26',
          membershipType: 'member',
          status: 'approved',
        }),
        update,
      },
      dgroupInvitation: dgroupRequest(null),
      $queryRaw: vi.fn(),
    };

    await service(withTransaction(prisma), { sendSms }).approve(
      undefined,
      'm1',
    );

    expect(sendSms).not.toHaveBeenCalled();
  });

  it('returns the approved member when the approval text fails', async () => {
    const update = vi.fn().mockResolvedValue({
      ...approvedRow,
      membershipId: 'TNC-00002-26',
      mobileNumber: '09171234567',
    });
    const sendSms = vi.fn().mockRejectedValue(new Error('Telnyx down'));
    const prisma = {
      member: {
        findUnique: vi.fn().mockResolvedValue({
          membershipId: null,
          membershipType: 'member',
          status: 'pending',
        }),
        update,
      },
      dgroupInvitation: dgroupRequest(null),
      $queryRaw: vi.fn().mockResolvedValue([{ membershipId: 'TNC-00002-26' }]),
    };

    const member = await service(withTransaction(prisma), { sendSms }).approve(
      undefined,
      'm1',
    );

    expect(member.membershipId).toBe('TNC-00002-26');
    expect(member.status).toBe('approved');
  });

  it('approves a registration and assigns the pending meeting', async () => {
    const update = vi.fn().mockResolvedValue({
      ...approvedRow,
      membershipId: 'TNC-00002-26',
      mobileNumber: '09171234567',
    });
    const invitation = dgroupRequest({ id: 'inv1', meetingId: 'meet1' });
    const prisma = {
      member: {
        findUnique: vi.fn().mockResolvedValue({
          membershipId: null,
          membershipType: 'member',
          status: 'pending',
          dgroupMeetingId: null,
        }),
        update,
      },
      dgroupInvitation: invitation,
      $queryRaw: vi.fn().mockResolvedValue([{ membershipId: 'TNC-00002-26' }]),
    };

    const member = await service(withTransaction(prisma), {
      sendSms: vi.fn().mockResolvedValue({}),
    }).approve(undefined, 'm1');

    expect(invitation.updateMany).toHaveBeenCalledWith({
      where: { id: 'inv1', status: 'pending' },
      data: { status: 'accepted' },
    });
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          status: 'approved',
          membershipId: 'TNC-00002-26',
          dgroupMeeting: { connect: { id: 'meet1' } },
        },
      }),
    );
    expect(member.status).toBe('approved');
  });

  it('approves a registration after the meeting request was declined', async () => {
    const update = vi.fn().mockResolvedValue({
      ...approvedRow,
      membershipId: 'TNC-00002-26',
      mobileNumber: '09171234567',
    });
    const invitation = dgroupRequest(null);
    const prisma = {
      member: {
        findUnique: vi.fn().mockResolvedValue({
          membershipId: null,
          membershipType: 'member',
          status: 'pending',
          dgroupMeetingId: null,
        }),
        update,
      },
      dgroupInvitation: invitation,
      $queryRaw: vi.fn().mockResolvedValue([{ membershipId: 'TNC-00002-26' }]),
    };

    await service(withTransaction(prisma), {
      sendSms: vi.fn().mockResolvedValue({}),
    }).approve(undefined, 'm1');

    expect(invitation.updateMany).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { status: 'approved', membershipId: 'TNC-00002-26' },
      }),
    );
  });

  it('assigns a membership id when an approved dgroup person becomes a member', async () => {
    const update = vi.fn().mockResolvedValue({
      ...approvedRow,
      membershipId: 'TNC-00003-26',
      membershipType: 'member',
      mobileNumber: '09171234567',
    });
    const queryRaw = vi
      .fn()
      .mockResolvedValue([{ membershipId: 'TNC-00003-26' }]);
    const sendSms = vi.fn().mockResolvedValue({});
    const prisma = {
      member: {
        findUnique: vi.fn().mockResolvedValue({
          membershipId: null,
          status: 'approved',
        }),
        update,
      },
      $queryRaw: queryRaw,
    };

    const member = await service(withTransaction(prisma), { sendSms }).update(
      undefined,
      'm1',
      { membershipType: 'member' },
    );

    expect(queryRaw).toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'm1' },
        data: { membershipType: 'member', membershipId: 'TNC-00003-26' },
      }),
    );
    expect(member.membershipId).toBe('TNC-00003-26');
    expect(sendSms).toHaveBeenCalledWith(
      '09171234567',
      'Your TNC membership is approved. Your membership ID is TNC-00003-26.',
    );
  });

  it('changes a pending dgroup person to member without a membership id', async () => {
    const update = vi.fn().mockResolvedValue({
      ...approvedRow,
      status: 'pending',
      membershipId: null,
      membershipType: 'member',
      mobileNumber: '09171234567',
    });
    const queryRaw = vi.fn();
    const sendSms = vi.fn();
    const prisma = {
      member: {
        findUnique: vi.fn().mockResolvedValue({
          membershipId: null,
          status: 'pending',
        }),
        update,
      },
      $queryRaw: queryRaw,
    };

    const member = await service(withTransaction(prisma), { sendSms }).update(
      undefined,
      'm1',
      { membershipType: 'member' },
    );

    expect(queryRaw).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'm1' },
        data: { membershipType: 'member' },
      }),
    );
    expect(member.membershipId).toBeNull();
    expect(sendSms).not.toHaveBeenCalled();
  });

  it('deletes a rejected member', async () => {
    const deleteMember = vi.fn().mockResolvedValue({});
    const sendSms = vi.fn();
    const result = await service(
      { member: { delete: deleteMember } },
      { sendSms },
    ).reject(undefined, 'm1');

    expect(deleteMember).toHaveBeenCalledWith({ where: { id: 'm1' } });
    expect(sendSms).not.toHaveBeenCalled();
    expect(result).toEqual({ deleted: true });
  });

  it('filters the list by status and search', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await service({ member: { findMany } }).list(undefined, {
      status: 'pending',
      search: 'mar',
    });

    const { where } = findMany.mock.calls[0][0];
    expect(where.status).toBe('pending');
    expect(where.OR).toHaveLength(5);
  });

  it('lists the dgroup leader and current GLC session', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        ...approvedRow,
        firstName: 'Mara',
        lastName: 'Santos',
        dgroupMeeting: {
          id: 'meet1',
          name: 'Youth',
          days: ['friday'],
          time: '19:00',
          leader: { firstName: 'Ana', lastName: 'Cruz' },
        },
        dgroupInvitations: [],
        glcProgress: { sessions: [{ sessionId: 's1' }] },
      },
    ]);
    const curriculum = [
      {
        level: 1,
        books: [
          {
            number: 1,
            sessions: [
              { id: 's1', number: 1 },
              { id: 's2', number: 2 },
            ],
          },
          {
            number: 2,
            sessions: [{ id: 's3', number: 1 }],
          },
        ],
      },
    ];

    const [member] = await service({
      member: { findMany },
      glc: { findMany: vi.fn().mockResolvedValue(curriculum) },
    }).list(undefined, { status: 'approved' });

    expect(member?.dgroupMeeting?.leader).toEqual({
      firstName: 'Ana',
      lastName: 'Cruz',
    });
    expect(member?.glc).toEqual({
      completed: false,
      level: 1,
      book: 1,
      session: 2,
    });
  });

  it('marks an unexpired leader report link as active', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        ...approvedRow,
        dgroupMeeting: null,
        dgroupInvitations: [],
        glcProgress: null,
        leaderReportLink: { expiresAt: new Date(Date.now() + 60_000) },
      },
    ]);

    const [member] = await service({ member: { findMany } }).list(undefined, {
      status: 'approved',
    });

    expect(member?.reportLinkActive).toBe(true);
  });

  it('marks an expired or missing leader report link as inactive', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        ...approvedRow,
        id: 'expired',
        dgroupMeeting: null,
        dgroupInvitations: [],
        glcProgress: null,
        leaderReportLink: { expiresAt: new Date(Date.now() - 60_000) },
      },
      {
        ...approvedRow,
        id: 'missing',
        dgroupMeeting: null,
        dgroupInvitations: [],
        glcProgress: null,
        leaderReportLink: null,
      },
    ]);

    const members = await service({ member: { findMany } }).list(undefined, {
      status: 'approved',
    });

    expect(members.map((member) => member.reportLinkActive)).toEqual([
      false,
      false,
    ]);
  });

  it('returns a completed GLC summary when every session is attended', async () => {
    const findUnique = vi.fn().mockResolvedValue({
      ...approvedRow,
      dgroupMeeting: null,
      dgroupInvitations: [],
      glcProgress: { sessions: [{ sessionId: 's1' }, { sessionId: 's2' }] },
    });
    const curriculum = [
      {
        level: 1,
        books: [
          {
            number: 1,
            sessions: [
              { id: 's1', number: 1 },
              { id: 's2', number: 2 },
            ],
          },
        ],
      },
    ];

    const member = await service({
      member: { findUnique },
      glc: { findMany: vi.fn().mockResolvedValue(curriculum) },
    }).get(undefined, 'm1');

    expect(member.glc).toEqual({
      completed: true,
      level: 1,
      book: 1,
      session: 2,
    });
  });

  it('returns no GLC summary when the member has not started', async () => {
    const findUnique = vi.fn().mockResolvedValue({
      ...approvedRow,
      dgroupMeeting: null,
      dgroupInvitations: [],
      glcProgress: null,
    });

    const member = await service({
      member: { findUnique },
      glc: { findMany: vi.fn().mockResolvedValue([]) },
    }).get(undefined, 'm1');

    expect(member.glc).toBeNull();
  });

  it('returns not found when the member is missing', async () => {
    const missing = { code: 'P2025' };
    const prisma = {
      member: {
        findUnique: vi.fn().mockResolvedValue(null),
        update: vi.fn().mockRejectedValue(missing),
        delete: vi.fn().mockRejectedValue(missing),
      },
    };
    const members = service(withTransaction(prisma));

    await expect(members.get(undefined, 'x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(members.approve(undefined, 'x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(members.reject(undefined, 'x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(members.remove(undefined, 'x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('limits the list to the branch scope', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    await service({ member: { findMany } }).list('b-a', { branchId: 'b-b' });

    expect(findMany.mock.calls[0][0].where.branchId).toBe('b-a');
  });

  it('hides a member from another branch', async () => {
    const update = vi.fn();
    const deleteMember = vi.fn();
    const members = service(
      withTransaction({
        member: {
          findUnique: vi.fn().mockResolvedValue({
            ...approvedRow,
            branchId: 'b-b',
            branch: { id: 'b-b', name: 'TNC', branch: 'B' },
          }),
          update,
          delete: deleteMember,
        },
      }),
    );

    await expect(members.get('b-a', 'm1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      members.update('b-a', 'm1', { firstName: 'Ana' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(members.approve('b-a', 'm1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(members.remove('b-a', 'm1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(update).not.toHaveBeenCalled();
    expect(deleteMember).not.toHaveBeenCalled();
  });

  it('refuses to move a member to another branch', async () => {
    const update = vi.fn();
    const members = service({
      member: {
        findUnique: vi.fn().mockResolvedValue({ branchId: 'b-a' }),
        update,
      },
    });

    await expect(
      members.update('b-a', 'm1', { branchId: 'b-b' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(update).not.toHaveBeenCalled();
  });

  it('creates an admin entry in the admin branch', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'm1' });
    const churchBranch = {
      findUnique: vi.fn().mockResolvedValue({ id: 'b-a' }),
    };
    await service(
      withTransaction({
        churchBranch,
        role: { findUnique: vi.fn().mockResolvedValue(null) },
        member: { findFirst: vi.fn().mockResolvedValue(null), create },
      }),
    ).createAccepted('b-a', { ...body, branchId: 'b-b' });

    expect(create.mock.calls[0][0].data.branchId).toBe('b-a');
  });

  describe('life stage', () => {
    beforeEach(() => {
      vi.useFakeTimers({ now: new Date('2026-12-28T04:00:00.000Z') });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it.each(['create', 'createAccepted', 'createPendingInMeeting'] as const)(
      '%s saves it from birthdate and civil status',
      async (method) => {
        const create = vi.fn().mockResolvedValue({ id: 'm1' });
        const members = service(
          withTransaction({
            churchBranch: {
              findUnique: vi.fn().mockResolvedValue({ id: 'b1' }),
            },
            role: { findUnique: vi.fn().mockResolvedValue(null) },
            member: { findFirst: vi.fn().mockResolvedValue(null), create },
            dgroupMeeting: {
              findUnique: vi.fn().mockResolvedValue({
                id: 'd1',
                leader: {
                  isDgroupLeader: true,
                  status: 'approved',
                  branchId: 'b1',
                },
              }),
            },
            dgroupInvitation: { create: vi.fn() },
          }),
        );
        const input = { ...body, dgroupMeetingId: 'd1', lifeStage: 'kids' };
        if (method === 'create') {
          await members.create(input);
        } else {
          await members[method](undefined, input);
        }

        expect(create.mock.calls[0][0].data.lifeStage).toBe('young_married');
      },
    );

    function updating() {
      const update = vi.fn().mockResolvedValue(approvedRow);
      const findUnique = vi.fn().mockResolvedValue({
        birthdate: new Date('1994-06-12T00:00:00.000Z'),
        civilStatus: 'single',
      });
      return {
        update,
        findUnique,
        members: service({ member: { update, findUnique } }),
      };
    }

    it.each([
      [{ civilStatus: 'married' }, 'young_married'],
      [{ birthdate: '1960-01-01' }, 'seniors'],
      [{ birthdate: '2010-01-01', civilStatus: 'single' }, 'youth'],
    ])('recalculates when %o is edited', async (edit, expected) => {
      const { members, update } = updating();
      await members.update(undefined, 'm1', edit);
      expect(update.mock.calls[0][0].data.lifeStage).toBe(expected);
    });

    it('leaves it alone on other edits', async () => {
      const { members, update, findUnique } = updating();
      await members.update(undefined, 'm1', { firstName: 'Ana' });
      expect(update.mock.calls[0][0].data).toEqual({ firstName: 'Ana' });
      expect(findUnique).not.toHaveBeenCalled();
    });
  });
});
