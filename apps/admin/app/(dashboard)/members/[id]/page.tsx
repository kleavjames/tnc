import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui/components/tabs";
import { BreadcrumbCurrent } from "@/components/admin-breadcrumbs";
import { DgroupMeetingsPanel } from "@/components/dgroup-meetings-panel";
import { GlcMemberView } from "@/components/glc-member-view";
import { MemberOfficialStatus } from "@/components/member-official-status";
import { MemberPersonalTab } from "@/components/member-personal-tab";
import { WriteAccessProvider } from "@/components/write-access";
import { requirePermission } from "@/lib/require-permission";
import { getAttendedMeeting, listLeaderMeetings } from "@/lib/dgroup-meetings";
import { memberName } from "@/lib/member-display";
import { listChurchBranches } from "@/lib/church-branches";
import { getGlcProgress } from "@/lib/glc";
import { getMember, type Member } from "@/lib/members";
import { Card, CardContent } from "@repo/ui/components/card";
import { Button } from "@repo/ui/components/button";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Member",
};

export default async function MemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; edit?: string }>;
}) {
  const { canWrite } = await requirePermission("members");
  const { id } = await params;
  const { tab, edit } = await searchParams;
  const [member, branches, progress, meetings, attended] = await Promise.all([
    getMember(id),
    listChurchBranches(),
    getGlcProgress(id),
    listLeaderMeetings(id),
    getAttendedMeeting(id),
  ]);
  if (!member) {
    notFound();
  }

  const pending = member.status === "pending";
  const notAMember = member.membershipType === "dgroup";
  const activeTab =
    tab === "dgroup" || (tab === "glc" && !notAMember) ? tab : "personal";

  return (
    <WriteAccessProvider canWrite={canWrite}>
      <div className="flex flex-1 flex-col gap-8 p-6 lg:p-8 bg-background h-full">
        <BreadcrumbCurrent
          href={`/members/${member.id}`}
          label={memberName(member)}
          pending={pending}
        />

        <Card>
          <CardContent>
            <div className="flex flex-col gap-10">
              <header className="flex max-w-5xl items-center gap-4">
                <Avatar className="size-14">
                  <AvatarFallback className="text-lg font-medium">
                    {initials(member)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h1 className="text-3xl font-bold tracking-tight">
                      {memberName(member)}
                    </h1>
                  </div>
                  <MemberOfficialStatus
                    memberId={member.id}
                    membershipId={member.membershipId}
                    membershipType={member.membershipType}
                  />
                </div>
                {member.isDgroupLeader && member.status === "approved" ? (
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/report/${member.id}`} />}
                  >
                    Open report
                  </Button>
                ) : null}
              </header>

              <Tabs defaultValue={activeTab} className="min-w-0 gap-8">
                <TabsList variant="line" className="max-w-5xl gap-2">
                  <TabsTrigger value="personal">
                    Personal Information
                  </TabsTrigger>
                  <TabsTrigger value="dgroup">Dgroup Meetings</TabsTrigger>
                  <TabsTrigger value="glc">GLC Progress</TabsTrigger>
                </TabsList>

                <TabsContent
                  value="personal"
                  className="flex min-w-0 flex-col gap-10"
                >
                  <MemberPersonalTab
                    member={member}
                    branches={branches}
                    startEditing={edit === "1"}
                  />
                </TabsContent>

                <TabsContent value="dgroup" className="min-w-0">
                  <DgroupMeetingsPanel
                    leaderId={member.id}
                    meetings={meetings}
                    attended={attended}
                  />
                </TabsContent>

                <TabsContent value="glc" className="min-w-0">
                  <GlcMemberView
                    memberId={member.id}
                    member={{
                      firstName: member.firstName,
                      lastName: member.lastName,
                      branch: member.branch.branch,
                    }}
                    leader={
                      attended
                        ? {
                            firstName: attended.leader.firstName,
                            lastName: attended.leader.lastName,
                          }
                        : null
                    }
                    progress={progress}
                  />
                </TabsContent>
              </Tabs>
            </div>
          </CardContent>
        </Card>
      </div>
    </WriteAccessProvider>
  );
}

function initials(member: Pick<Member, "firstName" | "lastName">): string {
  return `${member.firstName.charAt(0)}${member.lastName.charAt(0)}`.toUpperCase();
}
