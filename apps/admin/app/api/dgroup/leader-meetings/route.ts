import { proxyJson } from "../../../../lib/proxy-api";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const search = url.searchParams.get("search") ?? "";
  const query = new URLSearchParams({ search });
  return proxyJson(undefined, `/dgroup/leader-meetings?${query}`, "GET");
}
