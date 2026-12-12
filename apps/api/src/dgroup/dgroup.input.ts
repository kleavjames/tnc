import { BadRequestException } from '@nestjs/common';

export function parseMemberId(body: unknown): string {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('memberId is required');
  }
  const memberId = (body as { memberId?: unknown }).memberId;
  if (typeof memberId !== 'string' || !memberId.trim()) {
    throw new BadRequestException('memberId is required');
  }
  return memberId.trim();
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

export type MeetingCreate = {
  leaderId: string;
  name: string;
  description: string;
  days: Weekday[];
  time: string;
};

export function parseMeetingCreate(body: unknown): MeetingCreate {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Meeting details are required');
  }
  const record = body as Record<string, unknown>;
  const leaderId =
    typeof record.leaderId === 'string' ? record.leaderId.trim() : '';
  if (!leaderId) {
    throw new BadRequestException('leaderId is required');
  }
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
    leaderId,
    name,
    description:
      typeof record.description === 'string' ? record.description.trim() : '',
    days: WEEKDAYS.filter((day) => days.includes(day)),
    time,
  };
}
