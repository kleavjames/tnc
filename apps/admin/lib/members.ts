import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { type LifeStage, isLifeStage } from "@repo/ui/lib/life-stage";
import { type AccessRole, isAccessRole } from "./accounts";
import { SESSION_COOKIE, apiBaseUrl } from "./session-cookie";

export type MemberStatus = "pending" | "approved" | "reject";

export type MembershipType = "member" | "dgroup";

export type Member = {
  id: string;
  membershipId: string | null;
  firstName: string;
  lastName: string;
  mobileNumber: string;
  email: string | null;
  messengerName: string | null;
  birthdate: string;
  gender: "male" | "female";
  civilStatus: "single" | "married" | "widowed" | "separated";
  lifeStage: LifeStage;
  isDgroupLeader: boolean;
  preTrueLife: boolean;
  trueLife: boolean;
  baptism: boolean;
  membershipType: MembershipType;
  status: MemberStatus;
  createdAt: string;
  branch: { id: string; name: string; branch: string };
  roles: string[];
  dgroupMeeting: {
    id: string;
    name: string;
    days: string[];
    time: string;
    leader: { firstName: string; lastName: string };
  } | null;
  glc: {
    completed: boolean;
    level: number;
    book: number;
    session: number;
  } | null;
  dgroupMeetings: {
    id: string;
    name: string;
    description: string;
    days: string[];
    time: string;
  }[];
  dgroupRequest: {
    id: string;
    status: "pending" | "declined";
    leaderName: string;
    meetingName: string;
  } | null;
  reportLinkActive: boolean;
  account: { id: string; role: AccessRole } | null;
};

const STATUSES = new Set<MemberStatus>(["pending", "approved", "reject"]);
const MEMBERSHIP_TYPES = new Set<MembershipType>(["member", "dgroup"]);
const GENDERS = new Set<Member["gender"]>(["male", "female"]);
const CIVIL_STATUSES = new Set<Member["civilStatus"]>([
  "single",
  "married",
  "widowed",
  "separated",
]);

export async function listMembers(
  status: "pending" | "approved",
): Promise<Member[]> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    redirect("/");
  }

  const response = await fetch(
    `${apiBaseUrl()}/members?status=${encodeURIComponent(status)}`,
    {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );

  if (response.status === 401) {
    redirect("/api/auth/logout");
  }
  if (!response.ok) {
    throw new Error(await membersError(response));
  }

  const body: unknown = await response.json();
  if (!Array.isArray(body)) {
    throw new Error("Could not load members.");
  }

  return body.flatMap((item) => {
    const member = parseMember(item);
    return member ? [member] : [];
  });
}

export async function getMember(id: string): Promise<Member | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    redirect("/");
  }

  const response = await fetch(
    `${apiBaseUrl()}/members/${encodeURIComponent(id)}`,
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
    throw new Error("Could not load the member.");
  }

  const member = parseMember(await response.json());
  if (!member) {
    throw new Error("Could not load the member.");
  }
  return member;
}

function parseMember(value: unknown): Member | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    (record.membershipId !== null && typeof record.membershipId !== "string") ||
    typeof record.firstName !== "string" ||
    typeof record.lastName !== "string" ||
    typeof record.mobileNumber !== "string" ||
    typeof record.birthdate !== "string" ||
    typeof record.createdAt !== "string" ||
    typeof record.isDgroupLeader !== "boolean" ||
    typeof record.preTrueLife !== "boolean" ||
    typeof record.trueLife !== "boolean" ||
    typeof record.baptism !== "boolean" ||
    !isMembershipType(record.membershipType) ||
    !isStatus(record.status) ||
    !isGender(record.gender) ||
    !isCivilStatus(record.civilStatus) ||
    !isLifeStage(record.lifeStage) ||
    !isBranch(record.branch)
  ) {
    return null;
  }

  const dgroupMeeting = attendedMeeting(record.dgroupMeeting);
  if (dgroupMeeting === undefined) {
    return null;
  }
  const dgroupRequest = requestedDgroup(record.dgroupRequest);
  if (dgroupRequest === undefined) {
    return null;
  }
  const glc = glcSummary(record.glc);
  if (glc === undefined) {
    return null;
  }

  return {
    id: record.id,
    membershipId:
      typeof record.membershipId === "string" ? record.membershipId : null,
    firstName: record.firstName,
    lastName: record.lastName,
    mobileNumber: record.mobileNumber,
    email: optionalText(record.email),
    messengerName: optionalText(record.messengerName),
    birthdate: record.birthdate,
    gender: record.gender,
    civilStatus: record.civilStatus,
    lifeStage: record.lifeStage,
    isDgroupLeader: record.isDgroupLeader,
    preTrueLife: record.preTrueLife,
    trueLife: record.trueLife,
    baptism: record.baptism,
    membershipType: record.membershipType,
    status: record.status,
    createdAt: record.createdAt,
    branch: record.branch,
    roles: roleNames(record.roles),
    dgroupMeeting,
    dgroupMeetings: meetings(record.dgroupMeetings),
    dgroupRequest,
    glc,
    reportLinkActive: record.reportLinkActive === true,
    account: memberAccount(record.account),
  };
}

