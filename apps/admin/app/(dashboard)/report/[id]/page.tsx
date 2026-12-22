import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
import { BreadcrumbCurrent } from "@/components/admin-breadcrumbs";
import { LeaderReportLinkCard } from "@/components/leader-report-link-card";
import { LeaderReportView } from "@/components/leader-report-view";
import { memberName } from "@/lib/member-display";
import { getLeaderReport, getReportLink } from "@/lib/reports";

export const metadata: Metadata = {
  title: "Leader report",
};

export default async function LeaderReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [report, link] = await Promise.all([
    getLeaderReport(id),
    getReportLink(id).catch(() => null),
  ]);
  if (!report) {
    notFound();
  }

  return (
    <div className="flex flex-1 flex-col gap-8 bg-background p-6 lg:p-8">
      <BreadcrumbCurrent
        href={`/report/${report.leader.id}`}
        label={memberName(report.leader)}
      />
      <header className="flex items-center gap-4">
        <Avatar className="size-14">
          <AvatarFallback className="text-lg font-medium">
            {`${report.leader.firstName.charAt(0)}${report.leader.lastName.charAt(0)}`.toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {memberName(report.leader)}
          </h1>
          <p className="text-sm text-muted-foreground">
            {report.leader.branch.branch} · Dgroup leader report
          </p>
        </div>
      </header>
      <LeaderReportLinkCard
        leaderId={report.leader.id}
        initial={link ?? { active: false, expiresAt: null }}
      />
      <LeaderReportView
        report={report}
        leaderId={report.leader.id}
        currentYear={new Date().getFullYear()}
      />
    </div>
  );
}
