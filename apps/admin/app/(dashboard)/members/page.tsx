import type { Metadata } from "next";
import { MembersView } from "../../../components/members-view";
import { listChurchBranches } from "../../../lib/church-branches";
import { listMembers } from "../../../lib/members";

export const metadata: Metadata = {
  title: "Members",
};

export default async function MembersPage() {
  const [members, pendingMembers, churchBranches] = await Promise.all([
    listMembers("approved"),
    listMembers("pending"),
    listChurchBranches(),
  ]);
  return (
    <MembersView
      members={members}
      pendingCount={pendingMembers.length}
      churchBranches={churchBranches}
    />
  );
}
