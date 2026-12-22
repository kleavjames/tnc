import type { Metadata } from "next";
import { Suspense } from "react";
import { MembersView } from "../../../components/members-view";
import { WriteAccessProvider } from "../../../components/write-access";
import { listChurchBranches } from "../../../lib/church-branches";
import { listMembers } from "../../../lib/members";
import { requirePermission } from "../../../lib/require-permission";

export const metadata: Metadata = {
  title: "Members",
};

export default async function MembersPage() {
  const user = await requirePermission("members");
  const [members, pendingMembers, churchBranches] = await Promise.all([
    listMembers("approved"),
    listMembers("pending"),
    listChurchBranches(),
  ]);
  return (
    <WriteAccessProvider canWrite={user.canWrite}>
      <Suspense>
        <MembersView
          members={members}
          pendingCount={pendingMembers.length}
          churchBranches={churchBranches}
          viewerRole={user.role}
        />
      </Suspense>
    </WriteAccessProvider>
  );
}
