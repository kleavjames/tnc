export type BndcSlots = {
  total: number;
  confirmed: number;
  remaining: number;
};

const FALLBACK_SLOTS: BndcSlots = {
  total: 50,
  confirmed: 0,
  remaining: 50,
};

export function apiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
}

export async function getBndcSlots(): Promise<BndcSlots> {
  try {
    const response = await fetch(`${apiBaseUrl()}/bndc/slots`, {
      cache: "no-store",
    });
    if (!response.ok) {
      return FALLBACK_SLOTS;
    }
    const body: unknown = await response.json();
    return parseSlots(body) ?? FALLBACK_SLOTS;
  } catch {
    return FALLBACK_SLOTS;
  }
}

function parseSlots(value: unknown): BndcSlots | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.total !== "number" ||
    typeof record.confirmed !== "number" ||
    typeof record.remaining !== "number"
  ) {
    return null;
  }
  return {
    total: record.total,
    confirmed: record.confirmed,
    remaining: record.remaining,
  };
}
