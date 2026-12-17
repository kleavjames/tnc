import type { Metadata } from "next";
import { PushNotificationManager } from "../../../components/push-notification-manager";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-6 lg:p-8">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          Church
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="max-w-lg text-muted-foreground">
          Subscribe this browser to push notifications for your admin account.
        </p>
      </div>
      <PushNotificationManager />
    </div>
  );
}
