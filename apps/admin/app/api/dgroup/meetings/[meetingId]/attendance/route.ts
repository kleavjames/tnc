import { proxyJson } from "../../../../../../lib/proxy-api";

type RouteContext = {
  params: Promise<{ meetingId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { meetingId } = await context.params;
  return proxyJson(
    request,
    `/dgroup/meetings/${encodeURIComponent(meetingId)}/attendance`,
    "PATCH",
  );
}
