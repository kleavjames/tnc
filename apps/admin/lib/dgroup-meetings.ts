import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type {
  AttendedDgroupMeeting,
  DgroupAttendee,
  DgroupBranch,
  DgroupMeetingOption,
  DgroupPendingRequest,
  DgroupPerson,
  DgroupRoster,
  LeaderDgroupMeeting,
} from "./dgroup-types";
import { parseFrequency } from "./dgroup-weeks";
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

export async function listDgroupRosters(): Promise<DgroupRoster[]> {
  const body = await getJson("/dgroup/rosters", "Could not load dgroups.");
  if (!Array.isArray(body)) {
    throw new Error("Could not load dgroups.");
  }

  return body.map((item) => {
    const roster = parseRoster(item);
    if (!roster) {
      throw new Error("Could not load dgroups.");
    }
    return roster;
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

export async function getAttendedMeeting(
  memberId: string,
): Promise<AttendedDgroupMeeting | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    redirect("/");
  }

  const response = await fetch(
    `${apiBaseUrl()}/dgroup/attended-meeting?memberId=${encodeURIComponent(memberId)}`,
    {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );

  if (response.status === 401) {
    redirect("/api/auth/logout");
  }
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error("Could not load the dgroup meeting.");
  }

  const text = await response.text();
  if (!text || text === "null") {
    return null;
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error("Could not load the dgroup meeting.");
  }
  const meeting = attendedMeeting(body);
  if (!meeting) {
    throw new Error("Could not load the dgroup meeting.");
  }
  return meeting;
}

async function getJson(
  path: string,
  error = "Could not load dgroup meetings.",
): Promise<unknown> {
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
    throw new Error(error);
  }
  return response.json();
}

function parseRoster(value: unknown): DgroupRoster | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  const leader = person(record.leader);
  const branch = rosterBranch(record.branch);
  if (
    typeof record.id !== "string" ||
    typeof record.name !== "string" ||
    typeof record.description !== "string" ||
    typeof record.time !== "string" ||
    !leader ||
    !branch ||
    !Array.isArray(record.members)
  ) {
    return null;
  }
  const members: DgroupPerson[] = [];
  for (const item of record.members) {
    const member = person(item);
    if (!member) {
      return null;
    }
    members.push(member);
  }
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    time: record.time,
    days: stringList(record.days),
    frequency: parseFrequency(record.frequency),
    branch,
    leader,
    members,
  };
}

function rosterBranch(value: unknown): DgroupBranch | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.id !== "string" || typeof record.branch !== "string") {
    return null;
  }
  return { id: record.id, branch: record.branch };
}

function person(value: unknown): DgroupPerson | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  const attendedDates = dateList(record.attendedDates);
  if (
    typeof record.id !== "string" ||
    typeof record.firstName !== "string" ||
    typeof record.lastName !== "string" ||
    !attendedDates
  ) {
    return null;
  }
  return {
    id: record.id,
    firstName: record.firstName,
    lastName: record.lastName,
    attendedDates,
  };
}

function dateList(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const dates: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(item)) {
      return null;
    }
    dates.push(item);
  }
  return dates;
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
  const pending = pendingRequests(record.invitations);
  if (!pending) {
    return null;
  }
  return {
    ...meeting,
    description: record.description,
    frequency: parseFrequency(record.frequency),
    members,
    pending,
  };
}

function pendingRequests(value: unknown): DgroupPendingRequest[] | null {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    return null;
  }
  const pending: DgroupPendingRequest[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") {
      return null;
    }
    const record = item as Record<string, unknown>;
    const member = attendee(record.member);
    if (typeof record.id !== "string" || !member) {
      return null;
    }
    pending.push({ id: record.id, member });
  }
  return pending;
}

function attendedMeeting(value: unknown): AttendedDgroupMeeting | null {
  const meeting = leaderMeeting(value);
  if (!meeting || !value || typeof value !== "object") {
    return null;
  }
  const leader = attendee((value as Record<string, unknown>).leader);
  if (!leader) {
    return null;
  }
  return { ...meeting, leader };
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
    isDgroupLeader: record.isDgroupLeader === true,
  };
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}
