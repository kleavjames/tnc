import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GraduationCap, IdCard, UserRoundCheck, UsersRound } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import {
  BarChart,
  type ChartConfig,
  LineChart,
} from "@repo/ui/components/charts";
import { getDashboardStats, type DashboardPoint } from "../../../lib/dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
};

const groupConfig = {
  leaders: { label: "DGroup leaders", color: "var(--chart-1)" },
  inDgroup: { label: "In a dgroup", color: "var(--chart-2)" },
  glcEnrollees: { label: "GLC enrollees", color: "var(--chart-3)" },
  officialMembers: { label: "Official members", color: "var(--chart-4)" },
} satisfies ChartConfig;

export default async function DashboardPage() {
  const stats = await getDashboardStats();
  const branchConfig: ChartConfig = Object.fromEntries(
    stats.branches.map((branch, index) => [
      branch.id,
      { label: branch.branch, color: `var(--chart-${(index % 5) + 1})` },
    ]),
  );
  const weekly = relabel(stats.weeklyAttendance, "week", (week) =>
    formatDate(`${week}T00:00:00Z`, { month: "short", day: "numeric" }),
  );
  const monthly = relabel(stats.monthlyAverage, "month", (month) =>
    formatDate(`${month}-01T00:00:00Z`, { month: "short" }),
  );

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 bg-background p-6 lg:p-8">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
          Overview
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Approved members, GLC enrollment, and dgroup attendance for{" "}
          {stats.year}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="DGroup leaders"
          value={stats.totals.leaders}
          icon={<UserRoundCheck />}
        />
        <StatCard
          label="GLC enrollees"
          value={stats.totals.glcEnrollees}
          icon={<GraduationCap />}
        />
        <StatCard
          label="People in a dgroup"
          value={stats.totals.inDgroup}
          icon={<UsersRound />}
        />
        <StatCard
          label="Official members"
          value={stats.totals.officialMembers}
          icon={<IdCard />}
        />
      </div>

      <ChartCard
        title="DGroup attendees per week"
        description="Distinct attendees each week, by the attendee's church branch."
      >
        {weekly.length ? (
          <BarChart data={weekly} config={branchConfig} xKey="week" stacked />
        ) : (
          <EmptyChart />
        )}
      </ChartCard>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Average dgroup attendees per month"
          description="Mean of the weekly attendee counts in each month."
        >
          {monthly.length ? (
            <LineChart data={monthly} config={branchConfig} xKey="month" />
          ) : (
            <EmptyChart />
          )}
        </ChartCard>
        <ChartCard
          title="People by branch"
          description="Leaders, dgroup members, GLC enrollees, and official members."
        >
          {stats.byBranch.length ? (
            <BarChart
              data={stats.byBranch}
              config={groupConfig}
              xKey="branch"
            />
          ) : (
            <EmptyChart />
          )}
        </ChartCard>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription className="flex items-center justify-between gap-2 [&_svg]:size-4 [&_svg]:text-primary">
          {label}
          {icon}
        </CardDescription>
        <CardTitle className="text-3xl font-bold tabular-nums">
          {value.toLocaleString()}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}

function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function EmptyChart() {
  return (
    <p className="flex h-72 items-center justify-center text-sm text-muted-foreground">
      No attendance recorded yet.
    </p>
  );
}

function relabel(
  points: DashboardPoint[],
  key: string,
  format: (value: string) => string,
): DashboardPoint[] {
  return points.map((point) => ({ ...point, [key]: format(String(point[key])) }));
}

function formatDate(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(iso).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}
