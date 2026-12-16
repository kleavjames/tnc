"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@repo/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@repo/ui/components/field";
import { Input } from "@repo/ui/components/input";
import {
  searchLeaderMeetings,
  type LeaderMeeting,
} from "@/lib/search-leader-meetings";

const DAY_LABELS: Record<string, string> = {
  sunday: "Sun",
  monday: "Mon",
  tuesday: "Tue",
  wednesday: "Wed",
  thursday: "Thu",
  friday: "Fri",
  saturday: "Sat",
};

export function JoinDgroupField({
  meetingId,
  onChange,
}: {
  meetingId: string | null;
  onChange: (meetingId: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [meetings, setMeetings] = useState<LeaderMeeting[]>([]);
  const [selected, setSelected] = useState<LeaderMeeting | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (meetingId) {
      return;
    }
    setSelected(null);
  }, [meetingId]);

  useEffect(() => {
    if (selected) {
      return;
    }
    const text = query.trim();
    const id = requestId.current + 1;
    requestId.current = id;
    if (!text) {
      setMeetings([]);
      setSearching(false);
      setError(null);
      return;
    }

    setSearching(true);
    const timer = window.setTimeout(() => {
      void searchLeaderMeetings(text).then((result) => {
        if (requestId.current !== id) {
          return;
        }
        setMeetings(result.meetings);
        setError(result.error);
        setSearching(false);
      });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [query, selected]);

  function choose(meeting: LeaderMeeting) {
    setSelected(meeting);
    setMeetings([]);
    setQuery("");
    setError(null);
    onChange(meeting.id);
  }

  function clear() {
    setSelected(null);
    setQuery("");
    setMeetings([]);
    setError(null);
    onChange(null);
  }

  const showEmpty =
    query.trim().length > 0 && !searching && !error && meetings.length === 0;

  return (
    <Field>
      <FieldLabel htmlFor="joinDgroup">Join a Dgroup</FieldLabel>
      {selected && meetingId ? (
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-sm font-medium">
            {meetingLabel(selected)}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={clear}>
            Clear
          </Button>
        </div>
      ) : (
        <Input
          id="joinDgroup"
          name="joinDgroup"
          value={query}
          autoComplete="off"
          placeholder="Search a dgroup leader"
          className="h-10"
          onChange={(event) => {
            setQuery(event.target.value);
            if (meetingId) {
              onChange(null);
            }
          }}
        />
      )}
      <FieldDescription>Optional</FieldDescription>
      {searching ? (
        <p className="text-sm text-muted-foreground">Searching...</p>
      ) : null}
      {error ? <FieldError>{error}</FieldError> : null}
      {showEmpty ? (
        <p className="text-sm text-muted-foreground">
          No dgroup leaders match this search.
        </p>
      ) : null}
      {meetings.length > 0 ? (
        <ul className="flex flex-col rounded-md border">
          {meetings.map((meeting) => (
            <li key={meeting.id} className="border-b last:border-b-0">
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => choose(meeting)}
              >
                {meetingLabel(meeting)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </Field>
  );
}

function meetingLabel(meeting: LeaderMeeting): string {
  const leader = `${meeting.leaderFirstName} ${meeting.leaderLastName}`.trim();
  const days = meeting.days
    .map((day) => DAY_LABELS[day] ?? day)
    .filter(Boolean)
    .join(", ");
  return [leader, meeting.name, days, formatTime(meeting.time)]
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
