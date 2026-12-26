import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { parseFrequency, type DgroupFrequency } from "./dgroup-weeks";
import { SESSION_COOKIE, apiBaseUrl } from "./session-cookie";

export type ReportPerson = {
  id: string;
  firstName: string;
  lastName: string;
  membershipId: string | null;
};

export type ReportAttendancePerson = ReportPerson & {
  attendedDates: string[];
};

export type ReportPendingRequest = {
  id: string;
  type: "add" | "remove" | "invite";
  member: ReportPerson;
};

export type ReportMeeting = {
  id: string;
  name: string;
  description: string;
  days: string[];
  time: string;
  frequency: DgroupFrequency;
  leader: ReportAttendancePerson;
  members: ReportAttendancePerson[];
  pendingRequests: ReportPendingRequest[];
};

export type ReportGlcSession = {
  id: string;
  number: number;
  title: string;
};

export type ReportGlcBook = {
  id: string;
  number: number;
  title: string;
  sessions: ReportGlcSession[];
};

export type ReportGlcLevel = {
  id: string;
  level: number;
  name: string;
  title: string;
  books: ReportGlcBook[];
};

export type ReportGlcPerson = ReportPerson & {
  started: boolean;
  attendedSessionIds: string[];
  branch: { id: string; branch: string };
};

export type LeaderReport = {
  leader: ReportPerson & { branch: { id: string; branch: string } };
  meetings: ReportMeeting[];
  glc: {
    levels: ReportGlcLevel[];
    people: ReportGlcPerson[];
  };
};

export type ReportLinkStatus = {
  active: boolean;
  expiresAt: string | null;
};

export type RosterRequestRow = {
  id: string;
  type: "add" | "remove" | "invite";
  createdAt: string;
  reason: string | null;
  leader: ReportPerson;
  meeting: { id: string; name: string };
  member: ReportPerson;
};

export async function getLeaderReport(
  leaderId: string,
): Promise<LeaderReport | null> {
  const response = await authedFetch(
    `/reports/leaders/${encodeURIComponent(leaderId)}`,
  );
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error("Could not load this report.");
  }
  const report = parseLeaderReport(await response.json());
  if (!report) {
    throw new Error("Could not load this report.");
  }
  return report;
}

export async function getReportLink(
  leaderId: string,
): Promise<ReportLinkStatus> {
  const response = await authedFetch(
    `/reports/leaders/${encodeURIComponent(leaderId)}/link`,
  );
  if (response.status === 404) {
    return { active: false, expiresAt: null };
  }
  if (!response.ok) {
    throw new Error("Could not load the report link.");
  }
  const body = (await response.json()) as Partial<ReportLinkStatus>;
  return {
    active: body.active === true,
    expiresAt: typeof body.expiresAt === "string" ? body.expiresAt : null,
  };
}

export async function listRosterRequests(): Promise<RosterRequestRow[]> {
  const response = await authedFetch("/reports/roster-requests");
  if (!response.ok) {
    throw new Error("Could not load pending actions.");
  }
  const body: unknown = await response.json();
  if (!Array.isArray(body)) {
    throw new Error("Could not load pending actions.");
  }
  return body.flatMap((item) => {
    const row = parseRosterRequest(item);
    return row ? [row] : [];
  });
}

async function authedFetch(path: string): Promise<Response> {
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
  return response;
}

function parseLeaderReport(value: unknown): LeaderReport | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  const leader = parseLeader(record.leader);
  if (!leader || !Array.isArray(record.meetings) || !record.glc) {
    return null;
  }
  const meetings = record.meetings.flatMap((item) => {
    const meeting = parseMeeting(item);
    return meeting ? [meeting] : [];
  });
  if (meetings.length !== record.meetings.length) {
    return null;
  }
  const glc = parseGlc(record.glc);
  if (!glc) {
    return null;
  }
  return { leader, meetings, glc };
}

function parseLeader(
  value: unknown,
): (ReportPerson & { branch: { id: string; branch: string } }) | null {
  const person = parsePerson(value);
  if (!person || !value || typeof value !== "object") {
    return null;
  }
  const branch = parseBranch((value as { branch?: unknown }).branch);
  if (!branch) {
    return null;
  }
  return { ...person, branch };
}

