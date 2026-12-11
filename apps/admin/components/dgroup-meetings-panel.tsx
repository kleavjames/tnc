"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PlusIcon, SearchIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Input } from "@repo/ui/components/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@repo/ui/components/input-group";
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
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@repo/ui/components/modal";
import type { DgroupAttendee, LeaderDgroupMeeting } from "@/lib/dgroup-types";
import { labelize, memberName } from "@/lib/member-display";

const WEEKDAYS = [
  { value: "sunday", label: "Sun" },
  { value: "monday", label: "Mon" },
  { value: "tuesday", label: "Tue" },
  { value: "wednesday", label: "Wed" },
  { value: "thursday", label: "Thu" },
  { value: "friday", label: "Fri" },
  { value: "saturday", label: "Sat" },
] as const;

export function DgroupMeetingsPanel({
  leaderId,
  canCreate,
  meetings,
}: {
  leaderId: string;
  canCreate: boolean;
  meetings: LeaderDgroupMeeting[];
}) {
  const [creating, setCreating] = React.useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold tracking-tight">Dgroup meetings</h2>
          <p className="text-sm text-muted-foreground">
            Each card is one meeting and the members who belong to it.
          </p>
        </div>
        {canCreate ? (
          <Button type="button" onClick={() => setCreating(true)}>
            <PlusIcon />
            Create meeting
          </Button>
        ) : null}
      </div>

      {meetings.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          {canCreate
            ? "This leader has no dgroup meetings yet."
            : "No dgroup meetings."}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {meetings.map((meeting) => (
            <DgroupMeetingCard key={meeting.id} meeting={meeting} />
          ))}
        </div>
      )}

      {canCreate ? (
        <CreateMeetingDialog
          leaderId={leaderId}
          open={creating}
          onOpenChange={setCreating}
        />
      ) : null}
    </div>
  );
}

function DgroupMeetingCard({ meeting }: { meeting: LeaderDgroupMeeting }) {
  const days = meeting.days.map(labelize).join(", ");
  const count = meeting.members.length;

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="text-lg font-semibold">{meeting.name}</CardTitle>
        <CardDescription>
          {[days, formatTime(meeting.time)].filter(Boolean).join(" · ") ||
            "Schedule not set"}
        </CardDescription>
        <CardAction>
          <Badge variant="secondary">
            {count === 1 ? "1 member" : `${count} members`}
          </Badge>
        </CardAction>
        {meeting.description ? (
          <p className="col-span-full pt-1 text-sm text-muted-foreground">
            {meeting.description}
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Add a member</p>
          <MemberSearch meetingId={meeting.id} />
        </div>
        <div className="overflow-x-auto rounded-lg border">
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
                    <TableCell className="text-muted-foreground">
                      {member.membershipId ?? "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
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
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [days, setDays] = React.useState<string[]>([]);
  const [time, setTime] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function reset() {
    setName("");
    setDescription("");
    setDays([]);
    setTime("");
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

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Meeting name is required.");
      return;
    }
    if (days.length === 0) {
      setError("Choose at least one day.");
      return;
    }
    const clock = time.slice(0, 5);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(clock)) {
      setError("Choose a meeting time.");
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
          name,
          description,
          days,
          time: clock,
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
    <Modal open={open} onOpenChange={handleOpenChange}>
      <ModalContent className="sm:max-w-lg">
        <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
          <ModalHeader>
            <ModalTitle>Create dgroup meeting</ModalTitle>
            <ModalDescription>
              Add a meeting this leader will run. Members can be added after it
              is created.
            </ModalDescription>
          </ModalHeader>

          <div className="grid gap-2">
            <Label htmlFor="dgroup-meeting-name">Meeting name</Label>
            <Input
              id="dgroup-meeting-name"
              value={name}
              disabled={saving}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="dgroup-meeting-description">Description</Label>
            <Textarea
              id="dgroup-meeting-description"
              value={description}
              disabled={saving}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label id="dgroup-meeting-days">Days</Label>
            <div
              role="group"
              aria-labelledby="dgroup-meeting-days"
              className="flex flex-wrap gap-2"
            >
              {WEEKDAYS.map((day) => {
                const selected = days.includes(day.value);
                return (
                  <Button
                    key={day.value}
                    type="button"
                    size="sm"
                    variant={selected ? "default" : "outline"}
                    aria-pressed={selected}
                    disabled={saving}
                    className="rounded-full px-3"
                    onClick={() =>
                      setDays((current) =>
                        selected
                          ? current.filter((item) => item !== day.value)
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

          <div className="grid gap-2">
            <Label htmlFor="dgroup-meeting-time">Time</Label>
            <Input
              id="dgroup-meeting-time"
              type="time"
              value={time}
              disabled={saving}
              onChange={(event) => setTime(event.target.value)}
            />
          </div>

          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <ModalFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating..." : "Create meeting"}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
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
    <div className="flex max-w-md flex-col gap-2">
      <InputGroup>
        <InputGroupInput
          value={query}
          disabled={addingId !== null}
          placeholder="Search members who are not in a dgroup..."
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
        <ul className="overflow-hidden rounded-lg border">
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

function formatTime(value: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) {
    return value;
  }
  const hour = Number(match[1]);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${match[2]} ${suffix}`;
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
