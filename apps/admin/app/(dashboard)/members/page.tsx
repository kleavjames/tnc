import type { Metadata } from "next";
import { MembersView } from "../../../components/members-view";
import { listMembers } from "../../../lib/members";

export const metadata: Metadata = {
  title: "Members",
};

export default async function MembersPage() {
  const [approved, dgroupOnly, pendingMembers] = await Promise.all([
    listMembers("approved"),
    listMembers("none"),
    listMembers("pending"),
  ]);
  const members = [...approved, ...dgroupOnly].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  return (
    <MembersView members={members} pendingCount={pendingMembers.length} />
  );
}
