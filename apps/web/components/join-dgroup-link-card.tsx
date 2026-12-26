"use client";

import * as React from "react";
import { CopyIcon, UserPlusIcon } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Card, CardContent } from "@repo/ui/components/card";

export function JoinDgroupLinkCard({
  message,
  hasMeetings,
}: {
  message: string;
  hasMeetings: boolean;
}) {
  const [shown, setShown] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function copy() {
    setCopied(false);
    setError(null);
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      setError("Could not copy the message.");
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight">Invite link</h2>
          <p className="text-sm text-muted-foreground">
            {hasMeetings
              ? "Invite someone new to your Dgroup. Their registration form will already have you as the leader, and an admin will approve it."
              : "You need a dgroup meeting before you can share an invite link. Ask an admin to add one."}
          </p>
        </div>
        {shown && hasMeetings ? (
          <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm wrap-anywhere whitespace-pre-line">
            {message}
          </p>
        ) : null}
        {copied ? (
          <p className="text-sm text-muted-foreground" role="status">
            Message copied. Paste it in a chat to send it.
          </p>
        ) : null}
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={!hasMeetings}
            onClick={() => setShown(true)}
          >
            <UserPlusIcon />
            Join my dgroup
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!shown || !hasMeetings}
            onClick={() => void copy()}
          >
            <CopyIcon />
            Copy
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
