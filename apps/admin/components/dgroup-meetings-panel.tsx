"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";
import { toast } from "sonner";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@repo/ui/components/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import type { DgroupAttendee, LeaderDgroupMeeting } from "@/lib/dgroup-types";
import { labelize, memberName } from "@/lib/member-display";

export function DgroupMeetingsPanel({
  meetings,
}: {
  meetings: LeaderDgroupMeeting[];
}) {
  if (meetings.length === 0) {
    return (
      <p className="rounded-md border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
        No dgroup meetings.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {meetings.map((meeting) => (
        <DgroupMeetingSection key={meeting.id} meeting={meeting} />
      ))}
    </div>
  );
}

function DgroupMeetingSection({ meeting }: { meeting: LeaderDgroupMeeting }) {
  const days = meeting.days.map(labelize).join(", ");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold tracking-tight">{meeting.name}</h2>
        <p className="text-sm text-muted-foreground">
          {[days, meeting.time].filter(Boolean).join(" · ") || "—"}
        </p>
        {meeting.description ? (
          <p className="max-w-xl text-sm text-muted-foreground">
            {meeting.description}
          </p>
        ) : null}
      </div>
      <MemberSearch meetingId={meeting.id} />
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-bold text-muted-foreground">
                Name
              </TableHead>
              <TableHead className="font-bold text-muted-foreground">
                Membership ID
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {meeting.members.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={2}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No members in this meeting.
                </TableCell>
              </TableRow>
            ) : (
              meeting.members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-semibold">
                    {memberName(member)}
                  </TableCell>
                  <TableCell className="font-medium">
                    {member.membershipId ?? "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

function MemberSearch({ meetingId }: { meetingId: string }) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<DgroupAttendee[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [addingId, setAddingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const requestId = React.useRef(0);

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
        `/api/dgroup/available-members?search=${encodeURIComponent(text)}`,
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
  }, [query]);

  async function add(member: DgroupAttendee) {
    setAddingId(member.id);
    setError(null);
    try {
      const response = await fetch(
        `/api/dgroup/meetings/${encodeURIComponent(meetingId)}/members`,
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

  const text = query.trim();
  const showEmpty =
    text.length > 0 && !searching && results.length === 0 && !error;

  return (
    <div className="flex max-w-sm flex-col gap-2">
      <InputGroup>
        <InputGroupInput
          value={query}
          disabled={addingId !== null}
          placeholder="Search members to add..."
          aria-label="Search members to add"
          onChange={(event) => {
            setQuery(event.target.value);
            setError(null);
          }}
        />
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
      </InputGroup>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {searching ? (
        <p className="text-sm text-muted-foreground">Searching...</p>
      ) : null}
      {showEmpty ? (
        <p className="text-sm text-muted-foreground">No members found.</p>
      ) : null}
      {results.length > 0 ? (
        <ul className="overflow-hidden rounded-md border">
          {results.map((member) => (
            <li key={member.id} className="border-b last:border-b-0">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"
                disabled={addingId !== null}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void add(member)}
              >
                <span className="font-medium">{memberName(member)}</span>
                <span className="text-muted-foreground">
                  {member.membershipId ?? "—"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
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
