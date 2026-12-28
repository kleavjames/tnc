import { BadRequestException } from '@nestjs/common';
import { MEDIA_PREFIX, assertUploadKey } from '../storage/storage.keys.js';

const MAX_NAME_LENGTH = 200;

export type MediaInput = {
  name: string;
  key: string;
};

export function parseMediaInput(body: unknown): MediaInput {
  if (!body || typeof body !== 'object') {
    throw new BadRequestException('Media body is required');
  }
  const record = body as Record<string, unknown>;
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  if (!name) {
    throw new BadRequestException('Name is required');
  }
  if (name.length > MAX_NAME_LENGTH) {
    throw new BadRequestException(
      `Name must be ${MAX_NAME_LENGTH} characters or fewer`,
    );
  }
  const key = typeof record.key === 'string' ? record.key : '';
  assertUploadKey(key);
  // Article files live elsewhere under uploads/. Registering one here would let
  // the library delete it.
  if (!key.startsWith(MEDIA_PREFIX)) {
    throw new BadRequestException('invalid object key');
  }
  return { name, key };
}
