"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2Icon, UserRoundIcon, XIcon } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { lifeStageLabel } from "@repo/ui/lib/life-stage";
import { Modal } from "@repo/ui/modal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import {
  branchLabel,
  formatMemberDate,
  labelize,
  memberName,
} from "../lib/member-display";
import type { Member } from "../lib/members";
import { toast } from "sonner";
import {
  AssignDgroupDialog,
  requestPendingDgroup,
} from "./assign-dgroup-dialog";
import { useCanWrite } from "./write-access";

type Decision = "approve" | "reject";

export function PendingMembersView({ members }: { members: Member[] }) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [selected, setSelected] = React.useState<Member | null>(null);
  const [rejecting, setRejecting] = React.useState<Member | null>(null);
  const rejectTarget = React.useRef<Member | null>(null);
  if (rejecting) {
    rejectTarget.current = rejecting;
  }
  const namedReject = rejecting ?? rejectTarget.current;
  const [busy, setBusy] = React.useState<Decision | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [assigning, setAssigning] = React.useState<Member | null>(null);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [clearingId, setClearingId] = React.useState<string | null>(null);

  function openMember(member: Member) {
    if (busy) {
      return;
    }
    setError(null);
    setSelected(member);
  }

  function askReject(member: Member) {
    if (busy) {
      return;
    }
    setError(null);
    setSelected(null);
    setRejecting(member);
  }

  async function clearDgroup(member: Member) {
    const invitationId = member.dgroupRequest?.id;
    if (!invitationId || busy || clearingId) {
      return;
    }
    setClearingId(member.id);
    setError(null);
    try {
      const response = await fetch(
        `/api/dgroup/invitations/${encodeURIComponent(invitationId)}/reject`,
        { method: "POST" },
      );
      if (!response.ok) {
        setError("Could not remove this dgroup.");
        return;
      }
      toast.success("Dgroup removed.");
      setSelected((current) =>
        current?.id === member.id && current.dgroupRequest
          ? {
              ...current,
              dgroupRequest: {
                ...current.dgroupRequest,
                status: "declined",
              },
            }
          : current,
      );
      router.refresh();
    } catch {
      setError("Could not remove this dgroup.");
    } finally {
      setClearingId(null);
    }
  }

  async function decide(member: Member, decision: Decision) {
    setBusy(decision);
    setError(null);
    try {
      const response = await fetch(
        `/api/members/${encodeURIComponent(member.id)}/${decision}`,
        { method: "POST" },
      );
      if (!response.ok) {
        setError(
          decision === "approve"
            ? "Could not approve this registration."
            : "Could not reject this registration.",
        );
        return;
      }
      toast.success(
        decision === "approve"
          ? "Registration approved."
          : "Registration rejected.",
      );
      setSelected(null);
      setRejecting(null);
      router.refresh();
    } catch {
      setError(
        decision === "approve"
          ? "Could not approve this registration."
          : "Could not reject this registration.",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6 lg:p-8">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          Content
        </p>
        <h1 className="text-3xl font-bold tracking-tight">
          Pending registrations
        </h1>
        <p className="max-w-lg text-muted-foreground">
          Review people who registered and have not been approved yet.
        </p>
      </div>

      {error && !selected && !rejecting ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : null}

      {members.length === 0 ? (
        <p className="rounded-md border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No pending registrations.
        </p>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-bold text-muted-foreground">
                  Name
                </TableHead>
                <TableHead className="font-bold text-muted-foreground">
                  Mobile
                </TableHead>
                <TableHead className="font-bold text-muted-foreground">
                  Branch
                </TableHead>
                <TableHead className="font-bold text-muted-foreground">
                  Dgroup
                </TableHead>
                <TableHead className="font-bold text-muted-foreground">
                  Registered
                </TableHead>
                <TableHead className="text-right font-bold text-muted-foreground">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow
                  key={member.id}
                  className="cursor-pointer"
                  onClick={(event) => {
                    if (
                      event.target instanceof Element &&
                      event.target.closest("button")
                    ) {
                      return;
                    }
                    openMember(member);
                  }}
                >
                  <TableCell>
                    <button
                      type="button"
                      className="font-medium"
                      onClick={() => openMember(member)}
                    >
                      {memberName(member)}
                    </button>
                  </TableCell>
                  <TableCell>{member.mobileNumber}</TableCell>
                  <TableCell>{branchLabel(member.branch)}</TableCell>
                  <TableCell>
                    <DgroupRequest
                      member={member}
                      clearing={clearingId === member.id}
                      disabled={busy !== null || clearingId !== null}
                      onAssign={() => {
                        setAssigning(member);
                        setAssignOpen(true);
                      }}
                      onClear={() => void clearDgroup(member)}
                    />
                  </TableCell>
                  <TableCell>{formatMemberDate(member.createdAt)}</TableCell>
                  <TableCell>
                    {canWrite ? (
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          disabled={busy !== null}
                          onClick={() => void decide(member, "approve")}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={busy !== null}
                          onClick={() => askReject(member)}
                        >
                          Reject
                        </Button>
                      </div>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Modal
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !busy) {
            setSelected(null);
            setError(null);
          }
        }}
        icon={<UserRoundIcon />}
        title={selected ? memberName(selected) : "Registration"}
        description={selected?.membershipId ?? "Pending registration"}
        cancelLabel="Close"
        confirmLabel={busy === "approve" ? "Approving..." : "Approve"}
        confirmVariant="default"
        pending={busy === "approve"}
        confirmDisabled={!canWrite}
        onConfirm={() => {
          if (selected) {
            void decide(selected, "approve");
          }
        }}
        secondaryAction={
          canWrite
            ? {
                label: "Reject",
                disabled: selected === null,
                onClick: () => {
                  if (selected) {
                    askReject(selected);
                  }
                },
              }
            : undefined
        }
      >
        {selected ? (
          <MemberPreview
            member={selected}
            clearing={clearingId === selected.id}
            disabled={busy !== null || clearingId !== null}
            onAssign={() => {
              setAssigning(selected);
              setAssignOpen(true);
              setSelected(null);
            }}
            onClear={() => void clearDgroup(selected)}
          />
        ) : null}
        {error ? <p className="text-destructive">{error}</p> : null}
      </Modal>

      <Modal
        open={rejecting !== null}
        onOpenChange={(open) => {
          if (!open && busy !== "reject") {
            setRejecting(null);
            setError(null);
          }
        }}
        icon={<Trash2Icon />}
        title="Reject registration"
        description="This action cannot be undone."
        confirmLabel={busy === "reject" ? "Rejecting..." : "Reject"}
        pending={busy === "reject"}
        onConfirm={() => {
          if (namedReject) {
            void decide(namedReject, "reject");
          }
        }}
      >
        <p>
          You are about to permanently remove{" "}
          <span className="font-semibold text-foreground">
            “{namedReject ? memberName(namedReject) : "this registration"}”
          </span>
          . They will no longer be in the members database.
        </p>
        {error ? <p className="text-destructive">{error}</p> : null}
      </Modal>

      {assigning ? (
        <AssignDgroupDialog
          member={assigning}
          open={assignOpen}
          onOpenChange={setAssignOpen}
          onAssign={(meeting) => requestPendingDgroup(assigning.id, meeting.id)}
        />
      ) : null}
    </div>
  );
}

function MemberPreview({
  member,
  clearing,
  disabled,
  onAssign,
  onClear,
}: {
  member: Member;
  clearing: boolean;
  disabled: boolean;
  onAssign: () => void;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-col gap-6 text-foreground">
      <PreviewSection title="Personal">
        <PreviewField label="Full name" value={memberName(member)} />
        <PreviewField
          label="Birthdate"
          value={formatMemberDate(member.birthdate)}
        />
        <PreviewField label="Age" value={memberAge(member.birthdate)} />
        <PreviewField label="Gender" value={labelize(member.gender)} />
        <PreviewField
          label="Civil status"
          value={labelize(member.civilStatus)}
        />
        <PreviewField
          label="Life stage"
          value={lifeStageLabel(member.lifeStage)}
        />
      </PreviewSection>
      <PreviewSection title="Contact">
        <PreviewField label="Mobile" value={member.mobileNumber} />
        <PreviewField label="Email" value={member.email} />
        <PreviewField label="Messenger" value={member.messengerName} />
        <PreviewField label="Dgroup">
          <DgroupRequest
            member={member}
            clearing={clearing}
            disabled={disabled}
            onAssign={onAssign}
            onClear={onClear}
          />
        </PreviewField>
      </PreviewSection>
    </div>
  );
}

function DgroupRequest({
  member,
  clearing,
  disabled,
  onAssign,
  onClear,
}: {
  member: Member;
  clearing: boolean;
  disabled: boolean;
  onAssign: () => void;
  onClear: () => void;
}) {
  const canWrite = useCanWrite();
  if (member.dgroupRequest?.status === "pending") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span>{dgroupRequestLabel(member)}</span>
        {canWrite ? (
          <RemoveDgroupButton
            disabled={disabled || clearing}
            onClick={onClear}
          />
        ) : null}
      </span>
    );
  }
  if (!canWrite) {
    return "—";
  }
  return (
    <Button size="sm" variant="outline" disabled={disabled} onClick={onAssign}>
      Assign dgroup
    </Button>
  );
}

