import { ArticleEditor } from "@/components/article-editor";
import { BreadcrumbCurrent } from "@/components/admin-breadcrumbs";
import { WriteAccessProvider } from "@/components/write-access";
import { getArticle } from "@/lib/list-articles";
import { requirePermission } from "@/lib/require-permission";
import { getSeries } from "@/lib/series";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Edit article",
};

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { canWrite } = await requirePermission("content");
  const { id } = await params;
  const [article, series] = await Promise.all([getArticle(id), getSeries()]);
  if (!article) {
    notFound();
  }
  return (
    <WriteAccessProvider canWrite={canWrite}>
      <BreadcrumbCurrent
        href={`/resources/${article.id}`}
        label={article.title || "Article"}
      />
      <ArticleEditor article={article} series={series} />
    </WriteAccessProvider>
  );
}
