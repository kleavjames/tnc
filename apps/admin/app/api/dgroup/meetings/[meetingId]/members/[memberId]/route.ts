import { proxyJson } from "../../../../../../../lib/proxy-api";

type RouteContext = {
  params: Promise<{ meetingId: string; memberId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { meetingId, memberId } = await context.params;
  return proxyJson(
    request,
    `/dgroup/meetings/${encodeURIComponent(meetingId)}/members/${encodeURIComponent(memberId)}`,
    "PATCH",
  );
}

export async function DELETE(request: Request, context: RouteContext) {
  const { meetingId, memberId } = await context.params;
  return proxyJson(
    request,
    `/dgroup/meetings/${encodeURIComponent(meetingId)}/members/${encodeURIComponent(memberId)}`,
    "DELETE",
  );
}
