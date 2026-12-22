import type { Metadata } from "next";
import { PendingActionsView } from "../../../components/pending-actions-view";
import { WriteAccessProvider } from "../../../components/write-access";
import { listRosterRequests } from "../../../lib/reports";
import { requirePermission } from "../../../lib/require-permission";

export const metadata: Metadata = {
  title: "Pending actions",
};

export default async function PendingActionsPage() {
  const { canWrite } = await requirePermission("pendingActions");
  const requests = await listRosterRequests();
  return (
    <WriteAccessProvider canWrite={canWrite}>
      <PendingActionsView requests={requests} />
    </WriteAccessProvider>
  );
}
