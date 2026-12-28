import { proxyJson } from "../../../lib/proxy-api";

export function GET() {
  return proxyJson(undefined, "/media", "GET");
}

export function POST(request: Request) {
  return proxyJson(request, "/media", "POST");
}
