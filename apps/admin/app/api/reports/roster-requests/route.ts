import { proxyJson } from "../../../../lib/proxy-api";

export async function GET() {
  return proxyJson(undefined, "/reports/roster-requests", "GET");
}
