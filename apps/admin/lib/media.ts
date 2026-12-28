import { requestJson, uploadFile } from "./storage";

export type MediaItem = {
  id: string;
  name: string;
  fileName: string;
  size: number;
  contentType: string;
  createdAt: string;
  /** Permanent public address on the church website. */
  link: string;
};

export function listMedia(): Promise<MediaItem[]> {
  return requestJson("/api/media");
}

export async function uploadMedia(
  name: string,
  file: File,
  onProgress?: (loaded: number, total: number) => void,
): Promise<MediaItem> {
  const { key } = await uploadFile(file, {
    endpoint: "/api/media/uploads",
    onProgress,
  });
  return requestJson("/api/media", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, key }),
  });
}

export async function downloadMedia(id: string): Promise<void> {
  const ticket = await requestJson<{ url: string }>(
    `/api/media/${encodeURIComponent(id)}/download`,
  );
  window.location.assign(ticket.url);
}

export function deleteMedia(id: string): Promise<{ deleted: true }> {
  return requestJson(`/api/media/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function formatBytes(size: number): string {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  if (size < 1024 * 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
