"use server";

import { apiBaseUrl } from "./api";

export type LeaderMeeting = {
  id: string;
  name: string;
  days: string[];
  time: string;
  leaderFirstName: string;
  leaderLastName: string;
};

const FAILED = "Could not search dgroup leaders.";

export async function searchLeaderMeetings(
  search: string,
): Promise<{ meetings: LeaderMeeting[]; error: string | null }> {
  const text = search.trim();
  if (!text) {
    return { meetings: [], error: null };
  }

  try {
    const response = await fetch(
      `${apiBaseUrl()}/dgroup/leader-meetings?search=${encodeURIComponent(text)}`,
      { cache: "no-store" },
    );
    if (!response.ok) {
      return { meetings: [], error: FAILED };
    }
    const body: unknown = await response.json();
    return { meetings: parseMeetings(body), error: null };
  } catch {
    return { meetings: [], error: FAILED };
  }
}

/** Meetings behind a "Join my dgroup" link. Empty when the link is not usable. */
export async function getMeetingsOfLeader(
  leaderId: string,
): Promise<LeaderMeeting[]> {
  try {
    const response = await fetch(
      `${apiBaseUrl()}/dgroup/leaders/${encodeURIComponent(leaderId)}/meetings`,
      { cache: "no-store" },
    );
    return response.ok ? parseMeetings(await response.json()) : [];
  } catch {
    return [];
  }
}

function parseMeetings(value: unknown): LeaderMeeting[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const meeting = parseMeeting(item);
    return meeting ? [meeting] : [];
  });
}

function parseMeeting(value: unknown): LeaderMeeting | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  const leader = record.leader;
  if (
    typeof record.id !== "string" ||
    typeof record.name !== "string" ||
    typeof record.time !== "string" ||
    !leader ||
    typeof leader !== "object"
  ) {
    return null;
  }
  const person = leader as Record<string, unknown>;
  if (
    typeof person.firstName !== "string" ||
    typeof person.lastName !== "string"
  ) {
    return null;
  }
  return {
    id: record.id,
    name: record.name,
    time: record.time,
    days: Array.isArray(record.days)
      ? record.days.filter((day): day is string => typeof day === "string")
      : [],
    leaderFirstName: person.firstName,
    leaderLastName: person.lastName,
  };
}
