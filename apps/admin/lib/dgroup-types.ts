export type DgroupMeetingOption = {
  id: string;
  name: string;
  days: string[];
  time: string;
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
