"use client";

import { useEffect, useState } from "react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import {
  getPushConfig,
  sendNotification,
  subscribeUser,
  unsubscribeUser,
} from "../lib/push";
import { registerPushServiceWorker } from "./service-worker-registration";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let index = 0; index < rawData.length; ++index) {
    outputArray[index] = rawData.charCodeAt(index);
  }
  return outputArray;
}

export function PushNotificationManager() {
  const [isSupported, setIsSupported] = useState<boolean | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(
    null,
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setIsSupported(false);
      return;
    }

    setIsSupported(true);
    let cancelled = false;
    void registerPushServiceWorker().then(async (registration) => {
      const current = await registration.pushManager.getSubscription();
      if (!cancelled) {
        setSubscription(current);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  async function subscribeToPush() {
    setError(null);
    setNotice(null);
    setPending(true);
    try {
      const config = await getPushConfig();
      if (!config.success || !config.publicKey) {
        setError(
          config.success
            ? "Push notifications are not configured."
            : config.error,
        );
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const next = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(config.publicKey),
      });
      const serialized = next.toJSON();
      if (
        !serialized.endpoint ||
        !serialized.keys?.p256dh ||
        !serialized.keys.auth
      ) {
        setError("Could not read the push subscription.");
        return;
      }

      const saved = await subscribeUser({
        endpoint: serialized.endpoint,
        keys: {
          p256dh: serialized.keys.p256dh,
          auth: serialized.keys.auth,
        },
      });
      if (!saved.success) {
        await next.unsubscribe();
        setError(saved.error);
        return;
      }
      setSubscription(next);
    } catch {
      setError("Could not subscribe to notifications.");
    } finally {
      setPending(false);
    }
  }

  async function unsubscribeFromPush() {
    if (!subscription) {
      return;
    }
    setError(null);
    setNotice(null);
    setPending(true);
    const endpoint = subscription.endpoint;
    try {
      await subscription.unsubscribe();
      setSubscription(null);
      const removed = await unsubscribeUser(endpoint);
      if (!removed.success) {
        setError(removed.error);
      }
    } catch {
      setError("Could not unsubscribe from notifications.");
    } finally {
      setPending(false);
    }
  }

  async function sendTestNotification() {
    if (!subscription) {
      return;
    }
    setError(null);
    setNotice(null);
    setPending(true);
    try {
      const result = await sendNotification(message);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setMessage("");
      setNotice("Notification sent.");
    } catch {
      setError("Could not send the notification.");
    } finally {
      setPending(false);
    }
  }

  if (isSupported === null) {
    return null;
  }

  if (!isSupported) {
    return <p>Push notifications are not supported in this browser.</p>;
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Push notifications</h2>
        <p className="text-sm text-muted-foreground">
          {subscription
            ? "This browser is subscribed. A test message is sent only to you."
            : "You are not subscribed to push notifications."}
        </p>
      </div>

      {subscription ? (
        <div className="flex flex-col gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => void unsubscribeFromPush()}
          >
            Unsubscribe
          </Button>
          <Input
            type="text"
            placeholder="Enter notification message"
            value={message}
            disabled={pending}
            onChange={(event) => setMessage(event.target.value)}
          />
          <Button
            type="button"
            disabled={pending || message.trim().length === 0}
            onClick={() => void sendTestNotification()}
          >
            Send test
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          disabled={pending}
          onClick={() => void subscribeToPush()}
        >
          Subscribe
        </Button>
      )}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {notice ? (
        <p className="text-sm text-muted-foreground">{notice}</p>
      ) : null}
    </div>
  );
}
