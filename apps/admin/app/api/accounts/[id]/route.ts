import { proxyJson } from "../../../../lib/proxy-api";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return proxyJson(request, `/accounts/${encodeURIComponent(id)}`, "PATCH");
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return proxyJson(request, `/accounts/${encodeURIComponent(id)}`, "DELETE");
}
