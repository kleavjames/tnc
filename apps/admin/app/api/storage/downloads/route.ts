import { proxyJson } from "../../../../lib/proxy-api";

export function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("key") ?? "";
  return proxyJson(
    undefined,
    `/storage/downloads?key=${encodeURIComponent(key)}`,
    "GET",
  );
}
