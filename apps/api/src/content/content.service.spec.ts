import { BadRequestException } from '@nestjs/common';
import { ContentService } from './content.service.js';

function setup(media: { contentType: string } | null) {
  const upsert = vi.fn().mockResolvedValue({});
  const findUnique = vi.fn().mockResolvedValue(media);
  const service = new ContentService({
    content: { upsert },
    media: { findUnique },
  } as never);
  return { service, upsert };
}

describe('ContentService', () => {
  it('saves a PDF without touching the sermon link', async () => {
    const { service, upsert } = setup({ contentType: 'application/pdf' });
    await service.update({ prayerFastingMediaId: 'm1' });
    expect(upsert.mock.calls[0]?.[0].update).toEqual({
      prayerFastingMediaId: 'm1',
    });
  });

  it.each([null, { contentType: 'image/png' }])(
    'rejects a missing or non-PDF file (%o)',
    async (media) => {
      const { service, upsert } = setup(media);
      await expect(
        service.update({ prayerFastingMediaId: 'm1' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(upsert).not.toHaveBeenCalled();
    },
  );
});
