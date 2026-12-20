import type { Metadata } from "next";
import { Suspense } from "react";
import { DgroupAttendanceView } from "../../../components/dgroup-attendance-view";
import { listDgroupRosters } from "../../../lib/dgroup-meetings";

export const metadata: Metadata = {
  title: "DGroups",
};

export default async function DGroupsPage() {
  const rosters = await listDgroupRosters();
  return (
    <Suspense>
      <DgroupAttendanceView
        rosters={rosters}
        currentYear={new Date().getFullYear()}
      />
    </Suspense>
  );
}
