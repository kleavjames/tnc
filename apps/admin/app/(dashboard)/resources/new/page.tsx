import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArticleEditor } from "@/components/article-editor";
import { BreadcrumbCurrent } from "@/components/admin-breadcrumbs";
import { requirePermission } from "@/lib/require-permission";
import { getSeries } from "@/lib/series";

export const metadata: Metadata = {
  title: "New article",
};

export default async function NewArticlePage() {
  const { canWrite } = await requirePermission("content");
  if (!canWrite) {
    redirect("/resources");
  }
  const series = await getSeries();
  return (
    <>
      <BreadcrumbCurrent href="/resources/new" label="New article" />
      <ArticleEditor series={series} />
    </>
  );
}
