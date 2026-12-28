import type { DgroupFrequency } from "./dgroup-weeks";

export type DgroupMeetingOption = {
  id: string;
  name: string;
  days: string[];
  time: string;
};

export type DgroupPerson = {
  id: string;
  firstName: string;
  lastName: string;
  attendedDates: string[];
};

export type DgroupBranch = {
  id: string;
  branch: string;
};

export type DgroupRoster = {
  id: string;
  name: string;
  description: string;
  days: string[];
  time: string;
  frequency: DgroupFrequency;
  branch: DgroupBranch;
  leader: DgroupPerson;
  members: DgroupPerson[];
};

export type DgroupAttendee = {
  id: string;
  firstName: string;
  lastName: string;
  membershipId: string | null;
  isDgroupLeader: boolean;
};

export type DgroupPendingRequest = {
  id: string;
  member: DgroupAttendee;
};

export type LeaderDgroupMeeting = {
  id: string;
  name: string;
  description: string;
  days: string[];
  time: string;
  frequency: DgroupFrequency;
  members: DgroupAttendee[];
  pending: DgroupPendingRequest[];
};

export type AttendedDgroupMeeting = LeaderDgroupMeeting & {
  leader: DgroupAttendee;
};
