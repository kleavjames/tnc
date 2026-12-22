import { NextResponse } from "next/server";
import { apiBaseUrl } from "./reports";

export async function proxyPublicJson(
  request: Request | undefined,
  path: string,
  method: "GET" | "POST" | "PATCH",
): Promise<NextResponse> {
  const response = await fetch(`${apiBaseUrl()}${path}`, {
    method,
    headers:
      method === "POST" || method === "PATCH"
        ? { "content-type": "application/json" }
        : undefined,
    body:
      method === "POST" || method === "PATCH"
        ? await request?.text()
        : undefined,
    cache: "no-store",
  });
  const payload = await response.text();
  return new NextResponse(payload, {
    status: response.status,
    headers: {
      "content-type":
        response.headers.get("content-type") ?? "application/json",
    },
  });
}
