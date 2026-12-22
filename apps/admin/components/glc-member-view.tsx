"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AttendanceMemberCard } from "@repo/ui/components/attendance-member-card";
import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { cn } from "@repo/ui/lib/utils";
import { memberName } from "@/lib/member-display";
import type { GlcLevelProgress, GlcProgress } from "@/lib/glc-progress";
import { toast } from "sonner";
import { useCanWrite } from "./write-access";

const MEMBER_COLUMN = "16rem";
const PROGRESS_COLUMN = "8.5rem";

type GlcMemberIdentity = {
  firstName: string;
  lastName: string;
  branch: string;
};

type GlcMemberLeader = {
  firstName: string;
  lastName: string;
};

export function GlcMemberView({
  memberId,
  member,
  leader,
  progress,
}: {
  memberId: string;
  member: GlcMemberIdentity;
  leader: GlcMemberLeader | null;
  progress: GlcProgress | null;
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [starting, setStarting] = React.useState(false);
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [overrides, setOverrides] = React.useState<Record<string, boolean>>({});
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setOverrides({});
  }, [progress]);

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const response = await fetch(progressPath(memberId), { method: "POST" });
      if (!response.ok) {
        throw new Error(await readError(response, "Could not start GLC."));
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start GLC.");
    } finally {
      setStarting(false);
    }
  }

  async function setAttended(sessionId: string, attended: boolean) {
    setSavingId(sessionId);
    setError(null);
    setOverrides((current) => ({ ...current, [sessionId]: attended }));
    try {
      const response = await fetch(sessionPath(memberId, sessionId), {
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
        const next = { ...current };
        delete next[sessionId];
        return next;
      });
      setError(
        err instanceof Error ? err.message : "Could not update attendance.",
      );
    } finally {
      setSavingId(null);
    }
  }

  if (!progress) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-md border border-dashed px-4 py-10 text-center">
        <p className="text-sm text-muted-foreground">
          This member has not started GLC.
        </p>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {canWrite ? (
          <Button
            type="button"
            disabled={starting}
            onClick={() => void start()}
          >
            Start GLC
          </Button>
        ) : null}
      </div>
    );
  }

  const levels = progress.levels.filter((level) =>
    level.books.some((book) => book.sessions.length > 0),
  );

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {levels.map((level) => (
        <LevelTable
          key={level.id}
          level={level}
          member={member}
          leader={leader}
          overrides={overrides}
          savingId={savingId}
          onAttended={setAttended}
        />
      ))}
    </div>
  );
}

