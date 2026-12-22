import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { type Account, isAccessRole } from "./accounts";
import { SESSION_COOKIE, apiBaseUrl } from "./session-cookie";

export async function listAccounts(): Promise<Account[]> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    redirect("/");
  }

  const response = await fetch(`${apiBaseUrl()}/accounts`, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (response.status === 401) {
    redirect("/api/auth/logout");
  }
  if (!response.ok) {
    throw new Error("Could not load accounts.");
  }

  const body: unknown = await response.json();
  if (!Array.isArray(body)) {
    throw new Error("Could not load accounts.");
  }
  return body.flatMap((item) => {
    const account = parseAccount(item);
    return account ? [account] : [];
  });
}

function parseAccount(value: unknown): Account | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.username !== "string" ||
    typeof record.createdAt !== "string" ||
    !isAccessRole(record.role)
  ) {
    return null;
  }
  const member =
    record.member && typeof record.member === "object"
      ? (record.member as Record<string, unknown>)
      : null;
  return {
    id: record.id,
    username: record.username,
    role: record.role,
    createdAt: record.createdAt,
    member:
      member &&
      typeof member.id === "string" &&
      typeof member.name === "string"
        ? {
            id: member.id,
            name: member.name,
            membershipId:
              typeof member.membershipId === "string"
                ? member.membershipId
                : null,
          }
        : null,
  };
}
