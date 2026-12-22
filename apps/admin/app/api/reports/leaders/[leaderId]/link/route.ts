import { proxyJson } from "../../../../../../lib/proxy-api";

type RouteContext = {
  params: Promise<{ leaderId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { leaderId } = await context.params;
  return proxyJson(
    undefined,
    `/reports/leaders/${encodeURIComponent(leaderId)}/link`,
    "GET",
  );
}

export async function POST(request: Request, context: RouteContext) {
  const { leaderId } = await context.params;
  return proxyJson(
    request,
    `/reports/leaders/${encodeURIComponent(leaderId)}/link`,
    "POST",
  );
}

export async function DELETE(request: Request, context: RouteContext) {
  const { leaderId } = await context.params;
  return proxyJson(
    request,
    `/reports/leaders/${encodeURIComponent(leaderId)}/link`,
    "DELETE",
  );
}
