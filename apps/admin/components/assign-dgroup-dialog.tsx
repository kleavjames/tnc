"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SearchIcon, UserPlusIcon, UsersIcon } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@repo/ui/modal";
import {
  AsyncSelect,
  components as selectComponents,
  type DropdownIndicatorProps,
  type StylesConfig,
} from "@repo/ui/components/react-select";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { cn } from "@repo/ui/lib/utils";
import type { ChurchBranch } from "../lib/church-branches";
import { labelize, memberName } from "../lib/member-display";
import { useIsSuperadmin } from "./viewer-role";
import { useCanWrite } from "./write-access";

const ALL_BRANCHES = "all";

export type LeaderMeetingHit = {
  id: string;
  name: string;
  days: string[];
  time: string;
  leaderFirstName: string;
  leaderLastName: string;
};

type LeaderOption = {
  value: string;
  label: string;
  meeting: LeaderMeetingHit;
};

export function AssignDgroupDialog({
  member,
  open,
  onOpenChange,
  onAssign,
  excludeMeetingId,
  title = "Assign dgroup",
  description,
  confirmLabel = "Assign",
  pendingLabel = "Assigning...",
  successMessage,
  icon,
}: {
  member: { id: string; firstName: string; lastName: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAssign: (meeting: LeaderMeetingHit) => Promise<void>;
  excludeMeetingId?: string;
  title?: string;
  description?: string;
  confirmLabel?: string;
  pendingLabel?: string;
  successMessage?: (meeting: LeaderMeetingHit) => string;
  icon?: React.ReactNode;
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const canFilterBranch = useIsSuperadmin();
  const [branches, setBranches] = React.useState<ChurchBranch[]>([]);
  const [branchId, setBranchId] = React.useState(ALL_BRANCHES);
  const [joiningId, setJoiningId] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<LeaderOption | null>(null);
  const [browseOpen, setBrowseOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const searchTimer = React.useRef<number | null>(null);
  const requestSeq = React.useRef(0);
  const pendingResolve = React.useRef<
    ((options: LeaderOption[]) => void) | null
  >(null);

  const loadOptions = React.useCallback(
    (inputValue: string) => {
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
        setError(null);
        return Promise.resolve([]);
      }

      return new Promise<LeaderOption[]>((resolve) => {
        pendingResolve.current = resolve;
        searchTimer.current = window.setTimeout(() => {
          searchTimer.current = null;
          void fetchLeaderOptions(text, branchId)
            .then((options) => {
              if (requestSeq.current !== seq) {
                resolve([]);
                return;
              }
              setError(null);
              resolve(
                excludeMeetingId
                  ? options.filter(
                      (option) => option.value !== excludeMeetingId,
                    )
                  : options,
              );
            })
            .catch((err: unknown) => {
              if (requestSeq.current !== seq) {
                resolve([]);
                return;
              }
              setError(
                err instanceof Error
                  ? err.message
                  : "Could not search dgroup leaders.",
              );
              resolve([]);
            })
            .finally(() => {
              if (pendingResolve.current === resolve) {
                pendingResolve.current = null;
              }
            });
        }, 300);
      });
    },
    [branchId, excludeMeetingId],
  );

  React.useEffect(() => {
    return () => {
      if (searchTimer.current !== null) {
        window.clearTimeout(searchTimer.current);
      }
      pendingResolve.current?.([]);
    };
  }, []);

  React.useEffect(() => {
    if (!open || !canWrite || !canFilterBranch) {
      return;
    }
    const controller = new AbortController();
    void fetchBranches(controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) {
          setBranches(rows);
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load church branches.",
          );
        }
      });
    return () => controller.abort();
  }, [open, canWrite, canFilterBranch]);

  function changeBranch(next: string) {
    // Drop any search still running for the previous branch.
    requestSeq.current += 1;
    setBranchId(next);
    setSelected(null);
    setError(null);
  }

  function handleOpenChange(next: boolean) {
    if (joiningId) {
      return;
    }
    if (!next && browseOpen) {
      setBrowseOpen(false);
      return;
    }
    onOpenChange(next);
    if (!next) {
      setBrowseOpen(false);
      setBranchId(ALL_BRANCHES);
      setSelected(null);
      setError(null);
    }
  }

  async function assign(meeting: LeaderMeetingHit) {
    setJoiningId(meeting.id);
    setError(null);
    try {
      await onAssign(meeting);
      toast.success(
        successMessage?.(meeting) ??
          `${memberName(member)} assigned to ${meeting.name}.`,
      );
      setBranchId(ALL_BRANCHES);
      setSelected(null);
      onOpenChange(false);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not assign this dgroup.",
      );
    } finally {
      setJoiningId(null);
    }
  }

  if (!canWrite) {
    return null;
  }

  const branchFilter = canFilterBranch ? (
    <BranchFilter
      branches={branches}
      value={branchId}
      disabled={joiningId !== null}
      onChange={changeBranch}
    />
  ) : null;

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      icon={icon ?? <UserPlusIcon />}
      title={title}
      description={
        description ??
        `Search a dgroup leader to assign ${memberName(member)}.`
      }
      confirmLabel={joiningId ? pendingLabel : confirmLabel}
      confirmVariant="default"
      pending={joiningId !== null}
      onConfirm={() => {
        if (!selected) {
          setError("Choose a dgroup leader.");
          return;
        }
        void assign(selected.meeting);
      }}
    >
      <div className="flex flex-col gap-3 text-foreground">
        {branchFilter}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <AsyncSelect
              key={branchId}
              inputId={`assign-dgroup-${member.id}`}
              instanceId={`assign-dgroup-${member.id}`}
              aria-label="Search dgroup leaders"
              aria-invalid={error ? true : undefined}
              placeholder="Search a dgroup leader"
              value={selected}
              isDisabled={joiningId !== null}
              isClearable
              cacheOptions={false}
              filterOption={null}
              loadOptions={loadOptions}
              styles={leaderSelectStyles(error !== null)}
              components={{ DropdownIndicator: LeaderSearchIndicator }}
              loadingMessage={() => "Searching..."}
              noOptionsMessage={({ inputValue }) =>
                inputValue.trim()
                  ? "No dgroup leaders match this search."
                  : "Type to search a dgroup leader."
              }
              onChange={(option) => {
                setSelected(option);
                setError(null);
              }}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            disabled={joiningId !== null}
            onClick={() => setBrowseOpen(true)}
          >
            See All
          </Button>
        </div>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <LeaderDirectoryDialog
          open={browseOpen}
          initialId={selected?.value ?? null}
          branchId={branchId}
          branchFilter={branchFilter}
          excludeMeetingId={excludeMeetingId}
          onOpenChange={setBrowseOpen}
          onSelect={(meeting) => {
            setSelected(toLeaderOption(meeting));
            setError(null);
          }}
        />
      </div>
    </Modal>
  );
}

