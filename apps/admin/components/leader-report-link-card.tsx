"use client";

import * as React from "react";
import { CopyIcon, LinkIcon, UnlinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import { Card, CardContent } from "@repo/ui/components/card";
import { reportLinkMessage } from "@/lib/report-link-message";
import type { ReportLinkStatus } from "@/lib/reports";
import { useCanWrite } from "./write-access";

type LeaderReportLinkProps = {
  leaderId: string;
  firstName: string;
  initial: ReportLinkStatus;
};

export function LeaderReportLinkCard(props: LeaderReportLinkProps) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight">Public link</h2>
          <p className="text-sm text-muted-foreground">
            Share a week-long link so this leader can report without signing in.
            Generating a new link replaces the previous one.
          </p>
        </div>
        <LeaderReportLinkControls {...props} />
      </CardContent>
    </Card>
  );
}

export function LeaderReportLinkControls({
  leaderId,
  firstName,
  initial,
}: LeaderReportLinkProps) {
  const canWrite = useCanWrite();
  const [status, setStatus] = React.useState(initial);
  const [url, setUrl] = React.useState<string | null>(null);
  const message = url ? reportLinkMessage(firstName, url) : null;
  const [busy, setBusy] = React.useState<"generate" | "revoke" | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function generate() {
    setBusy("generate");
    setError(null);
    try {
      const response = await fetch(
        `/api/reports/leaders/${encodeURIComponent(leaderId)}/link`,
        { method: "POST" },
      );
      if (!response.ok) {
        throw new Error(await readError(response, "Could not generate a link."));
      }
      const body = (await response.json()) as {
        url?: unknown;
        expiresAt?: unknown;
      };
      if (typeof body.url !== "string" || typeof body.expiresAt !== "string") {
        throw new Error("Could not generate a link.");
      }
      setUrl(body.url);
      setStatus({ active: true, expiresAt: body.expiresAt });
      toast.success("Report link generated. Copy it now; it is shown once.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate a link.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function copy() {
    if (!message) {
      return;
    }
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Message copied.");
    } catch {
      setError("Could not copy the message.");
    }
  }

  async function revoke() {
    setBusy("revoke");
    setError(null);
    try {
      const response = await fetch(
        `/api/reports/leaders/${encodeURIComponent(leaderId)}/link`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        throw new Error(await readError(response, "Could not revoke the link."));
      }
      setUrl(null);
      setStatus({ active: false, expiresAt: null });
      toast.success("Report link revoked.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not revoke the link.",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {status.active && status.expiresAt ? (
        <p className="text-sm">
          Active until {formatExpiry(status.expiresAt)}.
          {url ? null : " Generate again if you need to copy a new URL."}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">No active link.</p>
      )}
      {message ? (
        <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm wrap-anywhere whitespace-pre-line">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {canWrite ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={busy !== null}
            onClick={() => void generate()}
          >
            <LinkIcon />
            {status.active ? "Generate new link" : "Generate link"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!message || busy !== null}
            onClick={() => void copy()}
          >
            <CopyIcon />
            Copy
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!status.active || busy !== null}
            onClick={() => void revoke()}
          >
            <UnlinkIcon />
            Revoke
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function formatExpiry(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

async function readError(
  response: Response,
  fallback: string,
): Promise<string> {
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
