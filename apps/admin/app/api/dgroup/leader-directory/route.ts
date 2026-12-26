import { proxyJson } from "../../../../lib/proxy-api";

export async function GET(request: Request) {
  const branchId = new URL(request.url).searchParams.get("branchId");
  const query = branchId ? `?${new URLSearchParams({ branchId })}` : "";
  return proxyJson(undefined, `/dgroup/leader-directory${query}`, "GET");
}
