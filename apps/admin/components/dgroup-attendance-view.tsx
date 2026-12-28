"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LinkIcon, PencilIcon, SearchIcon } from "lucide-react";
import { toast } from "sonner";
import { AttendanceMemberCard } from "@repo/ui/components/attendance-member-card";
import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";
import { Input } from "@repo/ui/components/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@repo/ui/components/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { ChoiceGroup } from "@repo/ui/choice-group";
import { cn } from "@repo/ui/lib/utils";
import type {
  DgroupAttendee,
  DgroupPerson,
  DgroupRoster,
} from "@/lib/dgroup-types";
import {
  checkGroups,
  columnLabel,
  defaultYear,
  frequencyLabel,
  monthsForFrequency,
  yearsThrough,
  type DgroupMonth,
  type DgroupWeek,
} from "@/lib/dgroup-weeks";
import { memberAvatarTone, memberInitials } from "@/lib/member-avatar";
import { labelize, memberName } from "@/lib/member-display";
import { useListSearchQuery } from "@/lib/use-list-search-query";
import { EditMeetingDialog } from "./dgroup-meetings-panel";
import { LeaderReportLinkDialog } from "./leader-report-link-dialog";
import { useCanWrite } from "./write-access";

const MEMBER_COLUMN = "14rem";
const PROGRESS_COLUMN = "8rem";
const PAGE_SIZE = 10;
const ALL_BRANCHES = "all";
const LEADER_CELL =
  "bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))] group-hover:bg-[color-mix(in_oklab,var(--primary)_18%,var(--card))]";

type RowPerson = DgroupPerson & { leader: boolean };

type WeekColumn = {
  week: DgroupWeek;
  monthIndex: number;
  lastInMonth: boolean;
};

