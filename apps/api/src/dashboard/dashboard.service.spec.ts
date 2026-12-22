import { DashboardService } from './dashboard.service.js';

const branches = [
  { id: 'b1', branch: 'Davao' },
  { id: 'b2', branch: 'Tagum' },
];

function member(
  branchId: string,
  flags: Partial<{
    isDgroupLeader: boolean;
    dgroupMeetingId: string;
    membershipId: string;
    glc: boolean;
  }> = {},
) {
  return {
    branchId,
    isDgroupLeader: flags.isDgroupLeader ?? false,
    dgroupMeetingId: flags.dgroupMeetingId ?? null,
    membershipId: flags.membershipId ?? null,
    glcProgress: flags.glc ? { id: 'p' } : null,
  };
}

function attendance(date: string, memberId: string, branchId: string) {
  return {
    date: new Date(`${date}T00:00:00Z`),
    memberId,
    member: { branchId },
  };
}

function service(members: unknown[], attendances: unknown[]) {
  return new DashboardService({
    churchBranch: { findMany: vi.fn().mockResolvedValue(branches) },
    member: { findMany: vi.fn().mockResolvedValue(members) },
    dgroupAttendance: { findMany: vi.fn().mockResolvedValue(attendances) },
  } as never);
}

describe('DashboardService', () => {
  it('counts totals and per-branch metrics', async () => {
    const result = await service(
      [
        member('b1', {
          isDgroupLeader: true,
          membershipId: 'TNC-1',
          glc: true,
        }),
        member('b1', { dgroupMeetingId: 'g1', glc: true }),
        member('b2', { dgroupMeetingId: 'g1', membershipId: 'TNC-2' }),
      ],
      [],
    ).stats(undefined, 2026);

    expect(result.totals).toEqual({
      leaders: 1,
      inDgroup: 2,
      officialMembers: 2,
      glcEnrollees: 2,
    });
    expect(result.byBranch).toEqual([
      {
        branchId: 'b1',
        branch: 'Davao',
        leaders: 1,
        inDgroup: 1,
        officialMembers: 1,
        glcEnrollees: 2,
      },
      {
        branchId: 'b2',
        branch: 'Tagum',
        leaders: 0,
        inDgroup: 1,
        officialMembers: 1,
        glcEnrollees: 0,
      },
    ]);
  });

  it('counts distinct weekly attendees by attendee branch and averages per month', async () => {
    const result = await service(
      [],
      [
        attendance('2026-01-05', 'm1', 'b1'),
        attendance('2026-01-05', 'm1', 'b1'),
        attendance('2026-01-05', 'm2', 'b1'),
        attendance('2026-01-05', 'm3', 'b2'),
        attendance('2026-01-12', 'm1', 'b1'),
        attendance('2026-02-02', 'm3', 'b2'),
      ],
    ).stats(undefined, 2026);

    expect(result.weeklyAttendance).toEqual([
      { week: '2026-01-05', b1: 2, b2: 1 },
      { week: '2026-01-12', b1: 1, b2: 0 },
      { week: '2026-02-02', b1: 0, b2: 1 },
    ]);
    expect(result.monthlyAverage).toEqual([
      { month: '2026-01', b1: 1.5, b2: 0.5 },
      { month: '2026-02', b1: 0, b2: 1 },
    ]);
  });
});
