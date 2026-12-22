import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MembersView } from "../../../components/members-view";
import { listChurchBranches } from "../../../lib/church-branches";
import { listMembers } from "../../../lib/members";
import { readSession } from "../../../lib/session";

export const metadata: Metadata = {
  title: "Members",
};

export default async function MembersPage() {
  const [members, pendingMembers, churchBranches, session] = await Promise.all([
    listMembers("approved"),
    listMembers("pending"),
    listChurchBranches(),
    readSession(),
  ]);
  if (session.status !== "ok") {
    redirect("/api/auth/logout");
  }
  return (
    <Suspense>
      <MembersView
        members={members}
        pendingCount={pendingMembers.length}
        churchBranches={churchBranches}
        viewerRole={session.session.user.role}
      />
    </Suspense>
  );
}