function parseMeeting(value: unknown): ReportMeeting | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.name !== "string" ||
    typeof record.description !== "string" ||
    typeof record.time !== "string" ||
    !Array.isArray(record.days) ||
    !record.days.every((day) => typeof day === "string") ||
    !Array.isArray(record.members) ||
    !Array.isArray(record.pendingRequests)
  ) {
    return null;
  }
  const leader = parseAttendancePerson(record.leader);
  if (!leader) {
    return null;
  }
  const members = record.members.flatMap((item) => {
    const person = parseAttendancePerson(item);
    return person ? [person] : [];
  });
  const pendingRequests = record.pendingRequests.flatMap((item) => {
    const request = parsePendingRequest(item);
    return request ? [request] : [];
  });
  if (
    members.length !== record.members.length ||
    pendingRequests.length !== record.pendingRequests.length
  ) {
    return null;
  }
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    days: record.days,
    time: record.time,
    frequency: parseFrequency(record.frequency),
    leader,
    members,
    pendingRequests,
  };
}

function parseGlc(value: unknown): LeaderReport["glc"] | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.levels) || !Array.isArray(record.people)) {
    return null;
  }
  const levels = record.levels.flatMap((item) => {
    const level = parseLevel(item);
    return level ? [level] : [];
  });
  const people = record.people.flatMap((item) => {
    const person = parseGlcPerson(item);
    return person ? [person] : [];
  });
  if (
    levels.length !== record.levels.length ||
    people.length !== record.people.length
  ) {
    return null;
  }
  return { levels, people };
}

function parseLevel(value: unknown): ReportGlcLevel | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.level !== "number" ||
    typeof record.name !== "string" ||
    typeof record.title !== "string" ||
    !Array.isArray(record.books)
  ) {
    return null;
  }
  const books = record.books.flatMap((item) => {
    const book = parseBook(item);
    return book ? [book] : [];
  });
  if (books.length !== record.books.length) {
    return null;
  }
  return {
    id: record.id,
    level: record.level,
    name: record.name,
    title: record.title,
    books,
  };
}

function parseBook(value: unknown): ReportGlcBook | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.number !== "number" ||
    typeof record.title !== "string" ||
    !Array.isArray(record.sessions)
  ) {
    return null;
  }
  const sessions = record.sessions.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }
    const session = item as Record<string, unknown>;
    if (
      typeof session.id !== "string" ||
      typeof session.number !== "number" ||
      typeof session.title !== "string"
    ) {
      return [];
    }
    return [
      { id: session.id, number: session.number, title: session.title },
    ];
  });
  if (sessions.length !== record.sessions.length) {
    return null;
  }
  return {
    id: record.id,
    number: record.number,
    title: record.title,
    sessions,
  };
}

function parseGlcPerson(value: unknown): ReportGlcPerson | null {
  const person = parsePerson(value);
  if (!person || !value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  const branch = parseBranch(record.branch);
  if (
    typeof record.started !== "boolean" ||
    !Array.isArray(record.attendedSessionIds) ||
    !record.attendedSessionIds.every((id) => typeof id === "string") ||
    !branch
  ) {
    return null;
  }
  return {
    ...person,
    started: record.started,
    attendedSessionIds: record.attendedSessionIds,
    branch,
  };
}

function parseBranch(
  value: unknown,
): { id: string; branch: string } | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.id !== "string" || typeof record.branch !== "string") {
    return null;
  }
  return { id: record.id, branch: record.branch };
}

function parseAttendancePerson(value: unknown): ReportAttendancePerson | null {
  const person = parsePerson(value);
  if (!person || !value || typeof value !== "object") {
    return null;
  }
  const dates = (value as { attendedDates?: unknown }).attendedDates;
  if (!Array.isArray(dates) || !dates.every((date) => typeof date === "string")) {
    return null;
  }
  return { ...person, attendedDates: dates };
}

function parsePendingRequest(value: unknown): ReportPendingRequest | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  const member = parsePerson(record.member);
  if (
    typeof record.id !== "string" ||
    (record.type !== "add" &&
      record.type !== "remove" &&
      record.type !== "invite") ||
    !member
  ) {
    return null;
  }
  return { id: record.id, type: record.type, member };
}

function parseRosterRequest(value: unknown): RosterRequestRow | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  const leader = parsePerson(record.leader);
  const member = parsePerson(record.member);
  const meeting = record.meeting;
  if (
    typeof record.id !== "string" ||
    typeof record.createdAt !== "string" ||
    (record.type !== "add" &&
      record.type !== "remove" &&
      record.type !== "invite") ||
    !leader ||
    !member ||
    !meeting ||
    typeof meeting !== "object" ||
    typeof (meeting as { id?: unknown }).id !== "string" ||
    typeof (meeting as { name?: unknown }).name !== "string"
  ) {
    return null;
  }
  return {
    id: record.id,
    type: record.type,
    createdAt: record.createdAt,
    reason: typeof record.reason === "string" ? record.reason : null,
    leader,
    meeting: {
      id: (meeting as { id: string }).id,
      name: (meeting as { name: string }).name,
    },
    member,
  };
}

function parsePerson(value: unknown): ReportPerson | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.firstName !== "string" ||
    typeof record.lastName !== "string"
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
