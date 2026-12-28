import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { MEDIA_PREFIX } from '../storage/storage.keys.js';
import { StorageService } from '../storage/storage.service.js';
import { webBaseUrl } from '../web-url.js';
import { parseMediaInput } from './media.input.js';

/** `Media.size` is a 32-bit integer column. */
const MAX_SIZE = 2_147_483_647;

const mediaSelect = {
  id: true,
  name: true,
  key: true,
  size: true,
  contentType: true,
  createdAt: true,
} as const;

type MediaRow = {
  id: string;
  name: string;
  key: string;
  size: number;
  contentType: string;
  createdAt: Date;
};

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async list() {
    const rows = await this.prisma.media.findMany({
      orderBy: { createdAt: 'desc' },
      select: mediaSelect,
    });
    return rows.map(toItem);
  }

  createUpload(filename: string, contentType: string) {
    return this.storage.createUpload(filename, contentType, MEDIA_PREFIX);
  }

  async create(body: unknown) {
    const { name, key } = parseMediaInput(body);
    const { size, contentType } = await this.describe(key);
    if (size > MAX_SIZE) {
      await this.removeObject(key);
      throw new BadRequestException('Files must be smaller than 2 GB');
    }

    try {
      const row = await this.prisma.media.create({
        data: { name, key, size, contentType },
        select: mediaSelect,
      });
      return toItem(row);
    } catch (error) {
      if (errorField(error, 'code') === 'P2002') {
        throw new BadRequestException('That file is already in the library');
      }
      throw error;
    }
  }

  async download(id: string) {
    const media = await this.prisma.media.findUnique({
      where: { id },
      select: { key: true },
    });
    if (!media) {
      throw new NotFoundException('File not found');
    }
    return this.storage.download(media.key);
  }

  async remove(id: string) {
    let key: string;
    try {
      ({ key } = await this.prisma.media.delete({
        where: { id },
        select: { key: true },
      }));
    } catch (error) {
      if (errorField(error, 'code') === 'P2025') {
        throw new NotFoundException('File not found');
      }
      throw error;
    }
    await this.removeObject(key);
    return { deleted: true as const };
  }

  private async describe(key: string) {
    try {
      return await this.storage.describe(key);
    } catch (error) {
      if (errorField(error, 'name') === 'NotFound') {
        throw new BadRequestException('The file has not been uploaded');
      }
      throw error;
    }
  }

  /** A leftover object is unreachable, so a storage failure is only logged. */
  private async removeObject(key: string) {
    try {
      await this.storage.remove(key);
    } catch (error) {
      this.logger.error(`Could not delete ${key} from storage`, error);
    }
  }
}

function toItem({ key, ...row }: MediaRow) {
  return {
    ...row,
    fileName: key.split('/').pop() ?? key,
    link: `${webBaseUrl()}/media/${row.id}`,
  };
}

function errorField(error: unknown, field: 'code' | 'name'): unknown {
  return typeof error === 'object' && error !== null
    ? (error as Record<string, unknown>)[field]
    : undefined;
}
