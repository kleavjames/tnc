import { proxyPublicJson } from "@/lib/proxy-public-api";

type RouteContext = {
  params: Promise<{ token: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const { token } = await context.params;
  const url = new URL(request.url);
  const search = url.searchParams.get("search") ?? "";
  const meetingId = url.searchParams.get("meetingId") ?? "";
  const query = new URLSearchParams({ search });
  if (meetingId) {
    query.set("meetingId", meetingId);
  }
  return proxyPublicJson(
    undefined,
    `/public/reports/${encodeURIComponent(token)}/available-members?${query}`,
    "GET",
  );
}