function LevelTable({
  level,
  member,
  leader,
  overrides,
  savingId,
  onAttended,
}: {
  level: GlcLevelProgress;
  member: GlcMemberIdentity;
  leader: GlcMemberLeader | null;
  overrides: Record<string, boolean>;
  savingId: string | null;
  onAttended: (sessionId: string, attended: boolean) => void;
}) {
  const canWrite = useCanWrite();
  const books = level.books.filter((book) => book.sessions.length > 0);
  const sessions = books.flatMap((book) => book.sessions);
  const attendedCount = sessions.filter(
    (session) => overrides[session.id] ?? session.attended,
  ).length;
  const total = sessions.length;
  const percent = total === 0 ? 0 : Math.round((attendedCount / total) * 100);
  const name = memberName(member);

  return (
    <section className="overflow-hidden rounded-md border bg-card">
      <div className="flex items-center justify-between gap-4 bg-foreground px-4 py-3 text-background">
        <span className="truncate text-xs font-bold tracking-[0.16em] uppercase">
          {level.name}
        </span>
      </div>
      <div className="p-3 md:hidden">
        <AttendanceMemberCard
          avatar={
            <Avatar className="after:hidden">
              <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                {initials(member)}
              </AvatarFallback>
            </Avatar>
          }
          name={
            <p className="truncate" title={name}>
              {name}
            </p>
          }
          subtitle={member.branch}
          progress={{ checked: attendedCount, total }}
          groups={books.map((book) => ({
            id: book.id,
            label: `Book ${book.number}`,
            checks: book.sessions.map((session) => ({
              id: session.id,
              label: `S${session.number}`,
              title: session.title,
              checked: overrides[session.id] ?? session.attended,
              disabled: !canWrite || savingId === session.id,
              ariaLabel: `${session.title} attended`,
              onCheckedChange: (attended) => onAttended(session.id, attended),
            })),
          }))}
        />
      </div>
      <div className="hidden md:block">
      <Table className="border-separate border-spacing-0">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead
              colSpan={2}
              style={lockedColumn(
                `calc(${MEMBER_COLUMN} + ${PROGRESS_COLUMN})`,
              )}
              className="sticky left-0 z-20 border-r border-b bg-background"
            />
            {books.map((book, bookIndex) => (
              <TableHead
                key={book.id}
                colSpan={book.sessions.length}
                title={book.title}
                className={cn(
                  "border-b text-center font-bold whitespace-normal text-primary",
                  bookIndex < books.length - 1 && "border-r",
                )}
              >
                Book {book.number}
              </TableHead>
            ))}
          </TableRow>
          <TableRow className="hover:bg-transparent">
            <TableHead
              style={lockedColumn(MEMBER_COLUMN)}
              className="sticky left-0 z-20 h-auto border-b bg-card py-2 text-xs font-bold tracking-[0.08em] text-muted-foreground uppercase"
            >
              Member
            </TableHead>
            <TableHead
              style={{ ...lockedColumn(PROGRESS_COLUMN), left: MEMBER_COLUMN }}
              className="sticky z-20 h-auto border-r border-b bg-card py-2 text-xs font-bold tracking-[0.08em] text-muted-foreground uppercase shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)]"
            >
              Progress
            </TableHead>
            {books.flatMap((book, bookIndex) =>
              book.sessions.map((session, sessionIndex) => (
                <TableHead
                  key={session.id}
                  title={session.title}
                  className={cn(
                    "h-auto min-w-16 border-b px-1 py-2 text-center text-xs font-medium whitespace-normal text-muted-foreground",
                    sessionIndex === book.sessions.length - 1 &&
                      bookIndex < books.length - 1 &&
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
          <TableRow className="hover:bg-transparent">
            <TableCell
              style={lockedColumn(MEMBER_COLUMN)}
              className="sticky left-0 z-10 bg-card py-3 whitespace-normal"
            >
              <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <Avatar className="after:hidden">
                  <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                    {initials(member)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-semibold" title={name}>
                    {name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.branch}
                  </p>
                </div>
              </div>
            </TableCell>
            <TableCell
              style={{ ...lockedColumn(PROGRESS_COLUMN), left: MEMBER_COLUMN }}
              className="sticky z-10 border-r bg-card py-3 shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)]"
            >
              <div className="flex w-full flex-col gap-1.5">
                <span className="text-sm font-medium">
                  {attendedCount}/{total}
                </span>
                <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${percent}%` }}
                  />
                </span>
              </div>
            </TableCell>
            {books.flatMap((book, bookIndex) =>
              book.sessions.map((session, sessionIndex) => {
                const attended = overrides[session.id] ?? session.attended;
                return (
                  <TableCell
                    key={session.id}
                    className={cn(
                      "text-center",
                      sessionIndex === book.sessions.length - 1 &&
                        bookIndex < books.length - 1 &&
                        "border-r",
                    )}
                  >
                    <div className="flex justify-center">
                      <Checkbox
                        checked={attended}
                        disabled={!canWrite || savingId === session.id}
                        aria-label={`${session.title} attended`}
                        onCheckedChange={(value) =>
                          onAttended(session.id, value === true)
                        }
                      />
                    </div>
                  </TableCell>
                );
              }),
            )}
          </TableRow>
        </TableBody>
      </Table>
      </div>
    </section>
  );
}

function lockedColumn(width: string): React.CSSProperties {
  return { width, minWidth: width, maxWidth: width };
}

function initials(member: GlcMemberIdentity): string {
  return `${member.firstName.charAt(0)}${member.lastName.charAt(0)}`.toUpperCase();
}

function progressPath(memberId: string): string {
  return `/api/glc/members/${encodeURIComponent(memberId)}/progress`;
}

function sessionPath(memberId: string, sessionId: string): string {
  return `/api/glc/members/${encodeURIComponent(memberId)}/sessions/${encodeURIComponent(sessionId)}`;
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
