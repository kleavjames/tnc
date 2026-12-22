import { ResourcesView } from "@/components/resources-view";
import { WriteAccessProvider } from "@/components/write-access";
import { listArticles } from "@/lib/list-articles";
import { requirePermission } from "@/lib/require-permission";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Resources",
};

export default async function ResourcesPage() {
  const { canWrite } = await requirePermission("content");
  const articles = await listArticles();
  return (
    <WriteAccessProvider canWrite={canWrite}>
      <ResourcesView articles={articles} />
    </WriteAccessProvider>
  );
}
