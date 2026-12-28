import { proxyJson } from "../../../../lib/proxy-api";

export function DELETE(request: Request) {
  const key = new URL(request.url).searchParams.get("key") ?? "";
  return proxyJson(
    undefined,
    `/storage/objects?key=${encodeURIComponent(key)}`,
    "DELETE",
  );
}
