import { proxyJson } from "../../../../lib/proxy-api";

export async function PATCH(request: Request) {
  return proxyJson(request, "/accounts/me", "PATCH");
}
