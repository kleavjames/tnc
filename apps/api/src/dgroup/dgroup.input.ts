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
