"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@repo/ui/components/field";
import { Input } from "@repo/ui/components/input";
import { type AccessRole, accessRoleLabel } from "../lib/accounts";

export function MyAccountForm({
  username: savedUsername,
  name,
  role,
}: {
  username: string;
  name: string | null;
  role: AccessRole;
}) {
  const router = useRouter();
  const [username, setUsername] = React.useState(savedUsername);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const usernameChanged = username.trim() !== savedUsername;
  const canSave =
    !pending &&
    currentPassword.length > 0 &&
    username.trim().length > 0 &&
    (usernameChanged || newPassword.length > 0);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/accounts/me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          ...(usernameChanged ? { username: username.trim() } : {}),
          ...(newPassword ? { newPassword } : {}),
        }),
      });
      if (!response.ok) {
        setError(await readError(response, "Could not update your account."));
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Account updated.");
      router.refresh();
    } catch {
      setError("Could not update your account.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">My account</h2>
        <p className="text-sm text-muted-foreground">
          {name ? `${name} · ` : ""}
          {accessRoleLabel(role)}
        </p>
      </div>
      <form onSubmit={(event) => void save(event)} className="flex flex-col gap-4">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="account-username">Username</FieldLabel>
            <Input
              id="account-username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="account-new-password">New password</FieldLabel>
            <Input
              id="account-new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
            <FieldDescription>
              At least 8 characters. Leave blank to keep your password.
            </FieldDescription>
          </Field>
          {newPassword ? (
            <Field>
              <FieldLabel htmlFor="account-confirm-password">
                Confirm new password
              </FieldLabel>
              <Input
                id="account-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="account-current-password">
              Current password
            </FieldLabel>
            <Input
              id="account-current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </Field>
        </FieldGroup>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="self-start" disabled={!canSave}>
          {pending ? "Saving..." : "Save changes"}
        </Button>
      </form>
    </div>
  );
}

async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === "string") {
      return body.message;
    }
  } catch {
    // status line only
  }
  return fallback;
}
