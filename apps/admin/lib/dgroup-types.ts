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

export type DgroupRoster = {
  id: string;
  name: string;
  days: string[];
  time: string;
  leader: DgroupPerson;
  members: DgroupPerson[];
};

export type DgroupAttendee = {
  id: string;
  firstName: string;
  lastName: string;
  membershipId: string | null;
};

export type LeaderDgroupMeeting = {
  id: string;
  name: string;
  description: string;
  days: string[];
  time: string;
  members: DgroupAttendee[];
};

export type AttendedDgroupMeeting = LeaderDgroupMeeting & {
  leader: DgroupAttendee;
};
