import type { Metadata } from "next";
import { Suspense } from "react";
import { GlcAttendanceView } from "../../../components/glc-attendance-view";
import { WriteAccessProvider } from "../../../components/write-access";
import { listGlcAttendance } from "../../../lib/glc";
import { requirePermission } from "../../../lib/require-permission";

export const metadata: Metadata = {
  title: "Global Leadership Center",
};

export default async function GLCPage() {
  const { canWrite } = await requirePermission("glc");
  const attendance = await listGlcAttendance();
  return (
    <WriteAccessProvider canWrite={canWrite}>
      <Suspense>
        <GlcAttendanceView attendance={attendance} />
      </Suspense>
    </WriteAccessProvider>
  );
}
