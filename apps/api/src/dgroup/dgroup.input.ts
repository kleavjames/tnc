import { BadRequestException } from '@nestjs/common';
import { DGROUP_FREQUENCIES, type DgroupFrequency } from './dgroup-frequency.js';

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

export type AttendancePatch = {
  memberId: string;
  date: string;
  attended: boolean;
};

export function parseAttendance(body: unknown): AttendancePatch {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Attendance details are required');
  }
  const record = body as Record<string, unknown>;
  const memberId =
    typeof record.memberId === 'string' ? record.memberId.trim() : '';
  if (!memberId) {
    throw new BadRequestException('memberId is required');
  }
  if (typeof record.date !== 'string' || !isCalendarDate(record.date)) {
    throw new BadRequestException('date must be YYYY-MM-DD');
  }
  if (typeof record.attended !== 'boolean') {
    throw new BadRequestException('attended is required');
  }
  return { memberId, date: record.date, attended: record.attended };
}

function isCalendarDate(value: string): boolean {
  const match = DATE_ONLY.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return false;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day >= 1 && day <= last;
}

export function parseMemberId(body: unknown): string {
  return requiredId(body, 'memberId');
}

export function parseMeetingId(body: unknown): string {
  return requiredId(body, 'meetingId');
}

function requiredId(body: unknown, field: 'memberId' | 'meetingId'): string {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException(`${field} is required`);
  }
  const value = (body as Record<string, unknown>)[field];
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestException(`${field} is required`);
  }
  return value.trim();
}

export function parseSearch(search: unknown): string {
  return typeof search === 'string' ? search.trim() : '';
}

export function parseLeaderId(leaderId: unknown): string {
  return typeof leaderId === 'string' ? leaderId.trim() : '';
}

const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;

type Weekday = (typeof WEEKDAYS)[number];

export type MeetingDetails = {
  name: string;
  description: string;
  days: Weekday[];
  time: string;
  /** Left out by callers that do not ask. Create then uses weekly. */
  frequency?: DgroupFrequency;
};

export type MeetingCreate = MeetingDetails & {
  leaderId: string;
};

export function parseMeetingCreate(body: unknown): MeetingCreate {
  const record = meetingRecord(body);
  const leaderId =
    typeof record.leaderId === 'string' ? record.leaderId.trim() : '';
  if (!leaderId) {
    throw new BadRequestException('leaderId is required');
  }
  return { leaderId, ...parseMeetingDetails(record) };
}

export function parseMeetingUpdate(body: unknown): MeetingDetails {
  return parseMeetingDetails(meetingRecord(body));
}

function meetingRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Meeting details are required');
  }
  return body as Record<string, unknown>;
}

function parseMeetingDetails(record: Record<string, unknown>): MeetingDetails {
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  if (!name) {
    throw new BadRequestException('name is required');
  }
  if (!Array.isArray(record.days) || record.days.length === 0) {
    throw new BadRequestException('days needs at least one day');
  }
  const days = [
    ...new Set(
      record.days.map((day) => {
        if (typeof day === 'string' && WEEKDAYS.includes(day as Weekday)) {
          return day as Weekday;
        }
        throw new BadRequestException('days is invalid');
      }),
    ),
  ];
  const time = typeof record.time === 'string' ? record.time.trim() : '';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new BadRequestException('time must be HH:MM');
  }
  return {
    name,
    description:
      typeof record.description === 'string' ? record.description.trim() : '',
    days: WEEKDAYS.filter((day) => days.includes(day)),
    time,
    ...(record.frequency === undefined
      ? {}
      : { frequency: parseFrequency(record.frequency) }),
  };
}

function parseFrequency(value: unknown): DgroupFrequency {
  const frequency = DGROUP_FREQUENCIES.find((item) => item === value);
  if (!frequency) {
    throw new BadRequestException('frequency is invalid');
  }
  return frequency;
}
