import { proxyPublicJson } from "@/lib/proxy-public-api";

type RouteContext = {
  params: Promise<{ token: string; memberId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { token, memberId } = await context.params;
  return proxyPublicJson(
    request,
    `/public/reports/${encodeURIComponent(token)}/members/${encodeURIComponent(memberId)}/progress`,
    "POST",
  );
}
