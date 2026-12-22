import type { Metadata } from "next";
import { PendingMembersView } from "../../../../components/pending-members-view";
import { WriteAccessProvider } from "../../../../components/write-access";
import { listMembers } from "../../../../lib/members";
import { requirePermission } from "../../../../lib/require-permission";

export const metadata: Metadata = {
  title: "Pending registrations",
};

export default async function PendingMembersPage() {
  const { canWrite } = await requirePermission("members");
  const members = await listMembers("pending");
  return (
    <WriteAccessProvider canWrite={canWrite}>
      <PendingMembersView members={members} />
    </WriteAccessProvider>
  );
}
