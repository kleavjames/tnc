import type { Metadata } from "next";
import { PendingActionsView } from "../../../components/pending-actions-view";
import { listRosterRequests } from "../../../lib/reports";

export const metadata: Metadata = {
  title: "Pending actions",
};

export default async function PendingActionsPage() {
  const requests = await listRosterRequests();
  return <PendingActionsView requests={requests} />;
}
