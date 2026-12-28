"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightLeftIcon,
  CrownIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  UserMinusIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
import { Button } from "@repo/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { Textarea } from "@repo/ui/components/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@repo/ui/components/tooltip";
import { ChoiceGroup } from "@repo/ui/choice-group";
import { Modal } from "@repo/ui/modal";
import {
  AssignDgroupDialog,
  moveMemberToMeeting,
} from "@/components/assign-dgroup-dialog";
import type {
  AttendedDgroupMeeting,
  DgroupAttendee,
  DgroupPendingRequest,
  LeaderDgroupMeeting,
} from "@/lib/dgroup-types";
import {
  DGROUP_FREQUENCIES,
  frequencyLabel,
  type DgroupFrequency,
} from "@/lib/dgroup-weeks";
import { memberAvatarTone, memberInitials } from "@/lib/member-avatar";
import { labelize, memberName } from "@/lib/member-display";
import { useCanWrite } from "./write-access";

const WEEKDAYS = [
  { value: "sunday", label: "Sun" },
  { value: "monday", label: "Mon" },
  { value: "tuesday", label: "Tue" },
  { value: "wednesday", label: "Wed" },
  { value: "thursday", label: "Thu" },
  { value: "friday", label: "Fri" },
  { value: "saturday", label: "Sat" },
] as const;

const MEMBER_COLUMN = "14rem";
const ID_COLUMN = "11rem";
const ROLE_COLUMN = "7rem";
const ACTIONS_COLUMN = "5.75rem";

export function DgroupMeetingsPanel({
  leaderId,
  meetings,
  attended,
}: {
  leaderId: string;
  meetings: LeaderDgroupMeeting[];
  attended: AttendedDgroupMeeting | null;
}) {
  const canWrite = useCanWrite();
  const [creating, setCreating] = React.useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {canWrite ? (
          <Button type="button" onClick={() => setCreating(true)}>
            <PlusIcon />
            Create Dgroup Meeting
          </Button>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          {meetings.length > 0 ? (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={`/report/${leaderId}`} />}
            >
              Open report
            </Button>
          ) : null}
          {attended || !canWrite ? null : (
            <JoinMeetingSearch memberId={leaderId} />
          )}
        </div>
      </div>

      {meetings.length === 0 ? (
        attended ? null : (
          <p className="rounded-md border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            No dgroup meetings yet.
          </p>
        )
      ) : (
        <div className="flex flex-col gap-8">
          {meetings.map((meeting) => (
            <DgroupMeetingTable key={meeting.id} meeting={meeting} />
          ))}
        </div>
      )}

      {attended ? (
        <AttendedMeetingTable meeting={attended} memberId={leaderId} />
      ) : null}

      {canWrite ? (
        <CreateMeetingDialog
          leaderId={leaderId}
          open={creating}
          onOpenChange={setCreating}
        />
      ) : null}
    </div>
  );
}

type LeaderMeetingHit = {
  id: string;
  name: string;
  days: string[];
  time: string;
  leaderFirstName: string;
  leaderLastName: string;
};

