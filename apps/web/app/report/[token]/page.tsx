import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
import { JoinDgroupLinkCard } from "@/components/join-dgroup-link-card";
import { LeaderReportView } from "@/components/leader-report-view";
import { listChurchBranches } from "@/lib/church-branches";
import { joinDgroupMessage, joinDgroupUrl } from "@/lib/join-dgroup-link";
import { memberName } from "@/lib/member-display";
import { getPublicReport } from "@/lib/reports";

export default async function PublicLeaderReportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [report, branches] = await Promise.all([
    getPublicReport(token),
    listChurchBranches(),
  ]);
  if (!report) {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-3 px-6 py-16 text-center">
        <h1 className="text-2xl font-bold tracking-tight">
          This report link is no longer available
        </h1>
        <p className="text-sm text-muted-foreground">
          Ask an admin for a new link. Report links expire after one week.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10">
      <header className="flex items-center gap-4">
        <Avatar className="size-14">
          <AvatarFallback className="text-lg font-medium">
            {`${report.leader.firstName.charAt(0)}${report.leader.lastName.charAt(0)}`.toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
            Dgroup report
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            {memberName(report.leader)}
          </h1>
          <p className="text-sm text-muted-foreground">
            {report.leader.branch.branch}
          </p>
        </div>
      </header>
      <JoinDgroupLinkCard
        message={joinDgroupMessage(
          report.leader.firstName,
          joinDgroupUrl(report.leader.id),
        )}
        hasMeetings={report.meetings.length > 0}
      />
      <LeaderReportView
        report={report}
        token={token}
        branches={branches}
        currentYear={new Date().getFullYear()}
      />
    </main>
  );
}