function memberAccount(value: unknown): Member["account"] {
  if (!value || typeof value !== "object") {
    return null;
  }
  const account = value as Record<string, unknown>;
  return typeof account.id === "string" && isAccessRole(account.role)
    ? { id: account.id, role: account.role }
    : null;
}

function roleNames(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const name = (item as { name?: unknown } | null)?.name;
    return typeof name === "string" ? [name] : [];
  });
}

async function membersError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === "string") {
      return `Could not load members: ${body.message}`;
    }
    if (Array.isArray(body.message)) {
      return `Could not load members: ${body.message.join(", ")}`;
    }
  } catch {
    // status only
  }
  return "Could not load members.";
}

function isMembershipType(value: unknown): value is MembershipType {
  return (
    typeof value === "string" && MEMBERSHIP_TYPES.has(value as MembershipType)
  );
}

function isStatus(value: unknown): value is MemberStatus {
  return typeof value === "string" && STATUSES.has(value as MemberStatus);
}

function isGender(value: unknown): value is Member["gender"] {
  return typeof value === "string" && GENDERS.has(value as Member["gender"]);
}

function isCivilStatus(value: unknown): value is Member["civilStatus"] {
  return (
    typeof value === "string" &&
    CIVIL_STATUSES.has(value as Member["civilStatus"])
  );
}

function isBranch(value: unknown): value is Member["branch"] {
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

function optionalText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function requestedDgroup(value: unknown): Member["dgroupRequest"] | undefined {
  if (value === undefined || value === null) {
    return null;
  }
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const request = value as Record<string, unknown>;
  if (
    typeof request.id !== "string" ||
    !request.id ||
    (request.status !== "pending" && request.status !== "declined") ||
    typeof request.leaderName !== "string" ||
    typeof request.meetingName !== "string"
  ) {
    return undefined;
  }
  return {
    id: request.id,
    status: request.status,
    leaderName: request.leaderName,
    meetingName: request.meetingName,
  };
}

function attendedMeeting(value: unknown): Member["dgroupMeeting"] | undefined {
  if (value === null) {
    return null;
  }
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const meeting = value as Record<string, unknown>;
  const leader = meetingLeader(meeting.leader);
  if (
    typeof meeting.id !== "string" ||
    typeof meeting.name !== "string" ||
    typeof meeting.time !== "string" ||
    !leader
  ) {
    return undefined;
  }
  return {
    id: meeting.id,
    name: meeting.name,
    days: Array.isArray(meeting.days)
      ? meeting.days.filter((day): day is string => typeof day === "string")
      : [],
    time: meeting.time,
    leader,
  };
}

function meetingLeader(
  value: unknown,
): { firstName: string; lastName: string } | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const leader = value as Record<string, unknown>;
  if (
    typeof leader.firstName !== "string" ||
    typeof leader.lastName !== "string"
  ) {
    return null;
  }
  return { firstName: leader.firstName, lastName: leader.lastName };
}

function glcSummary(value: unknown): Member["glc"] | undefined {
  if (value === null) {
    return null;
  }
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const summary = value as Record<string, unknown>;
  if (
    typeof summary.completed !== "boolean" ||
    typeof summary.level !== "number" ||
    typeof summary.book !== "number" ||
    typeof summary.session !== "number"
  ) {
    return undefined;
  }
  return {
    completed: summary.completed,
    level: summary.level,
    book: summary.book,
    session: summary.session,
  };
}

function meetings(value: unknown): Member["dgroupMeetings"] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }
    const meeting = item as Record<string, unknown>;
    if (
      typeof meeting.id !== "string" ||
      typeof meeting.name !== "string" ||
      typeof meeting.time !== "string"
    ) {
      return [];
    }
    return [
      {
        id: meeting.id,
        name: meeting.name,
        description:
          typeof meeting.description === "string" ? meeting.description : "",
        days: Array.isArray(meeting.days)
          ? meeting.days.filter((day): day is string => typeof day === "string")
          : [],
        time: meeting.time,
      },
    ];
  });
}
