import { BadRequestException, NotFoundException } from '@nestjs/common';
import { MediaService } from './media.service.js';

const KEY = 'uploads/media/some-id/guide.pdf';

const row = {
  id: 'm1',
  name: 'Prayer guide',
  key: KEY,
  size: 2048,
  contentType: 'application/pdf',
  createdAt: new Date('2026-12-28T00:00:00.000Z'),
};

function service(media: object, storage: object = {}) {
  return new MediaService({ media } as never, storage as never);
}

describe('MediaService', () => {
  it('lists newest first with a public link and no storage key', async () => {
    const findMany = vi.fn().mockResolvedValue([row]);
    const [item] = await service({ findMany }).list();

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { createdAt: 'desc' } }),
    );
    expect(item).toMatchObject({ name: 'Prayer guide', fileName: 'guide.pdf' });
    expect(item?.link).toMatch(/^https?:\/\/.+\/media\/m1$/);
    expect(item).not.toHaveProperty('key');
  });

  it('takes size and type from storage, not the request', async () => {
    const create = vi.fn().mockResolvedValue(row);
    const describe = vi
      .fn()
      .mockResolvedValue({ size: 2048, contentType: 'application/pdf' });
    await service({ create }, { describe }).create({
      name: ' Prayer guide ',
      key: KEY,
      size: 1,
    });

    expect(create.mock.calls[0]?.[0].data).toEqual({
      name: 'Prayer guide',
      key: KEY,
      size: 2048,
      contentType: 'application/pdf',
    });
  });

  it.each([
    { name: ' ', key: KEY },
    { name: 'Article file', key: 'uploads/some-id/notes.pdf' },
    { name: 'Escape', key: 'uploads/media/../notes.pdf' },
  ])('rejects $name / $key', async (body) => {
    const create = vi.fn();
    const describe = vi.fn();
    await expect(
      service({ create }, { describe }).create(body),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(describe).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a key that was never uploaded', async () => {
    const describe = vi.fn().mockRejectedValue({ name: 'NotFound' });
    await expect(
      service({}, { describe }).create({ name: 'Guide', key: KEY }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns not found when downloading a missing file', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);
    await expect(
      service({ findUnique }).download('missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deletes the row before the stored object', async () => {
    const remove = vi.fn().mockResolvedValue({ deleted: true });
    const deleteRow = vi.fn().mockResolvedValue({ key: KEY });
    await service({ delete: deleteRow }, { remove }).remove('m1');

    expect(remove).toHaveBeenCalledWith(KEY);
    expect(deleteRow.mock.invocationCallOrder[0]).toBeLessThan(
      remove.mock.invocationCallOrder[0]!,
    );
  });

  it('leaves storage alone when the row is already gone', async () => {
    const remove = vi.fn();
    const deleteRow = vi.fn().mockRejectedValue({ code: 'P2025' });
    await expect(
      service({ delete: deleteRow }, { remove }).remove('missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(remove).not.toHaveBeenCalled();
  });
});
