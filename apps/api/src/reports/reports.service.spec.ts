import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { hashToken } from '../auth/password.js';
import { REPORT_LINK_TTL_MS, ReportsService } from './reports.service.js';

function service(
  prisma: object,
  dgroup: object = {},
  glc: object = {},
  members: object = {},
) {
  return new ReportsService(
    prisma as never,
    dgroup as never,
    glc as never,
    members as never,
  );
}

const leader = {
  id: 'leader1',
  isDgroupLeader: true,
  status: 'approved' as const,
};

describe('ReportsService', () => {
  it('mints a 7-day link and stores only the token hash', async () => {
    const upsert = vi.fn().mockResolvedValue({});
    const result = await service({
      member: { findUnique: vi.fn().mockResolvedValue(leader) },
      leaderReportLink: { upsert },
    }).mintLink(undefined, 'leader1');

    expect(result.url).toMatch(/^http:\/\/localhost:3000\/report\/.+/);
    const token = result.url.split('/report/')[1] ?? '';
    expect(upsert).toHaveBeenCalledWith({
      where: { leaderId: 'leader1' },
      create: {
        leaderId: 'leader1',
        tokenHash: hashToken(token),
        expiresAt: expect.any(Date),
      },
      update: {
        tokenHash: hashToken(token),
        expiresAt: expect.any(Date),
      },
    });
    const expiresAt = new Date(result.expiresAt).getTime();
    expect(expiresAt).toBeGreaterThan(Date.now() + REPORT_LINK_TTL_MS - 5_000);
    expect(expiresAt).toBeLessThanOrEqual(Date.now() + REPORT_LINK_TTL_MS + 5_000);
  });

  it('replaces the previous token when generating again', async () => {
    const upsert = vi.fn().mockResolvedValue({});
    const reports = service({
      member: { findUnique: vi.fn().mockResolvedValue(leader) },
      leaderReportLink: { upsert },
    });
    const first = await reports.mintLink(undefined, 'leader1');
    const second = await reports.mintLink(undefined, 'leader1');
    expect(first.url).not.toBe(second.url);
    expect(upsert).toHaveBeenCalledTimes(2);
  });

  it('revokes the active link', async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 1 });
    await expect(
      service({
        member: { findUnique: vi.fn().mockResolvedValue(leader) },
        leaderReportLink: { deleteMany },
      }).revokeLink(undefined, 'leader1'),
    ).resolves.toEqual({ revoked: true });
    expect(deleteMany).toHaveBeenCalledWith({ where: { leaderId: 'leader1' } });
  });

  it('rejects an expired public token', async () => {
    await expect(
      service({
        leaderReportLink: {
          findUnique: vi.fn().mockResolvedValue({
            expiresAt: new Date(Date.now() - 1_000),
            leader,
          }),
        },
      }).getPublicReport('expired-token'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not let a token update another leader meeting', async () => {
    const setAttendance = vi.fn();
    await expect(
      service(
        {
          leaderReportLink: {
            findUnique: vi.fn().mockResolvedValue({
              expiresAt: new Date(Date.now() + 60_000),
              leader,
            }),
          },
          dgroupMeeting: {
            findUnique: vi.fn().mockResolvedValue({
              id: 'meet2',
              leaderId: 'other-leader',
            }),
          },
        },
        { setAttendance },
      ).setPublicAttendance('token', 'meet2', {
        memberId: 'm2',
        date: '2026-12-01',
        attended: true,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(setAttendance).not.toHaveBeenCalled();
  });

  it('applies public attendance immediately for the token leader', async () => {
    const setAttendance = vi.fn().mockResolvedValue({ attended: true });
    await expect(
      service(
        {
          leaderReportLink: {
            findUnique: vi.fn().mockResolvedValue({
              expiresAt: new Date(Date.now() + 60_000),
              leader,
            }),
          },
          dgroupMeeting: {
            findUnique: vi.fn().mockResolvedValue({
              id: 'meet1',
              leaderId: 'leader1',
            }),
          },
        },
        { setAttendance },
      ).setPublicAttendance('token', 'meet1', {
        memberId: 'm2',
        date: '2026-12-01',
        attended: true,
      }),
    ).resolves.toEqual({ attended: true });
    expect(setAttendance).toHaveBeenCalledWith(undefined, 'meet1', {
      memberId: 'm2',
      date: '2026-12-01',
      attended: true,
    });
  });

  it('reports the meeting frequency with attendance fitted to its boxes', async () => {
    const person = { id: 'm2', firstName: 'Ana', lastName: 'Cruz' };
    const report = await service({
      member: {
        findUnique: vi.fn().mockResolvedValue(leader),
        findUniqueOrThrow: vi.fn().mockResolvedValue(leader),
        findMany: vi.fn().mockResolvedValue([]),
      },
      dgroupMeeting: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'meet1',
            frequency: 'twice_monthly',
            members: [person],
            attendances: [
              { memberId: 'm2', date: new Date('2026-12-15T00:00:00.000Z') },
              { memberId: 'm2', date: new Date('2026-12-22T00:00:00.000Z') },
            ],
            rosterRequests: [],
          },
        ]),
      },
      glc: { findMany: vi.fn().mockResolvedValue([]) },
      glcProgress: { findMany: vi.fn().mockResolvedValue([]) },
    }).getLeaderReport(undefined, 'leader1');

    expect(report.meetings[0]).toMatchObject({
      frequency: 'twice_monthly',
      members: [{ id: 'm2', attendedDates: ['2026-12-01', '2026-12-08'] }],
    });
  });

  it('starts GLC immediately for a member of the leader', async () => {
    const start = vi.fn().mockResolvedValue({ memberId: 'm2' });
    await expect(
      service(
        {
          leaderReportLink: {
            findUnique: vi.fn().mockResolvedValue({
              expiresAt: new Date(Date.now() + 60_000),
              leader,
            }),
          },
          member: {
            findFirst: vi.fn().mockResolvedValue({ id: 'm2' }),
          },
        },
        {},
        { start },
      ).startPublicGlc('token', 'm2'),
    ).resolves.toEqual({ memberId: 'm2' });
    expect(start).toHaveBeenCalledWith(undefined, 'm2');
  });

  it('keeps a roster request pending until admin approves it', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'req1',
      type: 'add',
      status: 'pending',
      meetingId: 'meet1',
      memberId: 'm2',
    });
    const assign = vi.fn().mockResolvedValue({ id: 'm2' });
    const reports = service(
      {
        member: {
          findUnique: vi
            .fn()
            .mockResolvedValueOnce(leader)
            .mockResolvedValueOnce({
              id: 'm2',
              status: 'approved',
              dgroupMeetingId: null,
              dgroupInvitations: [],
            }),
        },
        dgroupMeeting: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'meet1',
            leaderId: 'leader1',
          }),
        },
        leaderRosterRequest: {
          create,
          findUnique: vi.fn().mockResolvedValue({
            id: 'req1',
            type: 'add',
            status: 'pending',
            meetingId: 'meet1',
            memberId: 'm2',
          }),
          update: vi.fn().mockResolvedValue({}),
        },
      },
      { assign },
    );

    await expect(
      reports.createAdminRosterRequest(undefined, 'leader1', {
        meetingId: 'meet1',
        memberId: 'm2',
        type: 'add',
      }),
    ).resolves.toMatchObject({ status: 'pending' });
    expect(assign).not.toHaveBeenCalled();

    await expect(reports.approveRosterRequest(undefined, 'req1')).resolves.toEqual({
      id: 'req1',
      status: 'approved',
    });
    expect(assign).toHaveBeenCalledWith(undefined, 'meet1', {
      memberId: 'm2',
    });
  });

  it('denies a roster request without changing the roster', async () => {
    const assign = vi.fn();
    const unassign = vi.fn();
    await expect(
      service(
        {
          leaderRosterRequest: {
            findUnique: vi.fn().mockResolvedValue({
              id: 'req1',
              type: 'remove',
              status: 'pending',
              meetingId: 'meet1',
              memberId: 'm2',
            }),
            update: vi.fn().mockResolvedValue({}),
          },
        },
        { assign, unassign },
      ).denyRosterRequest(undefined, 'req1'),
    ).resolves.toEqual({ id: 'req1', status: 'denied' });
    expect(assign).not.toHaveBeenCalled();
    expect(unassign).not.toHaveBeenCalled();
  });

  it('stores a remove reason on the pending request', async () => {
    const create = vi.fn().mockResolvedValue({
      id: 'req1',
      type: 'remove',
      status: 'pending',
      meetingId: 'meet1',
      memberId: 'm2',
    });
    await expect(
      service({
        member: {
          findUnique: vi.fn().mockResolvedValue(leader),
          findFirst: vi.fn().mockResolvedValue({ id: 'm2' }),
        },
        dgroupMeeting: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'meet1',
            leaderId: 'leader1',
          }),
        },
        leaderRosterRequest: { create },
      }).createAdminRosterRequest(undefined, 'leader1', {
        meetingId: 'meet1',
        memberId: 'm2',
        type: 'remove',
        reason: '  Moved to another dgroup.  ',
      }),
    ).resolves.toMatchObject({ status: 'pending' });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'remove',
          reason: 'Moved to another dgroup.',
        }),
      }),
    );
  });

  it('rejects a remove request without a reason', async () => {
    await expect(
      service({
        member: { findUnique: vi.fn().mockResolvedValue(leader) },
      }).createAdminRosterRequest(undefined, 'leader1', {
        meetingId: 'meet1',
        memberId: 'm2',
        type: 'remove',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a duplicate pending roster request', async () => {
    await expect(
      service({
        member: {
          findUnique: vi
            .fn()
            .mockResolvedValueOnce(leader)
            .mockResolvedValueOnce({
              id: 'm2',
              status: 'approved',
              dgroupMeetingId: null,
              dgroupInvitations: [],
            }),
        },
        dgroupMeeting: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'meet1',
            leaderId: 'leader1',
          }),
        },
        leaderRosterRequest: {
          create: vi.fn().mockRejectedValue({ code: 'P2002' }),
        },
      }).createAdminRosterRequest(undefined, 'leader1', {
        meetingId: 'meet1',
        memberId: 'm2',
        type: 'invite',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('creates a pending member for a meeting led by the public token leader', async () => {
    const createPendingInMeeting = vi.fn().mockResolvedValue({
      id: 'm2',
      membershipId: null,
      status: 'pending',
    });
    const result = await service(
      {
        leaderReportLink: {
          findUnique: vi.fn().mockResolvedValue({
            expiresAt: new Date(Date.now() + 60_000),
            leader,
          }),
        },
        dgroupMeeting: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'meet1',
            leaderId: 'leader1',
          }),
        },
      },
      {},
      {},
      { createPendingInMeeting },
    ).createPublicPendingMember('valid-token', 'meet1', {
      firstName: 'Mara',
      lastName: 'Santos',
      dgroupMeetingId: 'other-meet',
    });

    expect(createPendingInMeeting).toHaveBeenCalledWith(undefined, {
      firstName: 'Mara',
      lastName: 'Santos',
      dgroupMeetingId: 'meet1',
    });
    expect(result).toEqual({ id: 'm2', membershipId: null, status: 'pending' });
  });

  it('does not let a public token create a pending member for another leader meeting', async () => {
    const createPendingInMeeting = vi.fn();
    await expect(
      service(
        {
          leaderReportLink: {
            findUnique: vi.fn().mockResolvedValue({
              expiresAt: new Date(Date.now() + 60_000),
              leader,
            }),
          },
          dgroupMeeting: {
            findUnique: vi.fn().mockResolvedValue({
              id: 'meet2',
              leaderId: 'leader2',
            }),
          },
        },
        {},
        {},
        { createPendingInMeeting },
      ).createPublicPendingMember('valid-token', 'meet2', {
        firstName: 'Mara',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(createPendingInMeeting).not.toHaveBeenCalled();
  });
});
