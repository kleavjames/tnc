import { proxyJson } from "../../../../lib/proxy-api";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const search = url.searchParams.get("search") ?? "";
  const meetingId = url.searchParams.get("meetingId") ?? "";
  const query = new URLSearchParams({ search });
  if (meetingId) {
    query.set("meetingId", meetingId);
  }
  return proxyJson(undefined, `/dgroup/available-members?${query}`, "GET");
}