function BranchFilter({
  branches,
  value,
  disabled,
  onChange,
}: {
  branches: ChurchBranch[];
  value: string;
  disabled: boolean;
  onChange: (branchId: string) => void;
}) {
  const items = [
    { value: ALL_BRANCHES, label: "All branches" },
    ...branches.map((item) => ({ value: item.id, label: item.branch })),
  ];
  return (
    <Select
      items={items}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (next && next !== value) {
          onChange(next);
        }
      }}
    >
      <SelectTrigger className="w-full" aria-label="Filter by church branch">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function LeaderDirectoryDialog({
  open,
  initialId,
  branchId,
  branchFilter,
  excludeMeetingId,
  onOpenChange,
  onSelect,
}: {
  open: boolean;
  initialId: string | null;
  branchId: string;
  branchFilter: React.ReactNode;
  excludeMeetingId?: string;
  onOpenChange: (open: boolean) => void;
  onSelect: (meeting: LeaderMeetingHit) => void;
}) {
  const [meetings, setMeetings] = React.useState<LeaderMeetingHit[]>([]);
  const [query, setQuery] = React.useState("");
  const [pickedId, setPickedId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setQuery("");
    }
  }, [open]);

  React.useEffect(() => {
    if (open) {
      setPickedId(initialId);
    }
  }, [open, initialId]);

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const controller = new AbortController();
    setError(null);
    setLoading(true);
    void fetchAllLeaderMeetings(branchId, controller.signal)
      .then((rows) => {
        if (controller.signal.aborted) {
          return;
        }
        setMeetings(rows);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setMeetings([]);
        setError(
          err instanceof Error ? err.message : "Could not load dgroup leaders.",
        );
        setLoading(false);
      });
    return () => controller.abort();
  }, [open, branchId]);

  const listed = React.useMemo(
    () =>
      excludeMeetingId
        ? meetings.filter((item) => item.id !== excludeMeetingId)
        : meetings,
    [excludeMeetingId, meetings],
  );

  const visible = React.useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) {
      return listed;
    }
    return listed.filter((meeting) =>
      leaderMeetingLabel(meeting).toLowerCase().includes(text),
    );
  }, [listed, query]);

  const picked = listed.find((meeting) => meeting.id === pickedId) ?? null;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      icon={<UsersIcon />}
      title="Dgroup leaders"
      description="Choose a leader. Select adds them to the assign field."
      confirmLabel="Select"
      confirmVariant="default"
      size="lg"
      onConfirm={() => {
        if (loading) {
          setError("Leaders are still loading.");
          return;
        }
        if (!picked) {
          setError("Choose a dgroup leader.");
          return;
        }
        onSelect(picked);
        onOpenChange(false);
      }}
    >
      <div className="flex flex-col gap-3 text-foreground">
        {branchFilter}
        <Input
          value={query}
          placeholder="Search dgroup leaders"
          aria-label="Filter dgroup leaders"
          disabled={loading}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div
          role="listbox"
          aria-label="Dgroup leaders"
          className="flex max-h-[32rem] flex-col gap-1 overflow-y-auto"
        >
          {loading ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">
              Loading leaders...
            </p>
          ) : error && listed.length === 0 ? null : visible.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">
              {listed.length === 0
                ? branchId === ALL_BRANCHES
                  ? "No dgroup leaders yet."
                  : "No dgroup leaders in this branch."
                : "No dgroup leaders match this search."}
            </p>
          ) : (
            visible.map((meeting) => {
              const isPicked = meeting.id === pickedId;
              return (
                <button
                  key={meeting.id}
                  type="button"
                  role="option"
                  aria-selected={isPicked}
                  className={cn(
                    "rounded-md px-3 py-2 text-left text-sm text-foreground",
                    isPicked ? "bg-muted" : "hover:bg-muted/60",
                  )}
                  onClick={() => {
                    setPickedId(meeting.id);
                    setError(null);
                  }}
                >
                  {leaderMeetingLabel(meeting)}
                </button>
              );
            })
          )}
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

