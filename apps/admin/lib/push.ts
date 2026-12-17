"use server";

import { cookies } from "next/headers";
import { SESSION_COOKIE, apiBaseUrl } from "./session-cookie";

export type PushActionResult =
  { success: true; publicKey?: string } | { success: false; error: string };

export type StoredPushSubscription = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

export async function getPushConfig(): Promise<PushActionResult> {
  return callPush("/push/config", "GET");
}

export async function subscribeUser(
  subscription: StoredPushSubscription,
): Promise<PushActionResult> {
  return callPush("/push/subscribe", "POST", subscription);
}

export async function unsubscribeUser(
  endpoint: string,
): Promise<PushActionResult> {
  return callPush("/push/subscribe", "DELETE", { endpoint });
}

export async function sendNotification(
  message: string,
): Promise<PushActionResult> {
  return callPush("/push/test", "POST", { message });
}

async function callPush(
  path: string,
  method: "GET" | "POST" | "DELETE",
  body?: unknown,
): Promise<PushActionResult> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    return { success: false, error: "Unauthorized" };
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    return { success: false, error: "Could not reach the server." };
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    return { success: false, error: errorMessage(payload) };
  }

  const publicKey =
    payload &&
    typeof payload === "object" &&
    "publicKey" in payload &&
    typeof payload.publicKey === "string"
      ? payload.publicKey
      : undefined;

  return { success: true, publicKey };
}

function errorMessage(payload: unknown): string {
  if (!payload || typeof payload !== "object" || !("message" in payload)) {
    return "Request failed.";
  }
  const message = payload.message;
  if (typeof message === "string" && message.length > 0) {
    return message;
  }
  if (Array.isArray(message) && typeof message[0] === "string") {
    return message[0];
  }
  return "Request failed.";
}
