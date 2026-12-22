import { proxyPublicJson } from "@/lib/proxy-public-api";

type RouteContext = {
  params: Promise<{ token: string; meetingId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { token, meetingId } = await context.params;
  return proxyPublicJson(
    request,
    `/public/reports/${encodeURIComponent(token)}/meetings/${encodeURIComponent(meetingId)}/roster-requests`,
    "POST",
  );
}
