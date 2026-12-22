import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Separator } from "@repo/ui/components/separator";
import { AccountsManager } from "../../../components/accounts-manager";
import { MyAccountForm } from "../../../components/my-account-form";
import { PushNotificationManager } from "../../../components/push-notification-manager";
import { WriteAccessProvider } from "../../../components/write-access";
import { listAccounts } from "../../../lib/list-accounts";
import { can } from "../../../lib/permissions";
import { readSession } from "../../../lib/session";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const result = await readSession();
  if (result.status !== "ok") {
    redirect("/api/auth/logout");
  }
  const { user } = result.session;
  const accounts = can(user.role, "accounts", "read")
    ? await listAccounts()
    : null;

  return (
    <div className="flex flex-1 flex-col gap-6 p-6 lg:p-8">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          Church
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="max-w-lg text-muted-foreground">
          Manage your admin account and push notifications.
        </p>
      </div>
      <MyAccountForm username={user.username} name={user.name} role={user.role} />
      {accounts ? (
        <>
          <Separator />
          <WriteAccessProvider canWrite={can(user.role, "accounts", "write")}>
            <AccountsManager
              accounts={accounts}
              viewerId={user.id}
              viewerRole={user.role}
            />
          </WriteAccessProvider>
        </>
      ) : null}
      <Separator />
      <PushNotificationManager />
    </div>
  );
}
