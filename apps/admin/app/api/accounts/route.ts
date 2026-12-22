import { proxyJson } from "../../../lib/proxy-api";

export async function GET() {
  return proxyJson(undefined, "/accounts", "GET");
}

export async function POST(request: Request) {
  return proxyJson(request, "/accounts", "POST");
}
