import { proxyJson } from "../../../../lib/proxy-api";

export async function POST(request: Request) {
  return proxyJson(request, "/members/pending", "POST");
}
