import { ContentsForm } from "@/components/contents-form";
import { WriteAccessProvider } from "@/components/write-access";
import { getContent } from "@/lib/content";
import { requirePermission } from "@/lib/require-permission";
import { getSeries } from "@/lib/series";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contents",
};

export default async function ContentsPage() {
  const { canWrite } = await requirePermission("content");
  const [content, series] = await Promise.all([getContent(), getSeries()]);
  return (
    <WriteAccessProvider canWrite={canWrite}>
      <ContentsForm content={content} series={series} />
    </WriteAccessProvider>
  );
}
