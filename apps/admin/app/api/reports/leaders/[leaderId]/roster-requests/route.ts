import { proxyJson } from "../../../../../../lib/proxy-api";

type RouteContext = {
  params: Promise<{ leaderId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { leaderId } = await context.params;
  return proxyJson(
    request,
    `/reports/leaders/${encodeURIComponent(leaderId)}/roster-requests`,
    "POST",
  );
}
