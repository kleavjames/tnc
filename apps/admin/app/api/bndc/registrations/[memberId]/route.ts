import { proxyJson } from "../../../../../lib/proxy-api";

type RouteContext = {
  params: Promise<{ memberId: string }>;
};

export async function DELETE(request: Request, context: RouteContext) {
  const { memberId } = await context.params;
  return proxyJson(
    request,
    `/bndc/registrations/${encodeURIComponent(memberId)}`,
    "DELETE",
  );
}
