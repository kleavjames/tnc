import { proxyPublicJson } from "@/lib/proxy-public-api";

type RouteContext = {
  params: Promise<{ token: string; memberId: string; sessionId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { token, memberId, sessionId } = await context.params;
  return proxyPublicJson(
    request,
    `/public/reports/${encodeURIComponent(token)}/members/${encodeURIComponent(memberId)}/sessions/${encodeURIComponent(sessionId)}`,
    "PATCH",
  );
}