export async function moveMemberToMeeting(
  sourceMeetingId: string,
  memberId: string,
  targetMeetingId: string,
): Promise<void> {
  const response = await fetch(
    `/api/dgroup/meetings/${encodeURIComponent(sourceMeetingId)}/members/${encodeURIComponent(memberId)}`,
    {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ meetingId: targetMeetingId }),
    },
  );
  if (!response.ok) {
    throw new Error(await readError(response, "Could not change this dgroup."));
  }
}

export async function assignMemberToMeeting(
  memberId: string,
  meetingId: string,
): Promise<void> {
  const response = await fetch(
    `/api/dgroup/meetings/${encodeURIComponent(meetingId)}/members`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ memberId }),
    },
  );
  if (!response.ok) {
    throw new Error(await readError(response, "Could not assign this dgroup."));
  }
}

export async function requestPendingDgroup(
  memberId: string,
  meetingId: string,
): Promise<void> {
  const response = await fetch(
    `/api/dgroup/meetings/${encodeURIComponent(meetingId)}/pending-requests`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ memberId }),
    },
  );
  if (!response.ok) {
    throw new Error(await readError(response, "Could not assign this dgroup."));
  }
}

function leaderSelectStyles(
  invalid: boolean,
): StylesConfig<LeaderOption, false> {
  return {
    control: (base, state) => ({
      ...base,
      minHeight: "2rem",
      height: "2rem",
      borderRadius: "var(--radius-md)",
      backgroundColor: "var(--card)",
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
      fontSize: "0.875rem",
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
    }),
    placeholder: (base) => ({
      ...base,
      color: "var(--muted-foreground)",
    }),
    singleValue: (base) => ({
      ...base,
      color: "var(--foreground)",
    }),
    menu: (base) => ({
      ...base,
      zIndex: 60,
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

function LeaderSearchIndicator(
  props: DropdownIndicatorProps<LeaderOption, false>,
) {
  return (
    <selectComponents.DropdownIndicator {...props}>
      <SearchIcon className="size-4" />
    </selectComponents.DropdownIndicator>
  );
}

function toLeaderOption(meeting: LeaderMeetingHit): LeaderOption {
  return {
    value: meeting.id,
    label: leaderMeetingLabel(meeting),
    meeting,
  };
}

async function fetchBranches(signal: AbortSignal): Promise<ChurchBranch[]> {
  const response = await fetch("/api/church-branches", { signal });
  if (!response.ok) {
    throw new Error(
      await readError(response, "Could not load church branches."),
    );
  }
  return (await response.json()) as ChurchBranch[];
}

async function fetchAllLeaderMeetings(
  branchId: string,
  signal: AbortSignal,
): Promise<LeaderMeetingHit[]> {
  const query =
    branchId === ALL_BRANCHES ? "" : `?${new URLSearchParams({ branchId })}`;
  const response = await fetch(`/api/dgroup/leader-directory${query}`, {
    signal,
  });
  if (!response.ok) {
    throw new Error(
      await readError(response, "Could not load dgroup leaders."),
    );
  }
  return parseLeaderMeetings(await response.json());
}

async function fetchLeaderOptions(
  text: string,
  branchId: string,
): Promise<LeaderOption[]> {
  const query = new URLSearchParams({ search: text });
  if (branchId !== ALL_BRANCHES) {
    query.set("branchId", branchId);
  }
  const response = await fetch(`/api/dgroup/leader-meetings?${query}`);
  if (!response.ok) {
    throw new Error(
      await readError(response, "Could not search dgroup leaders."),
    );
  }
  return parseLeaderMeetings(await response.json()).map(toLeaderOption);
}

function leaderMeetingLabel(meeting: LeaderMeetingHit): string {
  const leader = `${meeting.leaderFirstName} ${meeting.leaderLastName}`.trim();
  const days = meeting.days.map(labelize).filter(Boolean).join(", ");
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

function parseLeaderMeetings(value: unknown): LeaderMeetingHit[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item) => {
    const meeting = parseLeaderMeeting(item);
    return meeting ? [meeting] : [];
  });
}

function parseLeaderMeeting(value: unknown): LeaderMeetingHit | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  const leader = record.leader;
  if (
    typeof record.id !== "string" ||
    typeof record.name !== "string" ||
    typeof record.time !== "string" ||
    !leader ||
    typeof leader !== "object"
  ) {
    return null;
  }
  const person = leader as Record<string, unknown>;
  if (
    typeof person.firstName !== "string" ||
    typeof person.lastName !== "string"
  ) {
    return null;
  }
  return {
    id: record.id,
    name: record.name,
    time: record.time,
    days: Array.isArray(record.days)
      ? record.days.filter((day): day is string => typeof day === "string")
      : [],
    leaderFirstName: person.firstName,
    leaderLastName: person.lastName,
  };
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
