import { BadRequestException } from '@nestjs/common';

const SITE_CONTENT_ID = 'site';

export type ContentPatch = {
  latestSermon?: string;
  prayerFastingMediaId?: string | null;
};

/** Each field is optional, so one card can be saved without touching the others. */
export function parseContentPatch(body: unknown): ContentPatch {
  if (!body || typeof body !== 'object') {
    throw new BadRequestException('Content body is required');
  }
  const record = body as Record<string, unknown>;
  const patch: ContentPatch = {};
  if (record.latestSermon !== undefined) {
    patch.latestSermon = parseLatestSermon(record.latestSermon);
  }
  if (record.prayerFastingMediaId !== undefined) {
    patch.prayerFastingMediaId = parseMediaId(record.prayerFastingMediaId);
  }
  if (Object.keys(patch).length === 0) {
    throw new BadRequestException('No content changes were sent');
  }
  return patch;
}

export function siteContentId(): string {
  return SITE_CONTENT_ID;
}

function parseLatestSermon(value: unknown): string {
  if (typeof value !== 'string') {
    throw new BadRequestException('latestSermon must be text');
  }
  const latestSermon = value.trim();
  if (latestSermon.length > 0 && !isHttpUrl(latestSermon)) {
    throw new BadRequestException('latestSermon must be an http or https URL');
  }
  return latestSermon;
}

function parseMediaId(value: unknown): string | null {
  if (value === null) {
    return null;
  }
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestException(
      'prayerFastingMediaId must be a media id or null',
    );
  }
  return value.trim();
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
