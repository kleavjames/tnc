import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { MediaItem } from "./media";
import { SESSION_COOKIE, apiBaseUrl } from "./session-cookie";

/** Media library uploads, for server components. */
export async function getMedia(): Promise<MediaItem[]> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    redirect("/");
  }

  const response = await fetch(`${apiBaseUrl()}/media`, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/api/auth/logout");
  }
  if (!response.ok) {
    throw new Error("Could not load media.");
  }
  return (await response.json()) as MediaItem[];
}