export function DgroupAttendanceView({
  rosters,
  currentYear,
}: {
  rosters: DgroupRoster[];
  currentYear: number;
}) {
  const router = useRouter();
  const years = yearsThrough(currentYear);
  const topRef = React.useRef<HTMLDivElement>(null);
  const [year, setYear] = React.useState(defaultYear(currentYear));
  const [query, setQuery] = useListSearchQuery();
  const [branchId, setBranchId] = React.useState(ALL_BRANCHES);
  const [page, setPage] = React.useState(1);
  const [overrides, setOverrides] = React.useState<Record<string, boolean>>({});
  const [savingKey, setSavingKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const branches = branchOptions(rosters);
  const selectedBranch = branches.some((branch) => branch.value === branchId)
    ? branchId
    : ALL_BRANCHES;
  const visible = rosters.filter(
    (roster) =>
      (selectedBranch === ALL_BRANCHES ||
        roster.branch.id === selectedBranch) &&
      matchesRoster(roster, query),
  );
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageRosters = visible.slice(pageStart, pageStart + PAGE_SIZE);

  React.useEffect(() => {
    setOverrides({});
  }, [rosters]);

  function showPage(nextPage: number) {
    setPage(Math.min(Math.max(nextPage, 1), pageCount));
    topRef.current?.scrollIntoView({ block: "start" });
  }

  async function setAttended(
    meetingId: string,
    memberId: string,
    week: DgroupWeek,
    attended: boolean,
  ) {
    const key = checkKey(meetingId, memberId, week.id);
    setSavingKey(key);
    setError(null);
    setOverrides((current) => ({ ...current, [key]: attended }));
    try {
      const response = await fetch(attendancePath(meetingId), {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          memberId,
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
    <div className="flex min-w-0 flex-1 flex-col gap-6 bg-background p-6 lg:p-8">
      <div ref={topRef} className="flex flex-col gap-1">
        <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
          DGroups
        </p>
        <h1 className="text-3xl font-bold tracking-tight">DGroups</h1>
        <p className="text-sm text-muted-foreground">
          Attendance for the members in each dgroup.
        </p>
      </div>

      {rosters.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search people or dgroups..."
              aria-label="Search people or dgroups"
              className="bg-card pl-8"
            />
          </div>
          <div className="flex flex-wrap items-center gap-6">
            {branches.length > 0 ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Branch
                </p>
                <ChoiceGroup
                  id="dgroup-branch"
                  label="Branch"
                  value={selectedBranch}
                  options={[{ value: ALL_BRANCHES, label: "All" }, ...branches]}
                  onChange={(value) => {
                    setBranchId(value);
                    setPage(1);
                  }}
                />
              </div>
            ) : null}
            {years.length > 1 ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Year
                </p>
                <ChoiceGroup
                  id="dgroup-year"
                  label="Year"
                  value={String(year)}
                  options={years.map((item) => ({
                    value: String(item),
                    label: String(item),
                  }))}
                  onChange={(value) => {
                    const next = Number(value);
                    if (years.includes(next)) {
                      setYear(next);
                    }
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {rosters.length === 0 ? (
        <p className="rounded-md border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          No dgroups yet.
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-md border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          {query.trim() && selectedBranch === ALL_BRANCHES
            ? "No dgroups match this search."
            : "No dgroups match these filters."}
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          {pageRosters.map((roster) => (
            <DgroupTable
              key={roster.id}
              roster={roster}
              year={year}
              overrides={overrides}
              savingKey={savingKey}
              onCheckedChange={(personId, week, attended) =>
                void setAttended(roster.id, personId, week, attended)
              }
            />
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Showing {pageStart + 1}–{pageStart + pageRosters.length} of{" "}
              {visible.length}
            </p>
            <Pagination className="mx-0 w-auto justify-end">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    aria-disabled={currentPage === 1}
                    className={
                      currentPage === 1
                        ? "pointer-events-none opacity-50"
                        : undefined
                    }
                    onClick={(event) => {
                      event.preventDefault();
                      showPage(currentPage - 1);
                    }}
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    aria-disabled={currentPage === pageCount}
                    className={
                      currentPage === pageCount
                        ? "pointer-events-none opacity-50"
                        : undefined
                    }
                    onClick={(event) => {
                      event.preventDefault();
                      showPage(currentPage + 1);
                    }}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}
    </div>
  );
}

function DgroupTable({
  roster,
  year,
  overrides,
  savingKey,
  onCheckedChange,
}: {
  roster: DgroupRoster;
  year: number;
  overrides: Record<string, boolean>;
  savingKey: string | null;
  onCheckedChange: (
    personId: string,
    week: DgroupWeek,
    attended: boolean,
  ) => void;
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [editing, setEditing] = React.useState(false);
  const [linking, setLinking] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<DgroupAttendee[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [addingId, setAddingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const requestId = React.useRef(0);
  const months = monthsForFrequency(year, roster.frequency);
  const columns = weekColumns(months);
  const people = rosterRows(roster);
  const nameWidth = `calc(${MEMBER_COLUMN} + ${PROGRESS_COLUMN})`;
  const text = query.trim();
  const showAddEmpty =
    text.length > 0 && !searching && results.length === 0 && !error;

  React.useEffect(() => {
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
        `/api/dgroup/available-members?search=${encodeURIComponent(text)}&meetingId=${encodeURIComponent(roster.id)}`,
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
  }, [roster.id, text]);

  async function add(member: DgroupAttendee) {
    setAddingId(member.id);
    setError(null);
    try {
      const response = await fetch(
        `/api/dgroup/meetings/${encodeURIComponent(roster.id)}/members`,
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

  function renderSearch() {
    return (
      <DgroupMemberSearch
        query={query}
        addingId={addingId}
        results={results}
        searching={searching}
        showAddEmpty={showAddEmpty}
        error={error}
        onQueryChange={(value) => {
          setQuery(value);
          setError(null);
        }}
        onAdd={(member) => void add(member)}
      />
    );
  }

  return (
    <section>
      <div className="overflow-hidden rounded-md border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-foreground px-4 py-3 text-background">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold tracking-tight">
              {roster.name}
            </h2>
            <p className="text-xs font-medium text-background/80">
              {meetingHeaderMeta(roster, year)}
            </p>
          </div>
          {canWrite ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-foreground"
                aria-label={`Customize ${roster.name}`}
                onClick={() => setEditing(true)}
              >
                <PencilIcon />
                Customize
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-foreground"
                aria-label={`Leader link for ${memberName(roster.leader)}`}
                onClick={() => setLinking(true)}
              >
                <LinkIcon />
                Leader link
              </Button>
            </div>
          ) : null}
        </div>
        <div className="md:hidden">
          <div className="border-b bg-primary/15 p-2">{renderSearch()}</div>
          <div className="flex flex-col gap-3 p-3">
            {people.map((person) => {
              const total = columns.length;
              const checked = countChecked(
                roster.id,
                person,
                columns,
                overrides,
              );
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
                    <Link
                      href={
                        person.leader
                          ? `/report/${person.id}`
                          : `/members/${person.id}`
                      }
                      title={memberName(person)}
                      className="block truncate hover:underline"
                    >
                      {memberName(person)}
                    </Link>
                  }
                  subtitle={person.leader ? "Leader" : undefined}
                  progress={person.leader ? null : { checked, total }}
                  groups={
                    person.leader
                      ? undefined
                      : checkGroups(
                          columns.map((column) => {
                            const key = checkKey(
                              roster.id,
                              person.id,
                              column.week.id,
                            );
                            const monthName =
                              months[column.monthIndex]?.name ?? "month";
                            return {
                              id: column.week.id,
                              ...columnLabel(column.week, roster.frequency),
                              checked: isChecked(
                                roster.id,
                                person,
                                column.week,
                                overrides,
                              ),
                              disabled: savingKey === key,
                              ariaLabel: `${memberName(person)}, ${monthName} ${columnLabel(column.week, roster.frequency).label.toLowerCase()}`,
                              onCheckedChange: (attended) =>
                                onCheckedChange(
                                  person.id,
                                  column.week,
                                  attended,
                                ),
                            };
                          }),
                          months,
                          roster.frequency,
                        )
                  }
                />
              );
            })}
          </div>
        </div>
        <div className="hidden md:block">
          <Table className="border-separate border-spacing-0">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead
                  colSpan={2}
                  style={lockedColumn(nameWidth)}
                  className="sticky left-0 z-30 h-auto border-r border-b bg-primary/15 py-2"
                >
                  {renderSearch()}
                </TableHead>
                {months.map((month) => (
                  <TableHead
                    key={month.id}
                    colSpan={month.weeks.length}
                    className="border-r border-b border-primary/15 bg-primary/15 text-center text-foreground"
                  >
                    <span className="text-xs font-bold tracking-[0.14em] uppercase">
                      {month.name}
                    </span>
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
                {columns.map((column) => {
                  const heading = columnLabel(column.week, roster.frequency);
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
                const checked = countChecked(
                  roster.id,
                  person,
                  columns,
                  overrides,
                );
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
                          <AvatarFallback
                            className={memberAvatarTone(person.id)}
                          >
                            {memberInitials(person)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <Link
                            href={
                              person.leader
                                ? `/report/${person.id}`
                                : `/members/${person.id}`
                            }
                            title={memberName(person)}
                            className="block truncate font-semibold hover:underline"
                          >
                            {memberName(person)}
                          </Link>
                          {person.leader ? (
                            <p className="truncate text-xs text-muted-foreground">
                              Leader
                            </p>
                          ) : null}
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
                      const key = checkKey(
                        roster.id,
                        person.id,
                        column.week.id,
                      );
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
                                  roster.id,
                                  person,
                                  column.week,
                                  overrides,
                                )}
                                disabled={savingKey === key}
                                aria-label={`${memberName(person)}, ${monthName} ${columnLabel(column.week, roster.frequency).label.toLowerCase()}`}
                                onCheckedChange={(value) =>
                                  onCheckedChange(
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
      {canWrite ? (
        <>
          <EditMeetingDialog
            meeting={roster}
            open={editing}
            onOpenChange={setEditing}
          />
          <LeaderReportLinkDialog
            leader={roster.leader}
            open={linking}
            onOpenChange={setLinking}
          />
        </>
      ) : null}
    </section>
  );
}

function DgroupMemberSearch({
  query,
  addingId,
  results,
  searching,
  showAddEmpty,
  error,
  onQueryChange,
  onAdd,
}: {
  query: string;
  addingId: string | null;
  results: DgroupAttendee[];
  searching: boolean;
  showAddEmpty: boolean;
  error: string | null;
  onQueryChange: (value: string) => void;
  onAdd: (member: DgroupAttendee) => void;
}) {
  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        disabled={addingId !== null}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Search members to add in dgroup..."
        aria-label="Search members"
        className="bg-card pl-8"
      />
      {results.length > 0 || showAddEmpty || error ? (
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
                    disabled={addingId !== null}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onAdd(member)}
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
    </div>
  );
}

function branchOptions(
  rosters: DgroupRoster[],
): { value: string; label: string }[] {
  const byId = new Map<string, string>();
  for (const roster of rosters) {
    byId.set(roster.branch.id, roster.branch.branch);
  }
  return [...byId.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

function matchesRoster(roster: DgroupRoster, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }
  if (roster.name.toLowerCase().includes(normalized)) {
    return true;
  }
  const people = [roster.leader, ...roster.members];
  return people.some((person) =>
    memberName(person).toLowerCase().includes(normalized),
  );
}

function rosterRows(roster: DgroupRoster): RowPerson[] {
  const members = roster.members.filter(
    (member) => member.id !== roster.leader.id,
  );
  return [
    { ...roster.leader, leader: true },
    ...members.map((member) => ({ ...member, leader: false })),
  ];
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
  meetingId: string,
  person: DgroupPerson,
  columns: WeekColumn[],
  overrides: Record<string, boolean>,
): number {
  return columns.reduce(
    (count, column) =>
      count + (isChecked(meetingId, person, column.week, overrides) ? 1 : 0),
    0,
  );
}

function isChecked(
  meetingId: string,
  person: DgroupPerson,
  week: DgroupWeek,
  overrides: Record<string, boolean>,
): boolean {
  const key = checkKey(meetingId, person.id, week.id);
  if (key in overrides) {
    return overrides[key] === true;
  }
  return person.attendedDates.some(
    (date) => date >= week.startDate && date <= week.endDate,
  );
}

function attendancePath(meetingId: string): string {
  return `/api/dgroup/meetings/${encodeURIComponent(meetingId)}/attendance`;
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
    if (typeof body.message === "string") {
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

function checkKey(meetingId: string, personId: string, weekId: string): string {
  return `${meetingId}:${personId}:${weekId}`;
}

function meetingHeaderMeta(roster: DgroupRoster, year: number): string {
  return [
    frequencyLabel(roster.frequency),
    roster.days.map(labelize).join(", "),
    formatTime(roster.time),
    String(year),
  ]
    .filter(Boolean)
    .join(" · ");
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

function monthTone(index: number): string {
  return index % 2 === 0 ? "bg-white" : "bg-muted/10";
}

function lockedColumn(width: string): React.CSSProperties {
  return { width, minWidth: width, maxWidth: width };
}
