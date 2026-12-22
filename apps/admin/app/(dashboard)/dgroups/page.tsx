import type { Metadata } from "next";
import { Suspense } from "react";
import { DgroupAttendanceView } from "../../../components/dgroup-attendance-view";
import { WriteAccessProvider } from "../../../components/write-access";
import { listDgroupRosters } from "../../../lib/dgroup-meetings";
import { requirePermission } from "../../../lib/require-permission";

export const metadata: Metadata = {
  title: "DGroups",
};

export default async function DGroupsPage() {
  const { canWrite } = await requirePermission("dgroups");
  const rosters = await listDgroupRosters();
  return (
    <WriteAccessProvider canWrite={canWrite}>
      <Suspense>
        <DgroupAttendanceView
          rosters={rosters}
          currentYear={new Date().getFullYear()}
        />
      </Suspense>
    </WriteAccessProvider>
  );
}
