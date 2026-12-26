"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PencilIcon,
  SearchIcon,
  UserMinusIcon,
  UserPlusIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AttendanceMemberCard } from "@repo/ui/components/attendance-member-card";
import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui/components/tabs";
import { Textarea } from "@repo/ui/components/textarea";
import { ChoiceGroup } from "@repo/ui/choice-group";
import { Modal } from "@repo/ui/modal";
import { cn } from "@repo/ui/lib/utils";
import {
  checkGroups,
  columnLabel,
  DGROUP_FREQUENCIES,
  defaultYear,
  frequencyLabel,
  monthsForFrequency,
  type DgroupMonth,
  type DgroupWeek,
} from "@/lib/dgroup-weeks";
import { memberAvatarTone, memberInitials } from "@/lib/member-avatar";
import { labelize, memberName } from "@/lib/member-display";
import type {
  LeaderReport,
  ReportAttendancePerson,
  ReportGlcBook,
  ReportGlcLevel,
  ReportGlcPerson,
  ReportGlcSession,
  ReportMeeting,
  ReportPerson,
} from "@/lib/reports";
import type { ChurchBranch } from "@/lib/church-branches";
import {
  CreateMemberDialog,
  type PendingMemberTarget,
} from "./create-member-dialog";
import { useCanWrite } from "./write-access";

const MEMBER_COLUMN = "14rem";
const PROGRESS_COLUMN = "8rem";
const LEADER_CELL =
  "bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))] group-hover:bg-[color-mix(in_oklab,var(--primary)_18%,var(--card))]";

type WeekColumn = {
  week: DgroupWeek;
  monthIndex: number;
  lastInMonth: boolean;
};

const WEEKDAYS = [
  { value: "sunday", label: "Sun" },
  { value: "monday", label: "Mon" },
  { value: "tuesday", label: "Tue" },
  { value: "wednesday", label: "Wed" },
  { value: "thursday", label: "Thu" },
  { value: "friday", label: "Fri" },
  { value: "saturday", label: "Sat" },
] as const;

export type LeaderReportPaths = {
  attendance: (meetingId: string) => string;
  meeting: (meetingId: string) => string;
  availableMembers: (meetingId: string, search: string) => string;
  rosterRequest: (meetingId: string) => string;
  startGlc: (memberId: string) => string;
  glcSession: (memberId: string, sessionId: string) => string;
  memberHref?: (memberId: string) => string;
};

export const adminReportPaths = (leaderId: string): LeaderReportPaths => ({
  attendance: (meetingId) =>
    `/api/dgroup/meetings/${encodeURIComponent(meetingId)}/attendance`,
  meeting: (meetingId) =>
    `/api/dgroup/meetings/${encodeURIComponent(meetingId)}`,
  availableMembers: (meetingId, search) =>
    `/api/dgroup/available-members?search=${encodeURIComponent(search)}&meetingId=${encodeURIComponent(meetingId)}`,
  rosterRequest: () =>
    `/api/reports/leaders/${encodeURIComponent(leaderId)}/roster-requests`,
  startGlc: (memberId) =>
    `/api/glc/members/${encodeURIComponent(memberId)}/progress`,
  glcSession: (memberId, sessionId) =>
    `/api/glc/members/${encodeURIComponent(memberId)}/sessions/${encodeURIComponent(sessionId)}`,
  memberHref: (memberId) => `/members/${memberId}`,
});

export function LeaderReportView({
  report,
  paths: pathsProp,
  leaderId,
  branches,
  currentYear,
}: {
  report: LeaderReport;
  paths?: LeaderReportPaths;
  leaderId?: string;
  branches: ChurchBranch[];
  currentYear: number;
}) {
  const paths = pathsProp ?? adminReportPaths(leaderId ?? report.leader.id);
  return (
    <Tabs defaultValue="dgroup" className="min-w-0 gap-8">
      <TabsList variant="line" className="gap-2">
        <TabsTrigger value="dgroup">Dgroup Meetings</TabsTrigger>
        <TabsTrigger value="glc">GLC Progress</TabsTrigger>
      </TabsList>
      <TabsContent value="dgroup" className="flex min-w-0 flex-col gap-8">
        {report.meetings.length === 0 ? (
          <p className="rounded-md border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            No dgroup meetings yet.
          </p>
        ) : (
          report.meetings.map((meeting) => (
            <MeetingReport
              key={meeting.id}
              meeting={meeting}
              paths={paths}
              branches={branches}
              branchId={report.leader.branch.id}
              currentYear={currentYear}
            />
          ))
        )}
      </TabsContent>
      <TabsContent value="glc" className="min-w-0">
        <GlcReport report={report} paths={paths} />
      </TabsContent>
    </Tabs>
  );
}

