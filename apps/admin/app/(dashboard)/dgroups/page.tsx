import type { Metadata } from "next";
import { DgroupAttendanceView } from "../../../components/dgroup-attendance-view";
import { listDgroupRosters } from "../../../lib/dgroup-meetings";

export const metadata: Metadata = {
  title: "DGroups",
};

export default async function DGroupsPage() {
  const rosters = await listDgroupRosters();
  return (
    <DgroupAttendanceView
      rosters={rosters}
      currentYear={new Date().getFullYear()}
    />
  );
}
