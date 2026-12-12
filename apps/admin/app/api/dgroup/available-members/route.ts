import { proxyJson } from "../../../../lib/proxy-api";

export async function GET(request: Request) {
  const search = new URL(request.url).searchParams.get("search") ?? "";
  return proxyJson(
    undefined,
    `/dgroup/available-members?search=${encodeURIComponent(search)}`,
    "GET",
  );
}