function MeetingReport({
  meeting,
  paths,
  branches,
  branchId,
  currentYear,
}: {
  meeting: ReportMeeting;
  paths: LeaderReportPaths;
  branches: ChurchBranch[];
  branchId: string;
  currentYear: number;
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const year = defaultYear(currentYear);
  const months = monthsForFrequency(year, meeting.frequency);
  const columns = weekColumns(months);
  const people = [
    { ...meeting.leader, leader: true },
    ...meeting.members
      .filter((member) => member.id !== meeting.leader.id)
      .map((member) => ({ ...member, leader: false })),
  ];
  const [overrides, setOverrides] = React.useState<Record<string, boolean>>({});
  const [savingKey, setSavingKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState(false);
  const nameWidth = `calc(${MEMBER_COLUMN} + ${PROGRESS_COLUMN})`;

  React.useEffect(() => {
    setOverrides({});
  }, [meeting]);

  async function setAttended(
    personId: string,
    week: DgroupWeek,
    attended: boolean,
  ) {
    const key = `${personId}:${week.id}`;
    setSavingKey(key);
    setError(null);
    setOverrides((current) => ({ ...current, [key]: attended }));
    try {
      const response = await fetch(paths.attendance(meeting.id), {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          memberId: personId,
          date: week.startDate,
          attended,
        }),
      });
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not update attendance."),
        );
      }
      toast.success("Attendance updated.");
      router.refresh();
    } catch (err) {
      setOverrides((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
      setError(
        err instanceof Error ? err.message : "Could not update attendance.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      {canWrite ? (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditing(true)}
          >
            <PencilIcon />
            Edit details
          </Button>
        </div>
      ) : null}

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-md border bg-card">
        <div className="md:hidden">
          <div className="bg-foreground px-3 py-2 text-background">
            <p className="truncate text-lg font-semibold tracking-tight">
              {meeting.name}
            </p>
            <p className="text-[11px] font-medium text-background/80">
              {meetingHeaderMeta(meeting, year)}
            </p>
          </div>
          {canWrite ? (
            <div className="border-b bg-primary/15 p-2">
              <RosterSearch
                meeting={meeting}
                paths={paths}
                branches={branches}
                branchId={branchId}
              />
            </div>
          ) : null}
          <div className="flex flex-col gap-3 p-3">
            {people.map((person) => {
              const total = columns.length;
              const checked = countChecked(person, columns, overrides);
              return (
                <AttendanceMemberCard
                  key={person.id}
                  tinted={person.leader}
                  avatar={
                    <Avatar>
                      <AvatarFallback className={memberAvatarTone(person.id)}>
                        {memberInitials(person)}
                      </AvatarFallback>
                    </Avatar>
                  }
                  name={
                    <PersonName
                      person={person}
                      href={paths.memberHref?.(person.id)}
                    />
                  }
                  subtitle={
                    person.leader ? (
                      "Leader"
                    ) : (
                      <RemoveMemberButton
                        meeting={meeting}
                        person={person}
                        paths={paths}
                      />
                    )
                  }
                  progress={person.leader ? null : { checked, total }}
                  groups={
                    person.leader
                      ? undefined
                      : checkGroups(
                          columns.map((column) => {
                            const key = `${person.id}:${column.week.id}`;
                            const monthName =
                              months[column.monthIndex]?.name ?? "month";
                            return {
                              id: column.week.id,
                              ...columnLabel(column.week, meeting.frequency),
                              checked: isChecked(
                                person,
                                column.week,
                                overrides,
                              ),
                              disabled: !canWrite || savingKey === key,
                              ariaLabel: `${memberName(person)}, ${monthName} ${columnLabel(column.week, meeting.frequency).label.toLowerCase()}`,
                              onCheckedChange: (attended) =>
                                void setAttended(
                                  person.id,
                                  column.week,
                                  attended,
                                ),
                            };
                          }),
                          months,
                          meeting.frequency,
                        )
                  }
                />
              );
            })}
          </div>
        </div>
        <div className="hidden overflow-x-auto md:block">
        <Table className="border-separate border-spacing-0">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead
                colSpan={2}
                style={lockedColumn(nameWidth)}
                className="sticky left-0 z-30 border-r border-b border-foreground bg-foreground text-background"
              >
                <div className="flex min-w-0 flex-col gap-0.5 p-2 whitespace-normal">
                  <span className="truncate text-lg font-semibold tracking-tight">
                    {meeting.name}
                  </span>
                  <span className="text-[11px] font-medium tracking-normal text-background/80 normal-case">
                    {meetingHeaderMeta(meeting, year)}
                  </span>
                </div>
              </TableHead>
              {months.map((month) => (
                <TableHead
                  key={month.id}
                  colSpan={month.weeks.length}
                  className="border-r border-b border-foreground/80 bg-foreground text-center text-background"
                >
                  <span className="text-xs font-bold tracking-[0.14em] uppercase">
                    {month.name}
                  </span>
                </TableHead>
              ))}
            </TableRow>
            {canWrite ? (
              <TableRow className="hover:bg-transparent">
                <TableHead
                  colSpan={2}
                  style={lockedColumn(nameWidth)}
                  className="sticky left-0 z-30 h-auto border-r border-b bg-primary/15 py-2"
                >
                  <RosterSearch
                    meeting={meeting}
                    paths={paths}
                    branches={branches}
                    branchId={branchId}
                  />
                </TableHead>
                {columns.length > 0 ? (
                  <TableHead
                    colSpan={columns.length}
                    className="border-b bg-primary/15"
                  />
                ) : null}
              </TableRow>
            ) : null}
            <TableRow className="hover:bg-transparent">
              <TableHead
                style={lockedColumn(MEMBER_COLUMN)}
                className="sticky left-0 z-20 border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase"
              >
                Member
              </TableHead>
              <TableHead
                style={{
                  ...lockedColumn(PROGRESS_COLUMN),
                  left: MEMBER_COLUMN,
                }}
                className="sticky z-20 border-r border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)]"
              >
                Progress
              </TableHead>
              {columns.map((column) => {
                const heading = columnLabel(column.week, meeting.frequency);
                return (
                  <TableHead
                    key={column.week.id}
                    className={cn(
                      "min-w-16 border-b px-1 text-center text-xs font-medium whitespace-normal text-muted-foreground",
                      monthTone(column.monthIndex),
                      column.lastInMonth && "border-r",
                    )}
                  >
                    {heading.label}
                    {heading.detail ? (
                      <span className="block">{heading.detail}</span>
                    ) : null}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {people.map((person) => {
              const total = columns.length;
              const checked = countChecked(person, columns, overrides);
              const percent =
                total === 0 ? 0 : Math.round((checked / total) * 100);
              return (
                <TableRow
                  key={person.id}
                  className="group hover:bg-transparent"
                >
                  <TableCell
                    style={lockedColumn(MEMBER_COLUMN)}
                    className={cn(
                      "sticky left-0 z-10 whitespace-normal",
                      person.leader
                        ? LEADER_CELL
                        : "bg-card group-hover:bg-muted/50",
                    )}
                  >
                    <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                      <Avatar>
                        <AvatarFallback className={memberAvatarTone(person.id)}>
                          {memberInitials(person)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <PersonName
                          person={person}
                          href={paths.memberHref?.(person.id)}
                        />
                        {person.leader ? (
                          <p className="truncate text-xs text-muted-foreground">
                            Leader
                          </p>
                        ) : (
                          <RemoveMemberButton
                            meeting={meeting}
                            person={person}
                            paths={paths}
                          />
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell
                    style={{
                      ...lockedColumn(PROGRESS_COLUMN),
                      left: MEMBER_COLUMN,
                    }}
                    className={cn(
                      "sticky z-10 border-r shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)]",
                      person.leader
                        ? LEADER_CELL
                        : "bg-card group-hover:bg-muted/50",
                    )}
                  >
                    {person.leader ? null : (
                      <div className="flex w-full flex-col gap-1">
                        <span className="text-sm font-medium">
                          {checked}/{total}
                        </span>
                        <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <span
                            className="block h-full rounded-full bg-primary"
                            style={{ width: `${percent}%` }}
                          />
                        </span>
                      </div>
                    )}
                  </TableCell>
                  {columns.map((column) => {
                    const key = `${person.id}:${column.week.id}`;
                    const monthName =
                      months[column.monthIndex]?.name ?? "month";
                    return (
                      <TableCell
                        key={column.week.id}
                        className={cn(
                          "text-center",
                          person.leader
                            ? LEADER_CELL
                            : monthTone(column.monthIndex),
                          column.lastInMonth && "border-r",
                        )}
                      >
                        {person.leader ? null : (
                          <div className="flex justify-center">
                            <Checkbox
                              checked={isChecked(
                                person,
                                column.week,
                                overrides,
                              )}
                              disabled={!canWrite || savingKey === key}
                              aria-label={`${memberName(person)}, ${monthName} ${columnLabel(column.week, meeting.frequency).label.toLowerCase()}`}
                              onCheckedChange={(value) =>
                                void setAttended(
                                  person.id,
                                  column.week,
                                  value === true,
                                )
                              }
                            />
                          </div>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        </div>
      </div>

      {meeting.pendingRequests.length > 0 ? (
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
          {meeting.pendingRequests.map((request) => (
            <li key={request.id}>
              {labelize(request.type)} {memberName(request.member)} — waiting
              for admin
            </li>
          ))}
        </ul>
      ) : null}

      <EditMeetingDialog
        meeting={meeting}
        paths={paths}
        open={editing}
        onOpenChange={setEditing}
      />
    </section>
  );
}

function RosterSearch({
  meeting,
  paths,
  branches,
  branchId,
}: {
  meeting: ReportMeeting;
  paths: LeaderReportPaths;
  branches: ChurchBranch[];
  branchId: string;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [creating, setCreating] = React.useState<PendingMemberTarget | null>(
    null,
  );
  const [results, setResults] = React.useState<ReportPerson[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const text = query.trim();
  const showAddEmpty =
    text.length > 0 && !searching && results.length === 0 && !error;

  React.useEffect(() => {
    if (!text) {
      setResults([]);
      setSearching(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSearching(true);
      void fetch(paths.availableMembers(meeting.id, text))
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(
              await readError(response, "Could not search members."),
            );
          }
          setResults(parsePeople(await response.json()));
          setError(null);
        })
        .catch((err: unknown) => {
          setResults([]);
          setError(
            err instanceof Error ? err.message : "Could not search members.",
          );
        })
        .finally(() => setSearching(false));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [meeting.id, paths, text]);

  async function request(member: ReportPerson, type: "add" | "invite") {
    setBusyId(member.id);
    setError(null);
    try {
      const response = await fetch(paths.rosterRequest(meeting.id), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          meetingId: meeting.id,
          memberId: member.id,
          type,
        }),
      });
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not send this request."),
        );
      }
      setQuery("");
      setResults([]);
      toast.success("Waiting for admin.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send this request.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        disabled={busyId !== null}
        onChange={(event) => {
          setQuery(event.target.value);
          setError(null);
        }}
        placeholder="Search members to add in dgroup..."
        aria-label="Search members"
        className="bg-card pl-8"
      />
      {results.length > 0 || showAddEmpty || searching || error ? (
        <div className="absolute top-full right-0 left-0 z-40 mt-1 rounded-md border bg-card px-3 py-2 shadow-sm">
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          {searching ? (
            <p className="text-sm text-muted-foreground">Searching...</p>
          ) : null}
          {showAddEmpty ? (
            <div className="flex items-center justify-between gap-2 whitespace-normal">
              <p className="min-w-0 text-sm text-muted-foreground">
                No available members match this search.
              </p>
              <Button
                type="button"
                size="sm"
                className="shrink-0"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setCreating({
                    meetingId: meeting.id,
                    meetingName: meeting.name,
                    branchId,
                    firstName: text,
                  });
                  setQuery("");
                }}
              >
                <UserPlusIcon />
                Add
              </Button>
            </div>
          ) : null}
          {results.length > 0 ? (
            <ul className="flex flex-col gap-1">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Request to add
              </p>
              {results.map((member) => (
                <li
                  key={member.id}
                  className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {memberName(member)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {member.membershipId ?? "No ID yet"}
                    </span>
                  </span>
                  <span className="flex shrink-0 gap-1">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId !== null}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => void request(member, "add")}
                    >
                      Add
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId !== null}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => void request(member, "invite")}
                    >
                      Invite
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      <CreateMemberDialog
        open={creating !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCreating(null);
          }
        }}
        branches={branches}
        pending={creating ?? undefined}
      />
    </div>
  );
}

function RemoveMemberButton({
  meeting,
  person,
  paths,
}: {
  meeting: ReportMeeting;
  person: ReportAttendancePerson;
  paths: LeaderReportPaths;
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const pending = meeting.pendingRequests.some(
    (request) => request.type === "remove" && request.member.id === person.id,
  );
  const [busy, setBusy] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const trimmedReason = reason.trim();

  async function requestRemove() {
    if (!trimmedReason) {
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(paths.rosterRequest(meeting.id), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          meetingId: meeting.id,
          memberId: person.id,
          type: "remove",
          reason: trimmedReason,
        }),
      });
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not send this request."),
        );
      }
      toast.success("Waiting for admin.");
      setOpen(false);
      setReason("");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not send this request.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (pending) {
    return (
      <span className="text-xs text-muted-foreground">Waiting for admin</span>
    );
  }

  if (!canWrite) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
        disabled={busy}
        onClick={() => setOpen(true)}
      >
        <UserMinusIcon className="size-3" />
        Remove
      </button>
      <Modal
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setReason("");
          }
        }}
        icon={<UserMinusIcon />}
        title="Remove this member"
        description={`Send a request to remove ${memberName(person)} from this meeting.`}
        confirmLabel={busy ? "Sending..." : "Send request"}
        confirmVariant="destructive"
        pending={busy}
        confirmDisabled={!trimmedReason}
        onConfirm={() => void requestRemove()}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor={`remove-reason-${meeting.id}-${person.id}`}>
            Reason
          </Label>
          <Textarea
            id={`remove-reason-${meeting.id}-${person.id}`}
            value={reason}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Why should this member be removed?"
          />
        </div>
      </Modal>
    </>
  );
}

function EditMeetingDialog({
  meeting,
  paths,
  open,
  onOpenChange,
}: {
  meeting: ReportMeeting;
  paths: LeaderReportPaths;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [name, setName] = React.useState(meeting.name);
  const [description, setDescription] = React.useState(meeting.description);
  const [days, setDays] = React.useState(meeting.days);
  const [time, setTime] = React.useState(meeting.time);
  const [frequency, setFrequency] = React.useState(meeting.frequency);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setName(meeting.name);
      setDescription(meeting.description);
      setDays(meeting.days);
      setTime(meeting.time);
      setFrequency(meeting.frequency);
      setError(null);
    }
  }, [open, meeting]);

  async function save() {
    if (!name.trim() || days.length === 0 || !time) {
      setError("Name, at least one day, and time are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(paths.meeting(meeting.id), {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          days,
          time: time.slice(0, 5),
          frequency,
        }),
      });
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
      onOpenChange={onOpenChange}
      icon={<PencilIcon />}
      title="Edit dgroup meeting"
      description="Update the name, schedule, and description for this meeting."
      confirmLabel={saving ? "Saving..." : "Save changes"}
      confirmVariant="default"
      pending={saving}
      onConfirm={() => void save()}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`meeting-name-${meeting.id}`}>Name</Label>
          <Input
            id={`meeting-name-${meeting.id}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>How often do you meet?</Label>
          <ChoiceGroup
            id={`meeting-frequency-${meeting.id}`}
            label="How often do you meet?"
            value={frequency}
            options={DGROUP_FREQUENCIES}
            onChange={setFrequency}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Days</Label>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((day) => {
              const selected = days.includes(day.value);
              return (
                <Button
                  key={day.value}
                  type="button"
                  size="sm"
                  variant={selected ? "default" : "outline"}
                  onClick={() =>
                    setDays((current) =>
                      selected
                        ? current.filter((value) => value !== day.value)
                        : [...current, day.value],
                    )
                  }
                >
                  {day.label}
                </Button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`meeting-time-${meeting.id}`}>Time</Label>
          <Input
            id={`meeting-time-${meeting.id}`}
            type="time"
            value={time.slice(0, 5)}
            onChange={(event) => setTime(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`meeting-description-${meeting.id}`}>
            Description
          </Label>
          <Textarea
            id={`meeting-description-${meeting.id}`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

function GlcReport({
  report,
  paths,
}: {
  report: LeaderReport;
  paths: LeaderReportPaths;
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [overrides, setOverrides] = React.useState<
    Record<string, Record<string, boolean>>
  >({});
  const [savingKey, setSavingKey] = React.useState<string | null>(null);
  const [startingId, setStartingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const books = glcBooks(report.glc.levels);
  const sessions = books.flatMap((column) => column.sessions);
  const started = report.glc.people.filter((person) => person.started);
  const unstarted = report.glc.people.filter((person) => !person.started);
  const nameWidth = `calc(${MEMBER_COLUMN} + ${PROGRESS_COLUMN})`;

  React.useEffect(() => {
    setOverrides({});
  }, [report.glc.people]);

  async function start(person: ReportGlcPerson) {
    setStartingId(person.id);
    setError(null);
    try {
      const response = await fetch(paths.startGlc(person.id), {
        method: "POST",
      });
      if (!response.ok) {
        throw new Error(await readError(response, "Could not start GLC."));
      }
      toast.success("GLC started.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start GLC.");
    } finally {
      setStartingId(null);
    }
  }

  async function setAttended(
    person: ReportGlcPerson,
    sessionId: string,
    attended: boolean,
  ) {
    const key = `${person.id}:${sessionId}`;
    setSavingKey(key);
    setError(null);
    setOverrides((current) => ({
      ...current,
      [person.id]: { ...current[person.id], [sessionId]: attended },
    }));
    try {
      const response = await fetch(paths.glcSession(person.id, sessionId), {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ attended }),
      });
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not update attendance."),
        );
      }
      toast.success("Progress updated.");
      router.refresh();
    } catch (err) {
      setOverrides((current) => {
        const personOverrides = { ...current[person.id] };
        delete personOverrides[sessionId];
        return { ...current, [person.id]: personOverrides };
      });
      setError(
        err instanceof Error ? err.message : "Could not update attendance.",
      );
    } finally {
      setSavingKey(null);
    }
  }

  if (report.glc.people.length === 0) {
    return (
      <p className="rounded-md border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
        No people to report GLC for yet.
      </p>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {started.length === 0 ? (
        <p className="rounded-md border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          No one has started GLC yet.
        </p>
      ) : (
        <div className="overflow-hidden rounded-md border bg-card">
          <div className="md:hidden">
            <div className="bg-foreground px-4 py-3 text-background">
              <span
                title={memberName(report.leader)}
                className="block truncate text-xs font-bold tracking-[0.16em] uppercase"
              >
                {memberName(report.leader)}
              </span>
            </div>
            <div className="flex flex-col gap-3 p-3">
              {started.map((person) => {
                const attended = countGlcAttended(person, sessions, overrides);
                const total = sessions.length;
                return (
                  <AttendanceMemberCard
                    key={person.id}
                    avatar={
                      <Avatar>
                        <AvatarFallback
                          className={memberAvatarTone(person.id)}
                        >
                          {memberInitials(person)}
                        </AvatarFallback>
                      </Avatar>
                    }
                    name={
                      <PersonName
                        person={person}
                        href={paths.memberHref?.(person.id)}
                      />
                    }
                    subtitle={person.branch.branch}
                    progress={{ checked: attended, total }}
                    collapsible
                    groups={books.map((column) => ({
                      id: column.book.id,
                      label: `Book ${column.book.number}`,
                      checks: column.sessions.map((session) => {
                        const key = `${person.id}:${session.id}`;
                        return {
                          id: session.id,
                          label: `S${session.number}`,
                          title: session.title,
                          checked: isGlcAttended(
                            person,
                            session.id,
                            overrides,
                          ),
                          disabled: !canWrite || savingKey === key,
                          ariaLabel: `${memberName(person)}, ${session.title}`,
                          onCheckedChange: (value) =>
                            void setAttended(person, session.id, value),
                        };
                      }),
                    }))}
                  />
                );
              })}
            </div>
          </div>
          <div className="hidden overflow-x-auto md:block">
          <Table className="border-separate border-spacing-0">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead
                  colSpan={2}
                  style={lockedColumn(nameWidth)}
                  className="sticky left-0 z-30 border-r border-b border-foreground bg-foreground text-background"
                >
                  <span
                    title={memberName(report.leader)}
                    className="block truncate text-xs font-bold tracking-[0.16em] uppercase"
                  >
                    {memberName(report.leader)}
                  </span>
                </TableHead>
                {report.glc.levels.map((level) => {
                  const count = glcSessionCount(level);
                  if (count === 0) {
                    return null;
                  }
                  return (
                    <TableHead
                      key={level.id}
                      colSpan={count}
                      title={level.title}
                      className="border-r border-b border-foreground/80 bg-foreground text-center text-background"
                    >
                      <span className="text-xs font-bold tracking-[0.14em] uppercase">
                        {level.name}
                      </span>
                    </TableHead>
                  );
                })}
              </TableRow>
              <TableRow className="hover:bg-transparent">
                <TableHead
                  colSpan={2}
                  style={lockedColumn(nameWidth)}
                  className="sticky left-0 z-30 border-r border-b bg-primary/15"
                />
                {books.map((column) => (
                  <TableHead
                    key={column.book.id}
                    colSpan={column.sessions.length}
                    title={column.book.title}
                    className={cn(
                      "border-r border-b text-center font-bold whitespace-normal text-primary",
                      bookTone(column.index),
                    )}
                  >
                    Book {column.book.number}
                  </TableHead>
                ))}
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
                    ...lockedColumn(PROGRESS_COLUMN),
                    left: MEMBER_COLUMN,
                  }}
                  className="sticky z-20 border-r border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)]"
                >
                  Progress
                </TableHead>
                {books.flatMap((column) =>
                  column.sessions.map((session, sessionIndex) => (
                    <TableHead
                      key={session.id}
                      title={session.title}
                      className={cn(
                        "min-w-16 border-b px-1 text-center text-xs font-medium whitespace-normal text-muted-foreground",
                        bookTone(column.index),
                        sessionIndex === column.sessions.length - 1 &&
                          "border-r",
                      )}
                    >
                      Session
                      <span className="block">{session.number}</span>
                    </TableHead>
                  )),
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {started.map((person) => {
                const attended = countGlcAttended(person, sessions, overrides);
                const total = sessions.length;
                const percent =
                  total === 0 ? 0 : Math.round((attended / total) * 100);
                return (
                  <TableRow
                    key={person.id}
                    className="group hover:bg-transparent"
                  >
                    <TableCell
                      style={lockedColumn(MEMBER_COLUMN)}
                      className="sticky left-0 z-10 bg-card whitespace-normal group-hover:bg-muted/50"
                    >
                      <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                        <Avatar>
                          <AvatarFallback
                            className={memberAvatarTone(person.id)}
                          >
                            {memberInitials(person)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <PersonName
                            person={person}
                            href={paths.memberHref?.(person.id)}
                          />
                          <p className="truncate text-xs text-muted-foreground">
                            {person.branch.branch}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell
                      style={{
                        ...lockedColumn(PROGRESS_COLUMN),
                        left: MEMBER_COLUMN,
                      }}
                      className="sticky z-10 border-r bg-card shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)] group-hover:bg-muted/50"
                    >
                      <div className="flex w-full flex-col gap-1">
                        <span className="text-sm font-medium">
                          {attended}/{total}
                        </span>
                        <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <span
                            className="block h-full rounded-full bg-primary"
                            style={{ width: `${percent}%` }}
                          />
                        </span>
                      </div>
                    </TableCell>
                    {books.flatMap((column) =>
                      column.sessions.map((session, sessionIndex) => {
                        const key = `${person.id}:${session.id}`;
                        return (
                          <TableCell
                            key={session.id}
                            className={cn(
                              "text-center",
                              bookTone(column.index),
                              sessionIndex === column.sessions.length - 1 &&
                                "border-r",
                            )}
                          >
                            <div className="flex justify-center">
                              <Checkbox
                                checked={isGlcAttended(
                                  person,
                                  session.id,
                                  overrides,
                                )}
                                disabled={!canWrite || savingKey === key}
                                aria-label={`${memberName(person)}, ${session.title}`}
                                onCheckedChange={(value) =>
                                  void setAttended(
                                    person,
                                    session.id,
                                    value === true,
                                  )
                                }
                              />
                            </div>
                          </TableCell>
                        );
                      }),
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          </div>
        </div>
      )}

      {unstarted.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {unstarted.map((person) => (
            <li
              key={person.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-card px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar>
                  <AvatarFallback className={memberAvatarTone(person.id)}>
                    {memberInitials(person)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{memberName(person)}</p>
                  <p className="text-xs text-muted-foreground">
                    Has not started GLC
                  </p>
                </div>
              </div>
              {canWrite ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={startingId !== null}
                  onClick={() => void start(person)}
                >
                  Start GLC
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PersonName({
  person,
  href,
}: {
  person: ReportPerson;
  href?: string;
}) {
  const name = memberName(person);
  if (!href) {
    return (
      <span title={name} className="block truncate font-semibold">
        {name}
      </span>
    );
  }
  return (
    <Link
      href={href}
      title={name}
      className="block truncate font-semibold hover:underline"
    >
      {name}
    </Link>
  );
}

function parsePeople(value: unknown): ReportPerson[] {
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
    if (typeof body.message === "string") {
      return body.message;
    }
  } catch {
    // status line only
  }
  return fallback;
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

function meetingHeaderMeta(meeting: ReportMeeting, year: number): string {
  return [
    frequencyLabel(meeting.frequency),
    meeting.days.map(labelize).join(", "),
    formatTime(meeting.time),
    String(year),
  ]
    .filter(Boolean)
    .join(" · ");
}

function weekColumns(months: DgroupMonth[]): WeekColumn[] {
  return months.flatMap((month, monthIndex) =>
    month.weeks.map((week, weekIndex) => ({
      week,
      monthIndex,
      lastInMonth: weekIndex === month.weeks.length - 1,
    })),
  );
}

function countChecked(
  person: ReportAttendancePerson,
  columns: WeekColumn[],
  overrides: Record<string, boolean>,
): number {
  return columns.reduce(
    (count, column) =>
      count + (isChecked(person, column.week, overrides) ? 1 : 0),
    0,
  );
}

function isChecked(
  person: ReportAttendancePerson,
  week: DgroupWeek,
  overrides: Record<string, boolean>,
): boolean {
  const key = `${person.id}:${week.id}`;
  if (key in overrides) {
    return overrides[key] === true;
  }
  return person.attendedDates.some(
    (date) => date >= week.startDate && date <= week.endDate,
  );
}

function monthTone(index: number): string {
  return index % 2 === 0 ? "bg-white" : "bg-muted/10";
}

function lockedColumn(width: string): React.CSSProperties {
  return { width, minWidth: width, maxWidth: width };
}

function glcBooks(levels: ReportGlcLevel[]): {
  book: ReportGlcBook;
  index: number;
  sessions: ReportGlcSession[];
}[] {
  const columns: {
    book: ReportGlcBook;
    index: number;
    sessions: ReportGlcSession[];
  }[] = [];
  for (const level of levels) {
    for (const book of level.books) {
      if (book.sessions.length === 0) {
        continue;
      }
      columns.push({
        book,
        index: columns.length,
        sessions: book.sessions,
      });
    }
  }
  return columns;
}

function glcSessionCount(level: ReportGlcLevel): number {
  return level.books.reduce((sum, book) => sum + book.sessions.length, 0);
}

function bookTone(index: number): string {
  return index % 2 === 0 ? "bg-white" : "bg-muted/10";
}

function countGlcAttended(
  person: ReportGlcPerson,
  sessions: ReportGlcSession[],
  overrides: Record<string, Record<string, boolean>>,
): number {
  return sessions.reduce(
    (count, session) =>
      count + (isGlcAttended(person, session.id, overrides) ? 1 : 0),
    0,
  );
}

function isGlcAttended(
  person: ReportGlcPerson,
  sessionId: string,
  overrides: Record<string, Record<string, boolean>>,
): boolean {
  const override = overrides[person.id]?.[sessionId];
  if (override !== undefined) {
    return override;
  }
  return person.attendedSessionIds.includes(sessionId);
}
