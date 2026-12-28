import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { parseContentPatch, siteContentId } from './content.input.js';

export type PublicContent = {
  latestSermon: string;
  prayerFastingMediaId: string | null;
};

const contentSelect = {
  latestSermon: true,
  prayerFastingMediaId: true,
} as const;

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublic(): Promise<PublicContent> {
    return this.read();
  }

  async get(): Promise<PublicContent> {
    return this.read();
  }

  async update(body: unknown): Promise<PublicContent> {
    const patch = parseContentPatch(body);
    if (patch.prayerFastingMediaId) {
      await this.assertPdf(patch.prayerFastingMediaId);
    }
    return this.prisma.content.upsert({
      where: { id: siteContentId() },
      create: { id: siteContentId(), ...patch },
      update: patch,
      select: contentSelect,
    });
  }

  private async assertPdf(id: string): Promise<void> {
    const media = await this.prisma.media.findUnique({
      where: { id },
      select: { contentType: true },
    });
    if (!media) {
      throw new BadRequestException('That file is no longer in the library');
    }
    if (media.contentType !== 'application/pdf') {
      throw new BadRequestException('The Prayer and Fasting file must be a PDF');
    }
  }

  private read(): Promise<PublicContent> {
    return this.prisma.content.upsert({
      where: { id: siteContentId() },
      create: { id: siteContentId() },
      update: {},
      select: contentSelect,
    });
  }
}