function JoinMeetingSearch({ memberId }: { memberId: string }) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<LeaderMeetingHit[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [joiningId, setJoiningId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const requestId = React.useRef(0);

  React.useEffect(() => {
    const text = query.trim();
    const id = requestId.current + 1;
    requestId.current = id;
    if (!text) {
      setResults([]);
      setSearching(false);
      setError(null);
      return;
    }

    const timer = window.setTimeout(() => {
      setSearching(true);
      void fetch(
        `/api/dgroup/leader-meetings?search=${encodeURIComponent(text)}`,
      )
        .then(async (response) => {
          if (requestId.current !== id) {
            return;
          }
          if (!response.ok) {
            throw new Error(
              await readError(response, "Could not search dgroup leaders."),
            );
          }
          setResults(parseLeaderMeetings(await response.json()));
          setError(null);
        })
        .catch((err: unknown) => {
          if (requestId.current !== id) {
            return;
          }
          setResults([]);
          setError(
            err instanceof Error
              ? err.message
              : "Could not search dgroup leaders.",
          );
        })
        .finally(() => {
          if (requestId.current === id) {
            setSearching(false);
          }
        });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [query]);

  async function join(meeting: LeaderMeetingHit) {
    setJoiningId(meeting.id);
    setError(null);
    try {
      const response = await fetch(
        `/api/dgroup/meetings/${encodeURIComponent(meeting.id)}/members`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ memberId }),
        },
      );
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not join this meeting."),
        );
      }
      toast.success(`Joined ${meeting.name}.`);
      setQuery("");
      setResults([]);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not join this meeting.",
      );
    } finally {
      setJoiningId(null);
    }
  }

  const text = query.trim();
  const showEmpty =
    text.length > 0 && !searching && results.length === 0 && !error;
  const showPanel =
    searching || error !== null || showEmpty || results.length > 0;

  return (
    <div className="relative w-full max-w-sm">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        disabled={joiningId !== null}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search a dgroup leader"
        aria-label="Search dgroup leaders"
        className="bg-card pl-8"
      />
      {showPanel ? (
        <div className="absolute top-full right-0 left-0 z-40 mt-1 rounded-md border bg-card p-2 shadow-sm">
          {error ? (
            <p className="px-2 py-1.5 text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          {searching ? (
            <p className="px-2 py-1.5 text-sm text-muted-foreground">
              Searching...
            </p>
          ) : null}
          {showEmpty ? (
            <p className="px-2 py-1.5 text-sm text-muted-foreground">
              No dgroup leaders match this search.
            </p>
          ) : null}
          {results.length > 0 ? (
            <ul className="flex flex-col">
              {results.map((meeting) => (
                <li key={meeting.id}>
                  <button
                    type="button"
                    className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:opacity-50"
                    disabled={joiningId !== null}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => void join(meeting)}
                  >
                    {leaderMeetingLabel(meeting)}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function AttendedMeetingTable({
  meeting,
  memberId,
}: {
  meeting: AttendedDgroupMeeting;
  memberId: string;
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [confirmLeave, setConfirmLeave] = React.useState(false);
  const [pendingLeave, setPendingLeave] = React.useState(false);
  const [leaveError, setLeaveError] = React.useState<string | null>(null);
  const schedule = [
    frequencyLabel(meeting.frequency),
    meeting.days.map(labelize).join(", "),
    formatTime(meeting.time),
  ]
    .filter(Boolean)
    .join(" · ");
  const rows = [
    { person: meeting.leader, role: "Leader" },
    ...meeting.members.map((person) => ({ person, role: "Member" })),
  ];

  function onLeaveOpenChange(open: boolean) {
    if (pendingLeave) {
      return;
    }
    setConfirmLeave(open);
    if (!open) {
      setLeaveError(null);
    }
  }

  async function leave() {
    setPendingLeave(true);
    setLeaveError(null);
    try {
      const response = await fetch(
        `/api/dgroup/meetings/${encodeURIComponent(meeting.id)}/members/${encodeURIComponent(memberId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not leave this meeting."),
        );
      }
      toast.success(`Left ${meeting.name}.`);
      setConfirmLeave(false);
      router.refresh();
    } catch (err) {
      setLeaveError(
        err instanceof Error ? err.message : "Could not leave this meeting.",
      );
    } finally {
      setPendingLeave(false);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-md border bg-card">
        <Table className="w-full table-fixed border-separate border-spacing-0">
          <colgroup>
            <col style={lockedColumn(MEMBER_COLUMN)} />
            <col />
          </colgroup>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead
                colSpan={2}
                className="border-r border-b border-foreground bg-primary p-4 text-background"
              >
                <div className="flex flex-row items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-sm font-bold tracking-[0.16em] uppercase">
                      {meeting.name}
                    </span>
                    {meeting.description ? (
                      <p className="text-xs text-neutral-400">
                        {meeting.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {schedule ? (
                      <span className="text-xs font-normal tracking-normal text-background/75 normal-case">
                        {schedule}
                      </span>
                    ) : null}
                    {canWrite ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pendingLeave}
                        className="border-background/40 bg-transparent text-background hover:bg-background/15 hover:text-background"
                        onClick={() => {
                          setLeaveError(null);
                          setConfirmLeave(true);
                        }}
                      >
                        <UserMinusIcon />
                        Leave
                      </Button>
                    ) : null}
                  </div>
                </div>
              </TableHead>
            </TableRow>
            <TableRow className="hover:bg-transparent">
              <TableHead
                style={lockedColumn(MEMBER_COLUMN)}
                className="sticky left-0 z-20 border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Member
              </TableHead>
              <TableHead
                style={flexibleColumn(ROLE_COLUMN)}
                className="border-r border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Role
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={`${row.role}-${row.person.id}`}
                className="group hover:bg-transparent"
              >
                <TableCell
                  style={lockedColumn(MEMBER_COLUMN)}
                  className="sticky left-0 z-10 bg-card whitespace-normal group-hover:bg-muted/50"
                >
                  <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                    <Avatar>
                      <AvatarFallback
                        className={memberAvatarTone(row.person.id)}
                      >
                        {memberInitials(row.person)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <Link
                        href={`/members/${row.person.id}`}
                        title={memberName(row.person)}
                        className="block font-semibold hover:underline"
                      >
                        {memberName(row.person)}
                      </Link>
                    </div>
                  </div>
                </TableCell>
                <TableCell
                  style={flexibleColumn(ROLE_COLUMN)}
                  className="border-r bg-card group-hover:bg-muted/50"
                >
                  {row.role}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Modal
        open={confirmLeave}
        onOpenChange={onLeaveOpenChange}
        icon={<UserMinusIcon />}
        title="Leave meeting"
        description="This member will no longer belong to this dgroup."
        confirmLabel={pendingLeave ? "Leaving..." : "Leave"}
        pending={pendingLeave}
        onConfirm={() => void leave()}
      >
        <p>
          You are about to remove this member from{" "}
          <span className="font-semibold text-foreground">
            “{meeting.name}”
          </span>
          . They can join a dgroup meeting again later.
        </p>
        {leaveError ? <p className="text-destructive">{leaveError}</p> : null}
      </Modal>
    </section>
  );
}

function DgroupMeetingTable({ meeting }: { meeting: LeaderDgroupMeeting }) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<DgroupAttendee[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [addingId, setAddingId] = React.useState<string | null>(null);
  const [removing, setRemoving] = React.useState<DgroupAttendee | null>(null);
  const [moving, setMoving] = React.useState<DgroupAttendee | null>(null);
  const [promoting, setPromoting] = React.useState<DgroupAttendee | null>(null);
  const [pendingPromote, setPendingPromote] = React.useState(false);
  const [promoteError, setPromoteError] = React.useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = React.useState(false);
  const [removeError, setRemoveError] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const requestId = React.useRef(0);
  const busy =
    addingId !== null || pendingRemove || pendingDelete || pendingPromote;
  const hasMembers = meeting.members.length > 0;

  const schedule = [
    frequencyLabel(meeting.frequency),
    meeting.days.map(labelize).join(", "),
    formatTime(meeting.time),
  ]
    .filter(Boolean)
    .join(" · ");

  const visibleMembers = React.useMemo(() => {
    return meeting.members
      .filter((member) => matchesName(member, query))
      .slice()
      .sort(byName);
  }, [meeting.members, query]);

  React.useEffect(() => {
    const text = query.trim();
    const id = requestId.current + 1;
    requestId.current = id;
    if (!text) {
      setResults([]);
      setSearching(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setSearching(true);
      void fetch(
        `/api/dgroup/available-members?search=${encodeURIComponent(text)}&meetingId=${encodeURIComponent(meeting.id)}`,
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
          setResults(parseResults(body));
          setError(null);
        })
        .catch((err: unknown) => {
          if (requestId.current !== id) {
            return;
          }
          setResults([]);
          setError(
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
  }, [meeting.id, query]);

  async function add(member: DgroupAttendee) {
    setAddingId(member.id);
    setError(null);
    try {
      const response = await fetch(
        `/api/dgroup/meetings/${encodeURIComponent(meeting.id)}/members`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ memberId: member.id }),
        },
      );
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not add this member."),
        );
      }
      setQuery("");
      setResults([]);
      toast.success(`${memberName(member)} added to this meeting.`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not add this member.",
      );
    } finally {
      setAddingId(null);
    }
  }

  function onRemoveOpenChange(open: boolean) {
    if (pendingRemove) {
      return;
    }
    if (!open) {
      setRemoving(null);
      setRemoveError(null);
    }
  }

  function onPromoteOpenChange(open: boolean) {
    if (pendingPromote) {
      return;
    }
    if (!open) {
      setPromoting(null);
      setPromoteError(null);
    }
  }

  async function promote() {
    if (!promoting) {
      return;
    }
    const name = memberName(promoting);
    setPendingPromote(true);
    setPromoteError(null);
    try {
      const response = await fetch("/api/dgroup/meetings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          leaderId: promoting.id,
          name: `${name} Meeting`,
          description: "",
          days: ["saturday"],
          time: "18:00",
        }),
      });
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not promote this member."),
        );
      }
      toast.success(`${name} is now a dgroup leader.`);
      setPromoting(null);
      router.refresh();
    } catch (err) {
      setPromoteError(
        err instanceof Error ? err.message : "Could not promote this member.",
      );
    } finally {
      setPendingPromote(false);
    }
  }

  function onDeleteOpenChange(open: boolean) {
    if (pendingDelete) {
      return;
    }
    setConfirmDelete(open);
    if (!open) {
      setDeleteError(null);
    }
  }

  async function removeMeeting() {
    setPendingDelete(true);
    setDeleteError(null);
    try {
      const response = await fetch(
        `/api/dgroup/meetings/${encodeURIComponent(meeting.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not delete this meeting."),
        );
      }
      toast.success(`${meeting.name} deleted.`);
      setConfirmDelete(false);
      router.refresh();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete this meeting.",
      );
    } finally {
      setPendingDelete(false);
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
        `/api/dgroup/meetings/${encodeURIComponent(meeting.id)}/members/${encodeURIComponent(removing.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not remove this member."),
        );
      }
      toast.success(`${memberName(removing)} removed from this meeting.`);
      setRemoving(null);
      router.refresh();
    } catch (err) {
      setRemoveError(
        err instanceof Error ? err.message : "Could not remove this member.",
      );
    } finally {
      setPendingRemove(false);
    }
  }

  const text = query.trim();
  const showAddEmpty =
    text.length > 0 && !searching && results.length === 0 && !error;

  return (
    <section className="flex flex-col gap-3">
      <PendingRequests meeting={meeting} />
      <div className="relative overflow-hidden rounded-md border bg-card">
        {canWrite && (results.length > 0 || showAddEmpty || error) ? (
          <div className="absolute top-[6.65rem] right-0 left-0 z-40 border-b bg-card px-3 py-2 shadow-sm">
            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}
            {searching ? (
              <p className="text-sm text-muted-foreground">Searching...</p>
            ) : null}
            {showAddEmpty ? (
              <p className="text-sm text-muted-foreground">
                No available members match this search.
              </p>
            ) : null}
            {results.length > 0 ? (
              <ul className="flex flex-col gap-1">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Add to meeting
                </p>
                {results.map((member) => (
                  <li key={member.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted disabled:opacity-50"
                      disabled={busy}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => void add(member)}
                    >
                      <span className="font-medium">{memberName(member)}</span>
                      <span className="text-muted-foreground">
                        {member.membershipId ?? "No ID yet"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <Table className="w-full table-fixed border-separate border-spacing-0">
          <colgroup>
            <col style={lockedColumn(MEMBER_COLUMN)} />
            <col />
            <col style={lockedColumn(ACTIONS_COLUMN)} />
          </colgroup>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead
                colSpan={3}
                className="border-r border-b border-foreground bg-foreground text-background p-4"
              >
                <div className="flex flex-row items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    {canWrite ? (
                      <>
                        <DeleteMeetingButton
                          meetingName={meeting.name}
                          disabled={hasMembers || busy}
                          blocked={hasMembers}
                          onDelete={() => {
                            setDeleteError(null);
                            setConfirmDelete(true);
                          }}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={busy}
                          aria-label={`Edit ${meeting.name}`}
                          className="text-background hover:bg-background/15 hover:text-background"
                          onClick={() => setEditing(true)}
                        >
                          <PencilIcon />
                        </Button>
                      </>
                    ) : null}
                    <div className="min-w-0">
                      <span className="text-sm font-bold tracking-[0.16em] uppercase">
                        {meeting.name}
                      </span>
                      {meeting.description ? (
                        <p className="text-xs text-neutral-400">
                          {meeting.description}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {schedule ? (
                    <span className="mt-1 block text-xs font-normal tracking-normal text-background/75 normal-case">
                      {schedule}
                    </span>
                  ) : null}
                </div>
              </TableHead>
            </TableRow>
            <TableRow className="hover:bg-transparent">
              <TableHead
                colSpan={3}
                className="sticky left-0 z-30 h-auto border-r border-b bg-primary/15 py-2"
              >
                <div className="relative">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    disabled={busy}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setError(null);
                    }}
                    placeholder="Search names..."
                    aria-label="Search members"
                    className="bg-card pl-8"
                  />
                </div>
              </TableHead>
            </TableRow>
            <TableRow className="hover:bg-transparent">
              <TableHead
                style={lockedColumn(MEMBER_COLUMN)}
                className="sticky left-0 z-20 border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Member
              </TableHead>
              <TableHead
                style={{
                  ...flexibleColumn(ID_COLUMN),
                  left: MEMBER_COLUMN,
                }}
                className="sticky z-20 border-r border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)]"
              >
                Membership ID
              </TableHead>
              <TableHead
                style={lockedColumn(ACTIONS_COLUMN)}
                className="border-b bg-card text-right text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleMembers.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={3}
                  className="border-r bg-card py-8 text-center text-sm text-muted-foreground"
                >
                  {query.trim()
                    ? "No members in this meeting match this search."
                    : "No members in this meeting."}
                </TableCell>
              </TableRow>
            ) : (
              visibleMembers.map((member) => (
                <TableRow
                  key={member.id}
                  className="group hover:bg-transparent"
                >
                  <TableCell
                    style={lockedColumn(MEMBER_COLUMN)}
                    className="sticky left-0 z-10 bg-card whitespace-normal group-hover:bg-muted/50"
                  >
                    <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                      <Avatar>
                        <AvatarFallback className={memberAvatarTone(member.id)}>
                          {memberInitials(member)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <Link
                          href={`/members/${member.id}`}
                          title={memberName(member)}
                          className="block font-semibold hover:underline"
                        >
                          {memberName(member)}
                        </Link>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell
                    style={{
                      ...flexibleColumn(ID_COLUMN),
                      left: MEMBER_COLUMN,
                    }}
                    className="sticky z-10 border-r bg-card font-medium group-hover:bg-muted/50"
                  >
                    {member.membershipId ?? "—"}
                  </TableCell>
                  <TableCell
                    style={lockedColumn(ACTIONS_COLUMN)}
                    className="bg-card text-right group-hover:bg-muted/50"
                  >
                    {canWrite ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={busy}
                            />
                          }
                        >
                          <MoreHorizontalIcon />
                          <span className="sr-only">
                            Open actions for {memberName(member)}
                          </span>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="min-w-40">
                          <DropdownMenuGroup>
                            <DropdownMenuItem
                              onClick={() => setMoving(member)}
                            >
                              Change dgroup
                            </DropdownMenuItem>
                            {member.isDgroupLeader ? null : (
                              <DropdownMenuItem
                                onClick={() => {
                                  setPromoteError(null);
                                  setPromoting(member);
                                }}
                              >
                                Promote to dgroup leader
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => {
                                setRemoveError(null);
                                setRemoving(member);
                              }}
                            >
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-sm text-muted-foreground">
        {query.trim()
          ? `Showing ${visibleMembers.length} of ${meeting.members.length} members`
          : meeting.members.length === 1
            ? "Showing 1 member"
            : `Showing ${meeting.members.length} members`}
      </p>

      <Modal
        open={removing !== null}
        onOpenChange={onRemoveOpenChange}
        icon={<UserMinusIcon />}
        title="Remove from meeting"
        description="They will leave this meeting only."
        confirmLabel={pendingRemove ? "Removing..." : "Remove"}
        pending={pendingRemove}
        onConfirm={() => void remove()}
      >
        <p>
          You are about to remove{" "}
          <span className="font-semibold text-foreground">
            “{removing ? memberName(removing) : ""}”
          </span>{" "}
          from{" "}
          <span className="font-semibold text-foreground">
            “{meeting.name}”
          </span>
          . They will still be in the members directory and can be added to a
          meeting again.
        </p>
        {removeError ? <p className="text-destructive">{removeError}</p> : null}
      </Modal>

      <AssignDgroupDialog
        member={moving ?? { id: "member", firstName: "", lastName: "" }}
        open={moving !== null}
        excludeMeetingId={meeting.id}
        title="Change dgroup"
        description={
          moving
            ? `Move ${memberName(moving)} to another dgroup meeting.`
            : "Move this member to another dgroup meeting."
        }
        confirmLabel="Move"
        pendingLabel="Moving..."
        icon={<ArrowRightLeftIcon />}
        successMessage={(target) =>
          `${moving ? memberName(moving) : "Member"} moved to ${target.name}.`
        }
        onOpenChange={(open) => {
          if (!open) {
            setMoving(null);
          }
        }}
        onAssign={(target) => {
          if (!moving) {
            return Promise.resolve();
          }
          return moveMemberToMeeting(meeting.id, moving.id, target.id);
        }}
      />

      <Modal
        open={promoting !== null}
        onOpenChange={onPromoteOpenChange}
        icon={<CrownIcon />}
        title="Promote to dgroup leader"
        description="They stay in this meeting and also lead a new one."
        confirmLabel={pendingPromote ? "Promoting..." : "Promote"}
        confirmVariant="default"
        pending={pendingPromote}
        onConfirm={() => void promote()}
      >
        <p>
          <span className="font-semibold text-foreground">
            “{promoting ? memberName(promoting) : "This member"}”
          </span>{" "}
          will also be a dgroup leader. A meeting will be created for them:
        </p>
        <ul className="list-disc pl-5">
          <li>
            Name: {promoting ? memberName(promoting) : "This member"} Meeting
          </li>
          <li>Frequency: Every week</li>
          <li>Time: 6:00 PM</li>
          <li>Day: Saturday</li>
        </ul>
        {promoteError ? (
          <p className="text-destructive">{promoteError}</p>
        ) : null}
      </Modal>

      <Modal
        open={confirmDelete}
        onOpenChange={onDeleteOpenChange}
        icon={<Trash2Icon />}
        title="Delete meeting"
        description="This cannot be undone."
        confirmLabel={pendingDelete ? "Deleting..." : "Delete"}
        pending={pendingDelete}
        onConfirm={() => void removeMeeting()}
      >
        <p>
          You are about to delete{" "}
          <span className="font-semibold text-foreground">
            “{meeting.name}”
          </span>
          . This meeting will be removed for good.
        </p>
        {deleteError ? <p className="text-destructive">{deleteError}</p> : null}
      </Modal>

      <EditMeetingDialog
        meeting={meeting}
        open={editing}
        onOpenChange={setEditing}
      />
    </section>
  );
}

function PendingRequests({ meeting }: { meeting: LeaderDgroupMeeting }) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [rejecting, setRejecting] = React.useState<DgroupPendingRequest | null>(
    null,
  );
  const rejectTarget = React.useRef<DgroupPendingRequest | null>(null);
  if (rejecting) {
    rejectTarget.current = rejecting;
  }
  const namedReject = rejecting ?? rejectTarget.current;

  async function approve(request: DgroupPendingRequest) {
    setBusyId(request.id);
    setError(null);
    try {
      const response = await fetch(
        `/api/members/${encodeURIComponent(request.member.id)}/approve`,
        { method: "POST" },
      );
      if (!response.ok) {
        setError(
          await readError(response, "Could not approve this registration."),
        );
        return;
      }
      toast.success("Registration approved.");
      router.refresh();
    } catch {
      setError("Could not approve this registration.");
    } finally {
      setBusyId(null);
    }
  }

  async function reject() {
    if (!namedReject) {
      return;
    }
    setBusyId(namedReject.id);
    setError(null);
    try {
      const response = await fetch(
        `/api/dgroup/invitations/${encodeURIComponent(namedReject.id)}/reject`,
        { method: "POST" },
      );
      if (!response.ok) {
        setError(await readError(response, "Could not decline this request."));
        return;
      }
      toast.success("Dgroup request declined.");
      setRejecting(null);
      router.refresh();
    } catch {
      setError("Could not decline this request.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">Pending</h3>
      {meeting.pending.length === 0 ? (
        <p className="text-sm text-muted-foreground">No pending requests.</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-md border bg-card">
          {meeting.pending.map((request) => (
            <li
              key={request.id}
              className="flex flex-wrap items-center justify-between gap-3 px-3 py-2"
            >
              <span className="font-medium">{memberName(request.member)}</span>
              {canWrite ? (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId !== null}
                    onClick={() => void approve(request)}
                  >
                    Approve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={busyId !== null}
                    onClick={() => {
                      setError(null);
                      setRejecting(request);
                    }}
                  >
                    Reject
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {error && !rejecting ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : null}
      <Modal
        open={rejecting !== null}
        onOpenChange={(open) => {
          if (!open && busyId === null) {
            setRejecting(null);
            setError(null);
          }
        }}
        icon={<Trash2Icon />}
        title="Decline dgroup request"
        description="Their registration stays pending."
        confirmLabel={busyId ? "Rejecting..." : "Reject"}
        pending={busyId !== null}
        onConfirm={() => void reject()}
      >
        <p>
          You are about to decline{" "}
          <span className="font-semibold text-foreground">
            “{namedReject ? memberName(namedReject.member) : "this request"}”
          </span>{" "}
          for{" "}
          <span className="font-semibold text-foreground">
            “{meeting.name}”
          </span>
          . They stay on the pending registrations list and are not added to
          this meeting.
        </p>
        {error ? <p className="text-destructive">{error}</p> : null}
      </Modal>
    </div>
  );
}

function DeleteMeetingButton({
  meetingName,
  disabled,
  blocked,
  onDelete,
}: {
  meetingName: string;
  disabled: boolean;
  blocked: boolean;
  onDelete: () => void;
}) {
  const button = (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      disabled={disabled}
      aria-label={`Delete ${meetingName}`}
      className="text-background hover:bg-background/15 hover:text-background"
      onClick={onDelete}
    >
      <Trash2Icon />
    </Button>
  );

  if (!blocked) {
    return button;
  }

  return (
    <Tooltip>
      <TooltipTrigger render={<span className="inline-flex">{button}</span>} />
      <TooltipContent>
        This meeting still has members. Remove them before deleting it.
      </TooltipContent>
    </Tooltip>
  );
}

type EditableMeeting = Pick<
  LeaderDgroupMeeting,
  "id" | "name" | "description" | "days" | "time" | "frequency"
>;

type MeetingDraft = {
  name: string;
  description: string;
  days: string[];
  time: string;
  frequency: DgroupFrequency;
};

function blankMeetingDraft(): MeetingDraft {
  return {
    name: "",
    description: "",
    days: [],
    time: "",
    frequency: "weekly",
  };
}

function draftFromMeeting(meeting: EditableMeeting): MeetingDraft {
  return {
    name: meeting.name,
    description: meeting.description,
    days: meeting.days,
    time: meeting.time,
    frequency: meeting.frequency,
  };
}

function meetingDraftError(values: MeetingDraft): string | null {
  if (!values.name.trim()) {
    return "Meeting name is required.";
  }
  if (values.days.length === 0) {
    return "Choose at least one day.";
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(values.time.slice(0, 5))) {
    return "Choose a meeting time.";
  }
  return null;
}

function MeetingFields({
  idPrefix,
  values,
  disabled,
  error,
  onChange,
}: {
  idPrefix: string;
  values: MeetingDraft;
  disabled: boolean;
  error: string | null;
  onChange: (values: MeetingDraft) => void;
}) {
  return (
    <div className="flex flex-col gap-4 text-foreground">
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-name`}>Meeting name</Label>
        <Input
          id={`${idPrefix}-name`}
          value={values.name}
          disabled={disabled}
          onChange={(event) =>
            onChange({ ...values, name: event.target.value })
          }
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-description`}>Description</Label>
        <Textarea
          id={`${idPrefix}-description`}
          value={values.description}
          disabled={disabled}
          onChange={(event) =>
            onChange({ ...values, description: event.target.value })
          }
        />
      </div>

      <div className="grid gap-2">
        <Label>How often do you meet?</Label>
        <ChoiceGroup
          id={`${idPrefix}-frequency`}
          label="How often do you meet?"
          value={values.frequency}
          options={DGROUP_FREQUENCIES.map((option) => ({
            ...option,
            disabled,
          }))}
          onChange={(frequency) => onChange({ ...values, frequency })}
        />
      </div>

      <div className="grid gap-2">
        <Label id={`${idPrefix}-days`}>Days</Label>
        <div
          role="group"
          aria-labelledby={`${idPrefix}-days`}
          className="flex flex-wrap gap-2"
        >
          {WEEKDAYS.map((day) => {
            const selected = values.days.includes(day.value);
            return (
              <Button
                key={day.value}
                type="button"
                size="sm"
                variant={selected ? "default" : "outline"}
                aria-pressed={selected}
                disabled={disabled}
                className="rounded-full px-3"
                onClick={() =>
                  onChange({
                    ...values,
                    days: selected
                      ? values.days.filter((item) => item !== day.value)
                      : [...values.days, day.value],
                  })
                }
              >
                {day.label}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-time`}>Time</Label>
        <Input
          id={`${idPrefix}-time`}
          type="time"
          value={values.time}
          disabled={disabled}
          onChange={(event) =>
            onChange({ ...values, time: event.target.value })
          }
        />
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function CreateMeetingDialog({
  leaderId,
  open,
  onOpenChange,
}: {
  leaderId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [values, setValues] = React.useState<MeetingDraft>(blankMeetingDraft);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function reset() {
    setValues(blankMeetingDraft());
    setError(null);
  }

  function handleOpenChange(next: boolean) {
    if (saving) {
      return;
    }
    onOpenChange(next);
    if (!next) {
      reset();
    }
  }

  async function submit() {
    const message = meetingDraftError(values);
    if (message) {
      setError(message);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/dgroup/meetings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          leaderId,
          name: values.name,
          description: values.description,
          days: values.days,
          time: values.time.slice(0, 5),
          frequency: values.frequency,
        }),
      });
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not create this meeting."),
        );
      }
      toast.success("Dgroup meeting created.");
      onOpenChange(false);
      reset();
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create this meeting.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      icon={<PlusIcon />}
      title="Create dgroup meeting"
      description="Add a meeting this member will lead. Members can be added after it is created."
      confirmLabel={saving ? "Creating..." : "Create meeting"}
      confirmVariant="default"
      pending={saving}
      onConfirm={() => void submit()}
    >
      <MeetingFields
        idPrefix="dgroup-meeting"
        values={values}
        disabled={saving}
        error={error}
        onChange={setValues}
      />
    </Modal>
  );
}

export function EditMeetingDialog({
  meeting,
  open,
  onOpenChange,
}: {
  meeting: EditableMeeting;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [values, setValues] = React.useState<MeetingDraft>(() =>
    draftFromMeeting(meeting),
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const wasOpen = React.useRef(false);

  React.useEffect(() => {
    if (open && !wasOpen.current) {
      setValues(draftFromMeeting(meeting));
      setError(null);
    }
    wasOpen.current = open;
  }, [open, meeting]);

  function handleOpenChange(next: boolean) {
    if (saving) {
      return;
    }
    onOpenChange(next);
  }

  async function submit() {
    const message = meetingDraftError(values);
    if (message) {
      setError(message);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/dgroup/meetings/${encodeURIComponent(meeting.id)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            name: values.name,
            description: values.description,
            days: values.days,
            time: values.time.slice(0, 5),
            frequency: values.frequency,
          }),
        },
      );
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not update this meeting."),
        );
      }
      toast.success("Dgroup meeting updated.");
      onOpenChange(false);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update this meeting.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      icon={<PencilIcon />}
      title="Edit dgroup meeting"
      description="Update the name, schedule, and description for this meeting."
      confirmLabel={saving ? "Saving..." : "Save changes"}
      confirmVariant="default"
      pending={saving}
      onConfirm={() => void submit()}
    >
      <MeetingFields
        idPrefix={`dgroup-meeting-${meeting.id}`}
        values={values}
        disabled={saving}
        error={error}
        onChange={setValues}
      />
    </Modal>
  );
}

function lockedColumn(width: string): React.CSSProperties {
  return { width, minWidth: width, maxWidth: width };
}

function flexibleColumn(minWidth: string): React.CSSProperties {
  return { minWidth };
}

function matchesName(member: DgroupAttendee, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }
  const name = memberName(member).toLowerCase();
  return (
    name.includes(normalized) ||
    (member.membershipId?.toLowerCase().includes(normalized) ?? false)
  );
}

function byName(a: DgroupAttendee, b: DgroupAttendee): number {
  return (
    a.lastName.localeCompare(b.lastName) ||
    a.firstName.localeCompare(b.firstName)
  );
}

function formatTime(value: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) {
    return value;
  }
  const hour = Number(match[1]);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${match[2]} ${suffix}`;
}

function leaderMeetingLabel(meeting: LeaderMeetingHit): string {
  const leader = `${meeting.leaderFirstName} ${meeting.leaderLastName}`.trim();
  const days = meeting.days.map(labelize).filter(Boolean).join(", ");
  return [leader, meeting.name, days, formatTime(meeting.time)]
    .filter(Boolean)
    .join(" · ");
}

function parseLeaderMeetings(value: unknown): LeaderMeetingHit[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }
    const record = item as Record<string, unknown>;
    const leader = record.leader;
    if (
      typeof record.id !== "string" ||
      typeof record.name !== "string" ||
      typeof record.time !== "string" ||
      !leader ||
      typeof leader !== "object"
    ) {
      return [];
    }
    const person = leader as Record<string, unknown>;
    if (
      typeof person.firstName !== "string" ||
      typeof person.lastName !== "string"
    ) {
      return [];
    }
    return [
      {
        id: record.id,
        name: record.name,
        time: record.time,
        days: Array.isArray(record.days)
          ? record.days.filter((day): day is string => typeof day === "string")
          : [],
        leaderFirstName: person.firstName,
        leaderLastName: person.lastName,
      },
    ];
  });
}

function parseResults(value: unknown): DgroupAttendee[] {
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
      typeof record.lastName !== "string"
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
        isDgroupLeader: record.isDgroupLeader === true,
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
