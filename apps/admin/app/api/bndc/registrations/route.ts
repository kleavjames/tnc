import { proxyJson } from "../../../../lib/proxy-api";

export function GET(request: Request) {
  return proxyJson(request, "/bndc/registrations", "GET");
}

export function POST(request: Request) {
  return proxyJson(request, "/bndc/registrations", "POST");
}
