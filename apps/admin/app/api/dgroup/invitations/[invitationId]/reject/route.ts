import { proxyJson } from "../../../../../../lib/proxy-api";

type RouteContext = {
  params: Promise<{ invitationId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { invitationId } = await context.params;
  return proxyJson(
    request,
    `/dgroup/invitations/${encodeURIComponent(invitationId)}/reject`,
    "POST",
  );
}
