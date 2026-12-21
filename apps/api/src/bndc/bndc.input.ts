import { BadRequestException } from '@nestjs/common';

export function parseMemberId(body: unknown): string {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('memberId is required');
  }
  const value = (body as { memberId?: unknown }).memberId;
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestException('memberId is required');
  }
  return value.trim();
}

export function parseSearch(search: unknown): string {
  return typeof search === 'string' ? search.trim() : '';
}
