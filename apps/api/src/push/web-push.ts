import { sendNotification, setVapidDetails } from 'web-push';

export type VapidConfig = {
  subject: string;
  publicKey: string;
  privateKey: string;
};

export type PushMessage = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

export type PushTransport = {
  send: (
    subscription: PushMessage,
    payload: string,
    vapid: VapidConfig,
  ) => Promise<void>;
};

export const webPushTransport: PushTransport = {
  async send(subscription, payload, vapid) {
    setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
    await sendNotification(subscription, payload);
  },
};
