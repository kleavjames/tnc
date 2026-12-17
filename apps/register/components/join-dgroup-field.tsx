"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@repo/ui/components/field";
import { Input } from "@repo/ui/components/input";
import {
  AsyncSelect,
  components as selectComponents,
  type DropdownIndicatorProps,
  type StylesConfig,
} from "@repo/ui/components/react-select";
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

type MeetingOption = {
  value: string;
  label: string;
  meeting: LeaderMeeting;
};

export function JoinDgroupField({
  meetingId,
  onChange,
}: {
  meetingId: string | null;
  onChange: (meetingId: string | null) => void;
}) {
  const [selected, setSelected] = useState<MeetingOption | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const searchTimer = useRef<number | null>(null);
  const requestSeq = useRef(0);
  const pendingResolve = useRef<((options: MeetingOption[]) => void) | null>(
    null,
  );
  const errorRef = useRef<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (meetingId) return;
    setSelected(null);
  }, [meetingId]);

  useEffect(() => {
    return () => {
      if (searchTimer.current !== null) {
        window.clearTimeout(searchTimer.current);
      }
      pendingResolve.current?.([]);
    };
  }, []);

  const loadOptions = useCallback((inputValue: string) => {
    if (searchTimer.current !== null) {
      window.clearTimeout(searchTimer.current);
      searchTimer.current = null;
    }
    pendingResolve.current?.([]);
    pendingResolve.current = null;

    const seq = requestSeq.current + 1;
    requestSeq.current = seq;
    const text = inputValue.trim();
    if (!text) {
      errorRef.current = null;
      setError(null);
      return Promise.resolve([]);
    }

    return new Promise<MeetingOption[]>((resolve) => {
      pendingResolve.current = resolve;
      searchTimer.current = window.setTimeout(() => {
        searchTimer.current = null;
        void searchLeaderMeetings(text).then((result) => {
          if (requestSeq.current !== seq) {
            resolve([]);
            return;
          }
          errorRef.current = result.error;
          setError(result.error);
          resolve(result.meetings.map(toOption));
          if (pendingResolve.current === resolve) {
            pendingResolve.current = null;
          }
        });
      }, 300);
    });
  }, []);

  return (
    <Field>
      <FieldLabel htmlFor="joinDgroup">Join a Dgroup</FieldLabel>
      {mounted ? (
        <AsyncSelect
          inputId="joinDgroup"
          instanceId="joinDgroup"
          aria-label="Join a Dgroup"
          aria-invalid={error ? true : undefined}
          placeholder="Search a dgroup leader"
          value={selected}
          isClearable
          cacheOptions={false}
          filterOption={null}
          loadOptions={loadOptions}
          menuPortalTarget={document.body}
          menuPosition="fixed"
          styles={dgroupSelectStyles(error !== null)}
          components={{ DropdownIndicator: SearchIndicator }}
          loadingMessage={() => "Searching..."}
          noOptionsMessage={({ inputValue }) => {
            if (!inputValue.trim()) return "Type to search a dgroup leader.";
            return errorRef.current ?? "No dgroup leaders match this search.";
          }}
          onChange={(option) => {
            setSelected(option);
            errorRef.current = null;
            setError(null);
            onChange(option?.meeting.id ?? null);
          }}
        />
      ) : (
        <Input
          id="joinDgroup"
          name="joinDgroup"
          readOnly
          placeholder="Search a dgroup leader"
          autoComplete="off"
          className="h-10"
        />
      )}
      <FieldDescription>Optional</FieldDescription>
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  );
}

function toOption(meeting: LeaderMeeting): MeetingOption {
  return {
    value: meeting.id,
    label: meetingLabel(meeting),
    meeting,
  };
}

function dgroupSelectStyles(
  invalid: boolean,
): StylesConfig<MeetingOption, false> {
  return {
    control: (base, state) => ({
      ...base,
      minHeight: "2.5rem",
      height: "2.5rem",
      borderRadius: "var(--radius-md)",
      backgroundColor: "transparent",
      borderColor: invalid
        ? "var(--destructive)"
        : state.isFocused
          ? "var(--ring)"
          : "var(--input)",
      boxShadow: invalid
        ? "0 0 0 3px color-mix(in oklch, var(--destructive) 20%, transparent)"
        : state.isFocused
          ? "0 0 0 3px color-mix(in oklch, var(--ring) 50%, transparent)"
          : "none",
      fontSize: "1rem",
      "@media (min-width: 48rem)": {
        fontSize: "0.875rem",
      },
      cursor: "text",
      "&:hover": {
        borderColor: invalid
          ? "var(--destructive)"
          : state.isFocused
            ? "var(--ring)"
            : "var(--input)",
      },
    }),
    valueContainer: (base) => ({
      ...base,
      padding: "0 0.625rem",
    }),
    input: (base) => ({
      ...base,
      margin: 0,
      padding: 0,
      color: "var(--foreground)",
      fontSize: "inherit",
    }),
    placeholder: (base) => ({
      ...base,
      color: "var(--muted-foreground)",
      fontSize: "inherit",
    }),
    singleValue: (base) => ({
      ...base,
      color: "var(--foreground)",
      fontSize: "inherit",
    }),
    menuPortal: (base) => ({
      ...base,
      zIndex: 50,
    }),
    menu: (base) => ({
      ...base,
      overflow: "hidden",
      borderRadius: "var(--radius-md)",
      border: "1px solid var(--border)",
      backgroundColor: "var(--popover)",
      color: "var(--popover-foreground)",
      boxShadow: "0 4px 12px rgb(0 0 0 / 0.08)",
    }),
    menuList: (base) => ({
      ...base,
      maxHeight: "16rem",
      padding: 0,
    }),
    option: (base, state) => ({
      ...base,
      padding: "0.5rem 0.75rem",
      fontSize: "0.875rem",
      cursor: "pointer",
      backgroundColor:
        state.isFocused || state.isSelected ? "var(--muted)" : "transparent",
      color: "var(--foreground)",
    }),
    indicatorSeparator: () => ({ display: "none" }),
    dropdownIndicator: (base) => ({
      ...base,
      padding: "0 0.5rem",
      color: "var(--muted-foreground)",
    }),
    clearIndicator: (base) => ({
      ...base,
      padding: "0 0.25rem",
      color: "var(--muted-foreground)",
      ":hover": { color: "var(--foreground)" },
    }),
    loadingIndicator: (base) => ({
      ...base,
      color: "var(--muted-foreground)",
    }),
    loadingMessage: (base) => ({
      ...base,
      padding: "0.5rem 0.75rem",
      fontSize: "0.875rem",
      color: "var(--muted-foreground)",
    }),
    noOptionsMessage: (base) => ({
      ...base,
      padding: "0.5rem 0.75rem",
      fontSize: "0.875rem",
      color: "var(--muted-foreground)",
    }),
  };
}

function SearchIndicator(props: DropdownIndicatorProps<MeetingOption, false>) {
  return (
    <selectComponents.DropdownIndicator {...props}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="size-4"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
    </selectComponents.DropdownIndicator>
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
