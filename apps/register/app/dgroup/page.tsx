import { Suspense } from "react";
import { MembershipForm } from "@/components/membership-form";
import { getChurchBranches } from "@/lib/church-branches";
import { getMeetingsOfLeader } from "@/lib/search-leader-meetings";

export default function DgroupJoinPage({ searchParams }: PageProps<"/dgroup">) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <DgroupRegistrationForm searchParams={searchParams} />
    </Suspense>
  );
}

async function DgroupRegistrationForm({
  searchParams,
}: Pick<PageProps<"/dgroup">, "searchParams">) {
  const { leader } = await searchParams;
  const leaderId = typeof leader === "string" ? leader.trim() : "";
  const [branches, invitedMeetings] = await Promise.all([
    getChurchBranches(),
    leaderId ? getMeetingsOfLeader(leaderId) : undefined,
  ]);
  return (
    <MembershipForm
      key={leaderId}
      branches={branches}
      membershipType="dgroup"
      invitedMeetings={invitedMeetings}
    />
  );
}
