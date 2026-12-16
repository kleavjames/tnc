import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui/components/tabs";
import { DgroupMeetingsPanel } from "@/components/dgroup-meetings-panel";
import { GlcMemberView } from "@/components/glc-member-view";
import { MemberPersonalTab } from "@/components/member-personal-tab";
import {
  getAttendedMeeting,
  listLeaderMeetings,
} from "@/lib/dgroup-meetings";
import { labelize, memberName } from "@/lib/member-display";
import { listChurchBranches } from "@/lib/church-branches";
import { getGlcProgress } from "@/lib/glc";
import { getMember, type Member } from "@/lib/members";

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
    <div className="flex flex-1 flex-col gap-8 p-6 lg:p-8">
      <div>
        <Button
          nativeButton={false}
          variant="outline"
          render={<Link href={pending ? "/members/pending" : "/members"} />}
        >
          {pending ? "Pending registrations" : "Members"}
        </Button>
      </div>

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
              <Badge variant={pending ? "secondary" : "default"}>
                {pending ? "Pending" : labelize(member.status)}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              {member.membershipId ??
                (member.membershipType === "dgroup"
                  ? "Not a member"
                  : "Pending registration")}
            </p>
          </div>
        </header>

        <Tabs defaultValue={activeTab} className="min-w-0 gap-8">
          <TabsList variant="line" className="max-w-5xl gap-2">
            <TabsTrigger value="personal">Personal Information</TabsTrigger>
            <TabsTrigger value="dgroup">Dgroup Meetings</TabsTrigger>
            {notAMember ? null : (
              <TabsTrigger value="glc">GLC Progress</TabsTrigger>
            )}
          </TabsList>

          <TabsContent
            value="personal"
            className="flex max-w-5xl flex-col gap-10"
          >
            <MemberPersonalTab
              member={member}
              branches={branches}
              startEditing={edit === "1"}
            />
          </TabsContent>

          <TabsContent value="dgroup" className="max-w-5xl">
            <DgroupMeetingsPanel
              leaderId={member.id}
              canCreate={member.isDgroupLeader}
              meetings={meetings}
              attended={attended}
            />
          </TabsContent>

          {notAMember ? null : (
            <TabsContent value="glc" className="max-w-5xl">
              <GlcMemberView memberId={member.id} progress={progress} />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}

function initials(member: Pick<Member, "firstName" | "lastName">): string {
  return `${member.firstName.charAt(0)}${member.lastName.charAt(0)}`.toUpperCase();
}
