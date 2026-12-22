import type { Metadata } from "next";
import { MediaLibrary } from "../../../components/media-library";
import { WriteAccessProvider } from "../../../components/write-access";
import { requirePermission } from "../../../lib/require-permission";

export const metadata: Metadata = {
  title: "Media library",
};

export default async function MediaPage() {
  const { canWrite } = await requirePermission("content");
  return (
    <WriteAccessProvider canWrite={canWrite}>
      <MediaLibrary />
    </WriteAccessProvider>
  );
}