function RemoveDgroupButton({
  disabled,
  onClick,
}: {
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="inline-flex size-5 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground transition-colors hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_12%)] hover:text-foreground disabled:opacity-50"
      aria-label="Remove dgroup"
      disabled={disabled}
      onClick={onClick}
    >
      <XIcon className="size-3" />
    </button>
  );
}

function PreviewSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-1">
      <h2 className="font-semibold text-foreground">{title}</h2>
      <dl className="flex flex-col border-t">{children}</dl>
    </section>
  );
}

function dgroupRequestLabel(member: Member): string {
  const request = member.dgroupRequest;
  if (!request) {
    return "—";
  }
  if (request.status === "declined") {
    return "Declined";
  }
  return `${request.leaderName} · ${request.meetingName}`;
}

function memberAge(birthdate: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthdate);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const born = new Date(Date.UTC(year, month - 1, day));
  if (
    born.getUTCFullYear() !== year ||
    born.getUTCMonth() !== month - 1 ||
    born.getUTCDate() !== day
  ) {
    return null;
  }
  const today = new Date();
  let age = today.getFullYear() - year;
  const birthdayReached =
    today.getMonth() > month - 1 ||
    (today.getMonth() === month - 1 && today.getDate() >= day);
  if (!birthdayReached) {
    age -= 1;
  }
  return age >= 0 ? String(age) : null;
}

function PreviewField({
  label,
  value,
  children,
}: {
  label: string;
  value?: string | null;
  children?: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 border-b py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium wrap-break-word text-foreground">
        {children ?? (value || "—")}
      </dd>
    </div>
  );
}
