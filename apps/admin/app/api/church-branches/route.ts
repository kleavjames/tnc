import { proxyJson } from "../../../lib/proxy-api";

export async function GET() {
  return proxyJson(undefined, "/church-branches", "GET");
}
