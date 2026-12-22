"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { labelize, memberName } from "@/lib/member-display";
import type { RosterRequestRow } from "@/lib/reports";
import { useCanWrite } from "./write-access";

export function PendingActionsView({
  requests,
}: {
  requests: RosterRequestRow[];
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function decide(id: string, action: "approve" | "deny") {
    setBusyId(id);
    setError(null);
    try {
      const response = await fetch(
        `/api/reports/roster-requests/${encodeURIComponent(id)}/${action}`,
        { method: "POST" },
      );
      if (!response.ok) {
        throw new Error(
          await readError(response, `Could not ${action} this request.`),
        );
      }
      toast.success(
        action === "approve" ? "Request approved." : "Request denied.",
      );
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Could not ${action} this request.`,
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 bg-background p-6 lg:p-8">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
          Reports
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Pending actions</h1>
        <p className="text-sm text-muted-foreground">
          Approve or deny roster requests from dgroup leaders.
        </p>
      </div>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {requests.length === 0 ? (
        <p className="rounded-md border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          No pending roster requests.
        </p>
      ) : (
        <div className="overflow-hidden rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Leader</TableHead>
                <TableHead>Meeting</TableHead>
                <TableHead>Member</TableHead>
                <TableHead>Request</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Requested</TableHead>
                {canWrite ? (
                  <TableHead className="text-right">Actions</TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell>{memberName(request.leader)}</TableCell>
                  <TableCell>{request.meeting.name}</TableCell>
                  <TableCell>{memberName(request.member)}</TableCell>
                  <TableCell>{labelize(request.type)}</TableCell>
                  <TableCell className="max-w-64 whitespace-normal">
                    {request.type === "remove" && request.reason
                      ? request.reason
                      : "—"}
                  </TableCell>
                  <TableCell>{formatRequested(request.createdAt)}</TableCell>
                  {canWrite ? (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId !== null}
                          onClick={() => void decide(request.id, "approve")}
                        >
                          Approve
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId !== null}
                          onClick={() => void decide(request.id, "deny")}
                        >
                          Deny
                        </Button>
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function formatRequested(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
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
