import { proxyJson } from "../../../../../../lib/proxy-api";

type RouteContext = {
  params: Promise<{ meetingId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { meetingId } = await context.params;
  return proxyJson(
    request,
    `/dgroup/meetings/${encodeURIComponent(meetingId)}/pending-requests`,
    "POST",
  );
}
