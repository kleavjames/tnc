"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import type { DgroupPerson } from "@/lib/dgroup-types";
import { memberName } from "@/lib/member-display";
import type { ReportLinkStatus } from "@/lib/reports";
import { LeaderReportLinkControls } from "./leader-report-link-card";

export function LeaderReportLinkDialog({
  leader,
  open,
  onOpenChange,
}: {
  leader: DgroupPerson;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle>Leader link</DialogTitle>
          <DialogDescription>
            Share a week-long link so {memberName(leader)} can report without
            signing in. It covers every dgroup they lead, and generating a new
            link replaces the previous one.
          </DialogDescription>
        </DialogHeader>
        <LeaderLinkLoader leaderId={leader.id} firstName={leader.firstName} />
      </DialogContent>
    </Dialog>
  );
}

/** Mounts with the dialog, so the status is loaded fresh each time it opens. */
function LeaderLinkLoader({
  leaderId,
  firstName,
}: {
  leaderId: string;
  firstName: string;
}) {
  const [status, setStatus] = React.useState<ReportLinkStatus | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/reports/leaders/${encodeURIComponent(leaderId)}/link`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Could not load the leader link.");
        }
        const body = (await response.json()) as Partial<ReportLinkStatus>;
        setStatus({
          active: body.active === true,
          expiresAt: typeof body.expiresAt === "string" ? body.expiresAt : null,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFailed(true);
        }
      });
    return () => controller.abort();
  }, [leaderId]);

  if (failed) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Could not load the leader link. Close this and try again.
      </p>
    );
  }
  if (!status) {
    return <p className="text-sm text-muted-foreground">Loading link...</p>;
  }
  return (
    <LeaderReportLinkControls
      leaderId={leaderId}
      firstName={firstName}
      initial={status}
    />
  );
}
