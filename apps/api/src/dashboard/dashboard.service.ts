import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

type Counts = {
  leaders: number;
  inDgroup: number;
  officialMembers: number;
  glcEnrollees: number;
};

type Series = Record<string, string | number>;

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /** Approved-member totals overall and per branch, plus dgroup attendance for `year`. */
  async stats(scope?: string, year = new Date().getFullYear()) {
    const [branches, members, attendances] = await Promise.all([
      this.prisma.churchBranch.findMany({
        where: scope ? { id: scope } : undefined,
        orderBy: { branch: 'asc' },
        select: { id: true, branch: true },
      }),
      this.prisma.member.findMany({
        where: { status: 'approved', ...(scope ? { branchId: scope } : {}) },
        select: {
          branchId: true,
          isDgroupLeader: true,
          dgroupMeetingId: true,
          membershipId: true,
          glcProgress: { select: { id: true } },
        },
      }),
      this.prisma.dgroupAttendance.findMany({
        where: {
          date: {
            gte: new Date(Date.UTC(year, 0, 1)),
            lt: new Date(Date.UTC(year + 1, 0, 1)),
          },
          ...(scope ? { member: { branchId: scope } } : {}),
        },
        select: {
          date: true,
          memberId: true,
          member: { select: { branchId: true } },
        },
      }),
    ]);

    const totals = emptyCounts();
    const perBranch = new Map(branches.map((b) => [b.id, emptyCounts()]));
    for (const member of members) {
      const branch = perBranch.get(member.branchId);
      for (const counts of branch ? [totals, branch] : [totals]) {
        if (member.isDgroupLeader) counts.leaders++;
        if (member.dgroupMeetingId) counts.inDgroup++;
        if (member.membershipId) counts.officialMembers++;
        if (member.glcProgress) counts.glcEnrollees++;
      }
    }

    // week -> branch -> distinct attendees
    const weeks = new Map<string, Map<string, Set<string>>>();
    for (const row of attendances) {
      const week = row.date.toISOString().slice(0, 10);
      const byBranch = weeks.get(week) ?? new Map<string, Set<string>>();
      weeks.set(week, byBranch);
      const attendees = byBranch.get(row.member.branchId) ?? new Set<string>();
      byBranch.set(row.member.branchId, attendees);
      attendees.add(row.memberId);
    }

    const weeklyAttendance: Series[] = [...weeks.keys()].sort().map((week) => {
      const point: Series = { week };
      for (const branch of branches) {
        point[branch.id] = weeks.get(week)?.get(branch.id)?.size ?? 0;
      }
      return point;
    });

    const months = new Map<string, Series[]>();
    for (const point of weeklyAttendance) {
      const month = String(point.week).slice(0, 7);
      months.set(month, [...(months.get(month) ?? []), point]);
    }
    const monthlyAverage: Series[] = [...months].map(([month, points]) => {
      const point: Series = { month };
      for (const branch of branches) {
        const sum = points.reduce(
          (total, p) => total + Number(p[branch.id]),
          0,
        );
        point[branch.id] = Math.round((sum / points.length) * 10) / 10;
      }
      return point;
    });

    return {
      year,
      branches,
      totals,
      byBranch: branches.map((b) => ({
        branchId: b.id,
        branch: b.branch,
        ...perBranch.get(b.id)!,
      })),
      weeklyAttendance,
      monthlyAverage,
    };
  }
}

function emptyCounts(): Counts {
  return { leaders: 0, inDgroup: 0, officialMembers: 0, glcEnrollees: 0 };
}
