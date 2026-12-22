"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SearchIcon, Trash2Icon, UserPlusIcon } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
import { Button } from "@repo/ui/components/button";
import { Card, CardContent } from "@repo/ui/components/card";
import { Input } from "@repo/ui/components/input";
import { Modal } from "@repo/ui/modal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { CreateMemberDialog } from "./create-member-dialog";
import { BNDC_SLOT_TOTAL, type BndcRegistration } from "../lib/bndc-types";
import type { ChurchBranch } from "../lib/church-branches";
import { memberAvatarTone, memberInitials } from "../lib/member-avatar";
import { branchLabel, formatMemberDate, memberName } from "../lib/member-display";
import { useCanWrite } from "./write-access";

type AvailableMember = {
  id: string;
  firstName: string;
  lastName: string;
  membershipId: string | null;
};

export function BndcView({
  registrations,
  churchBranches,
}: {
  registrations: BndcRegistration[];
  churchBranches: ChurchBranch[];
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<AvailableMember[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [searchError, setSearchError] = React.useState<string | null>(null);
  const [addingId, setAddingId] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [removing, setRemoving] = React.useState<BndcRegistration | null>(null);
  const [pendingRemove, setPendingRemove] = React.useState(false);
  const [removeError, setRemoveError] = React.useState<string | null>(null);
  const requestId = React.useRef(0);
  const confirmed = registrations.length;
  const remaining = Math.max(0, BNDC_SLOT_TOTAL - confirmed);
  const full = remaining === 0;
  const text = query.trim();
  const showEmpty =
    text.length > 0 && !searching && results.length === 0 && !searchError;
  const showPanel =
    searching || searchError !== null || showEmpty || results.length > 0;

  React.useEffect(() => {
    const id = requestId.current + 1;
    requestId.current = id;
    if (!text) {
      setResults([]);
      setSearching(false);
      setSearchError(null);
      return;
    }

    const timer = window.setTimeout(() => {
      setSearching(true);
      void fetch(
        `/api/bndc/available-members?search=${encodeURIComponent(text)}`,
      )
        .then(async (response) => {
          if (requestId.current !== id) {
            return;
          }
          if (!response.ok) {
            throw new Error(
              await readError(response, "Could not search members."),
            );
          }
          const body: unknown = await response.json();
          setResults(parseAvailable(body));
          setSearchError(null);
        })
        .catch((err: unknown) => {
          if (requestId.current !== id) {
            return;
          }
          setResults([]);
          setSearchError(
            err instanceof Error ? err.message : "Could not search members.",
          );
        })
        .finally(() => {
          if (requestId.current === id) {
            setSearching(false);
          }
        });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [text]);

  async function confirmMember(memberId: string, name: string) {
    setAddingId(memberId);
    try {
      const response = await fetch("/api/bndc/registrations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ memberId }),
      });
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not confirm this member."),
        );
      }
      setQuery("");
      setResults([]);
      toast.success(`${name} is confirmed for BNDC.`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not confirm this member.",
      );
    } finally {
      setAddingId(null);
    }
  }

  async function remove() {
    if (!removing) {
      return;
    }
    setPendingRemove(true);
    setRemoveError(null);
    try {
      const response = await fetch(
        `/api/bndc/registrations/${encodeURIComponent(removing.memberId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not remove this participant."),
        );
      }
      toast.success(`${memberName(removing)} was removed from BNDC.`);
      setRemoving(null);
      router.refresh();
    } catch (err) {
      setRemoveError(
        err instanceof Error
          ? err.message
          : "Could not remove this participant.",
      );
    } finally {
      setPendingRemove(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 bg-background p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
            BNDC
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            Confirmed participants
          </h1>
          <p className="text-sm text-muted-foreground">
            Members confirmed to join Beyond the Numbers Discipleship Conference.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <StatCard label="Confirmed" value={String(confirmed)} />
          <StatCard label="Slots left" value={String(remaining)} />
        </div>
      </div>

      {canWrite ? (
        <div className="relative w-full max-w-sm">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            disabled={addingId !== null}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a member to add"
            aria-label="Search a member to add"
            className="bg-card pl-8"
          />
          {showPanel ? (
            <div className="absolute top-full right-0 left-0 z-40 mt-1 rounded-md border bg-card p-2 shadow-sm">
              {searchError ? (
                <p className="px-2 py-1.5 text-sm text-destructive" role="alert">
                  {searchError}
                </p>
              ) : null}
              {searching ? (
                <p className="px-2 py-1.5 text-sm text-muted-foreground">
                  Searching...
                </p>
              ) : null}
              {results.length > 0 ? (
                <ul className="flex flex-col">
                  {results.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {memberName(member)}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {member.membershipId ?? "No membership ID"}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        disabled={full || addingId !== null}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() =>
                          void confirmMember(member.id, memberName(member))
                        }
                      >
                        {addingId === member.id ? "Adding..." : "Add"}
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {showEmpty ? (
                <div className="flex flex-col gap-2 px-2 py-1.5">
                  <p className="text-sm text-muted-foreground">
                    No members match this search.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setCreateOpen(true)}
                  >
                    <UserPlusIcon />
                    Create member
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {full ? (
        <p className="text-sm text-muted-foreground">
          All {BNDC_SLOT_TOTAL} slots are confirmed.
        </p>
      ) : null}

      <CreateMemberDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        branches={churchBranches}
        onCreated={async (memberId) => {
          await confirmMember(memberId, "This member");
        }}
      />

      <Modal
        open={removing !== null}
        onOpenChange={(open) => {
          if (pendingRemove) {
            return;
          }
          if (!open) {
            setRemoving(null);
            setRemoveError(null);
          }
        }}
        icon={<Trash2Icon />}
        title="Remove participant"
        description="This frees a BNDC slot."
        confirmLabel={pendingRemove ? "Removing..." : "Remove"}
        pending={pendingRemove}
        onConfirm={() => void remove()}
      >
        <p>
          Remove{" "}
          <span className="font-semibold text-foreground">
            “{removing ? memberName(removing) : ""}”
          </span>{" "}
          from the confirmed BNDC list?
        </p>
        {removeError ? (
          <p className="text-destructive">{removeError}</p>
        ) : null}
      </Modal>

      {registrations.length === 0 ? (
        <p className="rounded-md border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          No members are confirmed for BNDC yet.
        </p>
      ) : (
        <div className="min-w-0 overflow-hidden rounded-md border bg-card">
          <Table className="border-separate border-spacing-0">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Member
                </TableHead>
                <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Membership ID
                </TableHead>
                <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Mobile
                </TableHead>
                <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Email
                </TableHead>
                <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Branch
                </TableHead>
                <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Confirmed
                </TableHead>
                {canWrite ? (
                  <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                    Actions
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody className="[&_tr:last-child_td]:border-b-0">
              {registrations.map((registration) => (
                <TableRow key={registration.id} className="hover:bg-transparent">
                  <TableCell className="border-b bg-card">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback
                          className={memberAvatarTone(registration.memberId)}
                        >
                          {memberInitials(registration)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium">
                        {memberName(registration)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="border-b bg-card">
                    {registration.membershipId ?? "—"}
                  </TableCell>
                  <TableCell className="border-b bg-card">
                    {registration.mobileNumber}
                  </TableCell>
                  <TableCell className="border-b bg-card">
                    {registration.email ?? "—"}
                  </TableCell>
                  <TableCell className="border-b bg-card">
                    {branchLabel(registration.branch)}
                  </TableCell>
                  <TableCell className="border-b bg-card">
                    {formatMemberDate(registration.confirmedAt)}
                  </TableCell>
                  {canWrite ? (
                    <TableCell className="border-b bg-card">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${memberName(registration)}`}
                        onClick={() => setRemoving(registration)}
                      >
                        <Trash2Icon />
                      </Button>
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

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card size="sm" className="min-w-28">
      <CardContent className="flex flex-col gap-1">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          {label}
        </p>
        <p className="text-3xl font-bold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  );
}

function parseAvailable(value: unknown): AvailableMember[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }
    const record = item as Record<string, unknown>;
    if (
      typeof record.id !== "string" ||
      typeof record.firstName !== "string" ||
      typeof record.lastName !== "string" ||
      (record.membershipId !== null && typeof record.membershipId !== "string")
    ) {
      return [];
    }
    return [
      {
        id: record.id,
        firstName: record.firstName,
        lastName: record.lastName,
        membershipId:
          typeof record.membershipId === "string" ? record.membershipId : null,
      },
    ];
  });
}

async function readError(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === "string" && body.message) {
      return body.message;
    }
    if (Array.isArray(body.message)) {
      return body.message.join(", ");
    }
  } catch {
    // status line only
  }
  return fallback;
}
