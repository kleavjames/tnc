import { ServiceUnavailableException } from '@nestjs/common';
import { PushService } from './push.service.js';

const subscription = {
  endpoint: 'https://push.example/device',
  keys: { p256dh: 'p256', auth: 'auth-secret' },
};

function prismaMock() {
  return {
    pushSubscription: {
      upsert: vi.fn().mockResolvedValue({}),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      findMany: vi.fn().mockResolvedValue([]),
      delete: vi.fn().mockResolvedValue({}),
    },
  };
}

describe('PushService', () => {
  beforeEach(() => {
    vi.stubEnv('VAPID_PUBLIC_KEY', 'public-key');
    vi.stubEnv('VAPID_PRIVATE_KEY', 'private-key');
    vi.stubEnv('VAPID_SUBJECT', 'mailto:admin@truenorth.church');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('upserts by endpoint and assigns the current user', async () => {
    const prisma = prismaMock();
    const service = new PushService(prisma as never, { send: vi.fn() });

    await expect(service.subscribe('user-1', subscription)).resolves.toEqual({
      success: true,
    });
    expect(prisma.pushSubscription.upsert).toHaveBeenCalledWith({
      where: { endpoint: subscription.endpoint },
      create: {
        userId: 'user-1',
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
      update: {
        userId: 'user-1',
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
    });
  });

  it('deletes a subscription when the push service returns 404 or 410', async () => {
    for (const statusCode of [404, 410]) {
      const prisma = prismaMock();
      prisma.pushSubscription.findMany.mockResolvedValue([
        {
          id: 'row-1',
          userId: 'user-1',
          endpoint: subscription.endpoint,
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
        },
      ]);
      const send = vi
        .fn()
        .mockRejectedValue(Object.assign(new Error('gone'), { statusCode }));
      const service = new PushService(prisma as never, { send });

      await expect(
        service.sendTest('user-1', { message: 'Hello' }),
      ).resolves.toEqual({
        success: false,
        error: 'Failed to send notification',
      });
      expect(prisma.pushSubscription.delete).toHaveBeenCalledWith({
        where: { id: 'row-1' },
      });
    }
  });

  it('refuses to subscribe when VAPID keys are missing', async () => {
    vi.stubEnv('VAPID_PUBLIC_KEY', '');
    const service = new PushService(prismaMock() as never, { send: vi.fn() });

    await expect(
      service.subscribe('user-1', subscription),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
