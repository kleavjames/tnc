import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { BndcRegistration } from "./bndc-types";
import { SESSION_COOKIE, apiBaseUrl } from "./session-cookie";

export type { BndcRegistration };

export async function listBndcRegistrations(): Promise<BndcRegistration[]> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    redirect("/");
  }

  const response = await fetch(`${apiBaseUrl()}/bndc/registrations`, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/api/auth/logout");
  }
  if (!response.ok) {
    throw new Error("Could not load BNDC participants.");
  }

  const body: unknown = await response.json();
  if (!Array.isArray(body)) {
    throw new Error("Could not load BNDC participants.");
  }

  return body.flatMap((item) => {
    const registration = parseRegistration(item);
    return registration ? [registration] : [];
  });
}

function parseRegistration(value: unknown): BndcRegistration | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.memberId !== "string" ||
    (record.membershipId !== null && typeof record.membershipId !== "string") ||
    typeof record.firstName !== "string" ||
    typeof record.lastName !== "string" ||
    typeof record.mobileNumber !== "string" ||
    typeof record.confirmedAt !== "string" ||
    !isBranch(record.branch)
  ) {
    return null;
  }
  return {
    id: record.id,
    memberId: record.memberId,
    membershipId:
      typeof record.membershipId === "string" ? record.membershipId : null,
    firstName: record.firstName,
    lastName: record.lastName,
    mobileNumber: record.mobileNumber,
    email:
      typeof record.email === "string" && record.email.trim()
        ? record.email
        : null,
    branch: record.branch,
    confirmedAt: record.confirmedAt,
  };
}

function isBranch(
  value: unknown,
): value is BndcRegistration["branch"] {
  if (!value || typeof value !== "object") {
    return false;
  }
  const branch = value as Record<string, unknown>;
  return (
    typeof branch.id === "string" &&
    typeof branch.name === "string" &&
    typeof branch.branch === "string"
  );
}
