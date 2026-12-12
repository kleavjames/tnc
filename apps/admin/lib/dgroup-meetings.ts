import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type {
  DgroupAttendee,
  DgroupMeetingOption,
  LeaderDgroupMeeting,
} from "./dgroup-types";
import { SESSION_COOKIE, apiBaseUrl } from "./session-cookie";

export async function listDgroupMeetings(): Promise<DgroupMeetingOption[]> {
  const body = await getJson("/dgroup/meetings");
  if (!Array.isArray(body)) {
    throw new Error("Could not load dgroup meetings.");
  }

  return body.flatMap((item) => {
    const meeting = meetingOption(item);
    return meeting ? [meeting] : [];
  });
}

export async function listLeaderMeetings(
  leaderId: string,
): Promise<LeaderDgroupMeeting[]> {
  const body = await getJson(
    `/dgroup/meetings?leaderId=${encodeURIComponent(leaderId)}`,
  );
  if (!Array.isArray(body)) {
    throw new Error("Could not load dgroup meetings.");
  }

  return body.map((item) => {
    const meeting = leaderMeeting(item);
    if (!meeting) {
      throw new Error("Could not load dgroup meetings.");
    }
    return meeting;
  });
}

async function getJson(path: string): Promise<unknown> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    redirect("/");
  }

  const response = await fetch(`${apiBaseUrl()}${path}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/api/auth/logout");
  }
  if (!response.ok) {
    throw new Error("Could not load dgroup meetings.");
  }
  return response.json();
}

function meetingOption(value: unknown): DgroupMeetingOption | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.name !== "string" ||
    typeof record.time !== "string"
  ) {
    return null;
  }
  return {
    id: record.id,
    name: record.name,
    time: record.time,
    days: stringList(record.days),
  };
}

function leaderMeeting(value: unknown): LeaderDgroupMeeting | null {
  const meeting = meetingOption(value);
  if (!meeting || !value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.description !== "string" ||
    !Array.isArray(record.members)
  ) {
    return null;
  }
  const members: DgroupAttendee[] = [];
  for (const item of record.members) {
    const member = attendee(item);
    if (!member) {
      return null;
    }
    members.push(member);
  }
  return { ...meeting, description: record.description, members };
}

function attendee(value: unknown): DgroupAttendee | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.firstName !== "string" ||
    typeof record.lastName !== "string" ||
    (record.membershipId !== null && typeof record.membershipId !== "string")
  ) {
    return null;
  }
  return {
    id: record.id,
    firstName: record.firstName,
    lastName: record.lastName,
    membershipId:
      typeof record.membershipId === "string" ? record.membershipId : null,
  };
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}
