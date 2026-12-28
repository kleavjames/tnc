import { LifeStageRefresh } from './life-stage.refresh.js';

describe('LifeStageRefresh', () => {
  it('updates only members whose life stage changed', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'turned-60',
        birthdate: new Date('1966-12-15T00:00:00.000Z'),
        civilStatus: 'married',
        lifeStage: 'married',
      },
      {
        id: 'still-married',
        birthdate: new Date('1970-12-15T00:00:00.000Z'),
        civilStatus: 'married',
        lifeStage: 'married',
      },
    ]);
    const refresh = new LifeStageRefresh({
      member: { findMany, updateMany },
    } as never);

    // Midnight on 1 January in Manila.
    const count = await refresh.refresh(new Date('2026-12-31T16:00:00.000Z'));

    expect(count).toBe(1);
    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['turned-60'] } },
      data: { lifeStage: 'seniors' },
    });
  });
});
