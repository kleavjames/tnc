import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, apiBaseUrl } from "./session-cookie";

export type DashboardCounts = {
  leaders: number;
  inDgroup: number;
  officialMembers: number;
  glcEnrollees: number;
};

export type DashboardBranch = { id: string; branch: string };

/** `week` or `month` label plus one count per branch id. */
export type DashboardPoint = Record<string, string | number>;

export type DashboardStats = {
  year: number;
  branches: DashboardBranch[];
  totals: DashboardCounts;
  byBranch: (DashboardCounts & { branchId: string; branch: string })[];
  weeklyAttendance: DashboardPoint[];
  monthlyAverage: DashboardPoint[];
};

const ERROR = "Could not load dashboard stats.";

export async function getDashboardStats(): Promise<DashboardStats> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    redirect("/");
  }

  const response = await fetch(`${apiBaseUrl()}/dashboard/stats`, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/api/auth/logout");
  }
  if (!response.ok) {
    throw new Error(ERROR);
  }

  const stats = parseStats(await response.json());
  if (!stats) {
    throw new Error(ERROR);
  }
  return stats;
}

function parseStats(value: unknown): DashboardStats | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  const totals = counts(record.totals);
  if (
    typeof record.year !== "number" ||
    !totals ||
    !Array.isArray(record.branches) ||
    !Array.isArray(record.byBranch) ||
    !isPoints(record.weeklyAttendance) ||
    !isPoints(record.monthlyAverage)
  ) {
    return null;
  }

  const branches: DashboardBranch[] = [];
  for (const item of record.branches) {
    const branch = item as Record<string, unknown> | null;
    if (typeof branch?.id !== "string" || typeof branch.branch !== "string") {
      return null;
    }
    branches.push({ id: branch.id, branch: branch.branch });
  }

  const byBranch: DashboardStats["byBranch"] = [];
  for (const item of record.byBranch) {
    const row = item as Record<string, unknown> | null;
    const rowCounts = counts(row);
    if (
      !rowCounts ||
      typeof row?.branchId !== "string" ||
      typeof row.branch !== "string"
    ) {
      return null;
    }
    byBranch.push({ ...rowCounts, branchId: row.branchId, branch: row.branch });
  }

  return {
    year: record.year,
    branches,
    totals,
    byBranch,
    weeklyAttendance: record.weeklyAttendance,
    monthlyAverage: record.monthlyAverage,
  };
}

function counts(value: unknown): DashboardCounts | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.leaders !== "number" ||
    typeof record.inDgroup !== "number" ||
    typeof record.officialMembers !== "number" ||
    typeof record.glcEnrollees !== "number"
  ) {
    return null;
  }
  return {
    leaders: record.leaders,
    inDgroup: record.inDgroup,
    officialMembers: record.officialMembers,
    glcEnrollees: record.glcEnrollees,
  };
}

function isPoints(value: unknown): value is DashboardPoint[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        Object.values(item).every(
          (v) => typeof v === "string" || typeof v === "number",
        ),
    )
  );
}
