import {
  BadRequestException,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  webPushTransport,
  type PushMessage,
  type PushTransport,
  type VapidConfig,
} from './web-push.js';

const NOTIFICATION_ICON = '/icon-192x192.png';

type SubscriptionRow = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly transport?: PushTransport,
  ) {}

  config(): { publicKey: string } {
    return { publicKey: this.vapid().publicKey };
  }

  async subscribe(userId: string, body: unknown): Promise<{ success: true }> {
    this.vapid();
    const subscription = parseSubscription(body);
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: subscription.endpoint },
      create: {
        userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
      update: {
        userId,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      },
    });
    return { success: true };
  }

  async unsubscribe(userId: string, body: unknown): Promise<{ success: true }> {
    const endpoint = parseEndpoint(body);
    await this.prisma.pushSubscription.deleteMany({
      where: { endpoint, userId },
    });
    return { success: true };
  }

  async sendTest(
    userId: string,
    body: unknown,
  ): Promise<{ success: true } | { success: false; error: string }> {
    const vapid = this.vapid();
    const message = parseMessage(body);
    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: { userId },
    });
    if (subscriptions.length === 0) {
      throw new BadRequestException('No subscription available');
    }

    const payload = JSON.stringify({
      title: 'Test Notification',
      body: message,
      icon: NOTIFICATION_ICON,
    });
    const transport = this.transport ?? webPushTransport;
    let delivered = 0;

    for (const subscription of subscriptions) {
      try {
        await transport.send(toPushMessage(subscription), payload, vapid);
        delivered += 1;
      } catch (error) {
        if (isStaleSubscription(error)) {
          await this.prisma.pushSubscription.delete({
            where: { id: subscription.id },
          });
        } else {
          this.logger.error('Failed to send push notification');
        }
      }
    }

    if (delivered === 0) {
      return { success: false, error: 'Failed to send notification' };
    }
    return { success: true };
  }

  private vapid(): VapidConfig {
    const publicKey = process.env.VAPID_PUBLIC_KEY?.trim() ?? '';
    const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() ?? '';
    const subject = process.env.VAPID_SUBJECT?.trim() ?? '';
    if (!publicKey || !privateKey || !subject) {
      throw new ServiceUnavailableException(
        'Push notifications are not configured.',
      );
    }
    return { publicKey, privateKey, subject };
  }
}

function parseSubscription(body: unknown): PushMessage {
  if (!body || typeof body !== 'object') {
    throw new BadRequestException('Invalid push subscription');
  }
  const value = body as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  const endpoint = stringValue(value.endpoint);
  const p256dh = stringValue(value.keys?.p256dh);
  const auth = stringValue(value.keys?.auth);
  if (!endpoint || !p256dh || !auth) {
    throw new BadRequestException('Invalid push subscription');
  }
  return { endpoint, keys: { p256dh, auth } };
}

function parseEndpoint(body: unknown): string {
  if (!body || typeof body !== 'object') {
    throw new BadRequestException('Invalid push subscription');
  }
  const endpoint = stringValue((body as { endpoint?: unknown }).endpoint);
  if (!endpoint) {
    throw new BadRequestException('Invalid push subscription');
  }
  return endpoint;
}

function parseMessage(body: unknown): string {
  if (!body || typeof body !== 'object') {
    throw new BadRequestException('Message is required');
  }
  const message = stringValue((body as { message?: unknown }).message);
  if (!message) {
    throw new BadRequestException('Message is required');
  }
  return message;
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function toPushMessage(subscription: SubscriptionRow): PushMessage {
  return {
    endpoint: subscription.endpoint,
    keys: { p256dh: subscription.p256dh, auth: subscription.auth },
  };
}

function isStaleSubscription(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('statusCode' in error)) {
    return false;
  }
  const statusCode = error.statusCode;
  return statusCode === 404 || statusCode === 410;
}
