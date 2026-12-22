import { BadRequestException } from '@nestjs/common';

const REQUEST_TYPES = ['add', 'remove', 'invite'] as const;

export type RosterRequestType = (typeof REQUEST_TYPES)[number];

export type RosterRequestInput = {
  meetingId: string;
  memberId: string;
  type: RosterRequestType;
  reason: string | null;
};

const REASON_MAX_LENGTH = 500;

export function parseRosterRequest(body: unknown): RosterRequestInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Roster request details are required');
  }
  const record = body as Record<string, unknown>;
  const meetingId =
    typeof record.meetingId === 'string' ? record.meetingId.trim() : '';
  const memberId =
    typeof record.memberId === 'string' ? record.memberId.trim() : '';
  const type = record.type;
  if (!meetingId) {
    throw new BadRequestException('meetingId is required');
  }
  if (!memberId) {
    throw new BadRequestException('memberId is required');
  }
  if (
    typeof type !== 'string' ||
    !REQUEST_TYPES.includes(type as RosterRequestType)
  ) {
    throw new BadRequestException('type must be add, remove, or invite');
  }
  const requestType = type as RosterRequestType;
  if (requestType !== 'remove') {
    return { meetingId, memberId, type: requestType, reason: null };
  }
  const reason = typeof record.reason === 'string' ? record.reason.trim() : '';
  if (!reason) {
    throw new BadRequestException('reason is required');
  }
  if (reason.length > REASON_MAX_LENGTH) {
    throw new BadRequestException('reason must be 500 characters or fewer');
  }
  return { meetingId, memberId, type: requestType, reason };
}

export function parseToken(token: unknown): string {
  return typeof token === 'string' ? token.trim() : '';
}

export function parseLeaderId(leaderId: unknown): string {
  const id = typeof leaderId === 'string' ? leaderId.trim() : '';
  if (!id) {
    throw new BadRequestException('leaderId is required');
  }
  return id;
}
