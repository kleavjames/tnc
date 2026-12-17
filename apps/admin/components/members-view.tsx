"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MoreHorizontalIcon,
  SearchIcon,
  Trash2Icon,
  UserPlusIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@repo/ui/components/input-group";
import { Modal } from "@repo/ui/modal";
import {
  AsyncSelect,
  components as selectComponents,
  type DropdownIndicatorProps,
  type StylesConfig,
} from "@repo/ui/components/react-select";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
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
import { branchLabel, labelize, memberName } from "../lib/member-display";
import type { Member } from "../lib/members";

const ALL = "all";

const GENDERS = [
  { value: ALL, label: "All" },
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
] as const;

const DGROUP_LEADERS = [
  { value: ALL, label: "All" },
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

const CIVIL_STATUSES = [
  { value: ALL, label: "All" },
  { value: "single", label: "Single" },
  { value: "married", label: "Married" },
  { value: "widowed", label: "Widowed" },
  { value: "separated", label: "Separated" },
] as const;

const MEMBERSHIP_TYPES = [
  { value: ALL, label: "All" },
  { value: "member", label: "Members" },
  { value: "dgroup", label: "Dgroup" },
] as const;

const PAGE_SIZES = [25, 50, 75, 100] as const;

type PageSize = (typeof PAGE_SIZES)[number];

export function MembersView({
  members,
  pendingCount,
}: {
  members: Member[];
  pendingCount: number;
}) {
  const [query, setQuery] = React.useState("");
  const [branchId, setBranchId] = React.useState(ALL);
  const [gender, setGender] =
    React.useState<(typeof GENDERS)[number]["value"]>(ALL);
  const [dgroupLeader, setDgroupLeader] =
    React.useState<(typeof DGROUP_LEADERS)[number]["value"]>(ALL);
  const [civilStatus, setCivilStatus] =
    React.useState<(typeof CIVIL_STATUSES)[number]["value"]>(ALL);
  const [membership, setMembership] =
    React.useState<(typeof MEMBERSHIP_TYPES)[number]["value"]>(ALL);
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState<PageSize>(25);
  const branches = churchBranches(members);
  const filters = { branchId, gender, dgroupLeader, civilStatus, membership };
  const visibleMembers = filterMembers(members, query, filters);
  const filtersActive = Object.values(filters).some((value) => value !== ALL);
  const pageCount = Math.max(1, Math.ceil(visibleMembers.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * pageSize;
  const pageMembers = visibleMembers.slice(pageStart, pageStart + pageSize);

  function showPage(nextPage: number) {
    setPage(Math.min(Math.max(nextPage, 1), pageCount));
  }

  function changePageSize(nextSize: string) {
    const size = PAGE_SIZES.find((item) => String(item) === nextSize);
    if (!size) {
      return;
    }
    setPageSize(size);
    setPage(1);
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
            Church directory
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Members</h1>
        </div>
        <Button
          size="lg"
          className="shrink-0"
          nativeButton={false}
          render={<Link href="/members/pending" />}
        >
          Pending registrations
          {pendingCount > 0 ? (
            <Badge variant="secondary">{pendingCount}</Badge>
          ) : null}
        </Button>
      </div>

      {members.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div>
              <InputGroup className="w-full max-w-sm justify-self-start rounded-md sm:col-span-3">
                <InputGroupInput
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, mobile, or ID..."
                />
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
              </InputGroup>
            </div>
            <div className="flex flex-wrap gap-x-10 gap-y-4">
              <FilterGroup
                id="member-membership-type"
                label="Membership type"
                value={membership}
                options={MEMBERSHIP_TYPES}
                onChange={(value) => {
                  setMembership(value);
                  setPage(1);
                }}
              />
              {branches.length > 0 ? (
                <FilterGroup
                  id="member-branch"
                  label="Branch"
                  value={branchId}
                  options={[
                    { value: ALL, label: "All" },
                    ...branches.map((branch) => ({
                      value: branch.id,
                      label: branch.branch,
                    })),
                  ]}
                  onChange={(value) => {
                    setBranchId(value);
                    setPage(1);
                  }}
                />
              ) : null}
              <FilterGroup
                id="member-gender"
                label="Gender"
                value={gender}
                options={GENDERS}
                onChange={(value) => {
                  setGender(value);
                  setPage(1);
                }}
              />
              <FilterGroup
                id="member-dgroup-leader"
                label="Dgroup leader"
                value={dgroupLeader}
                options={DGROUP_LEADERS}
                onChange={(value) => {
                  setDgroupLeader(value);
                  setPage(1);
                }}
              />
              <FilterGroup
                id="member-civil-status"
                label="Civil status"
                value={civilStatus}
                options={CIVIL_STATUSES}
                onChange={(value) => {
                  setCivilStatus(value);
                  setPage(1);
                }}
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {visibleMembers.length === 0 ? (
        <p className="rounded-md border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          {emptyMembersMessage(members.length, query, filtersActive)}
        </p>
      ) : (
        <div className="min-w-0 overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-bold text-muted-foreground">
                  Name
                </TableHead>
                <TableHead className="font-bold text-muted-foreground">
                  DGroup
                </TableHead>
                <TableHead className="font-bold text-muted-foreground">
                  Membership ID
                </TableHead>
                <TableHead className="font-bold text-muted-foreground">
                  Mobile
                </TableHead>
                <TableHead className="font-bold text-muted-foreground">
                  Email
                </TableHead>
                <TableHead className="font-bold text-muted-foreground">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageMembers.map((member) => (
                <MemberRow key={member.id} member={member} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {visibleMembers.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Showing {pageStart + 1}–{pageStart + pageMembers.length} of{" "}
            {visibleMembers.length} members
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <p className="text-sm text-muted-foreground">Rows</p>
              <ChoiceGroup
                id="member-page-size"
                label="Rows per page"
                size="xs"
                value={String(pageSize)}
                options={PAGE_SIZES.map((size) => ({
                  value: String(size),
                  label: String(size),
                }))}
                onChange={changePageSize}
              />
            </div>
            <MembersPagination
              page={currentPage}
              pageCount={pageCount}
              onPageChange={showPage}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MemberRow({ member }: { member: Member }) {
  const router = useRouter();
  const [assignOpen, setAssignOpen] = React.useState(false);
  const canAssignDgroup = !member.isDgroupLeader && !member.dgroupMeeting;

  return (
    <TableRow
      className="group cursor-pointer"
      onClick={() => {
        if (window.getSelection()?.toString()) {
          return;
        }
        router.push(`/members/${member.id}`);
      }}
    >
      <TableCell>
        <span className="inline-flex flex-wrap items-center gap-2">
          {memberName(member)}
        </span>
      </TableCell>
      <TableCell>{dgroupStatus(member, () => setAssignOpen(true))}</TableCell>
      <TableCell className="font-medium">
        {member.membershipId ?? "—"}
      </TableCell>
      <TableCell>{member.mobileNumber}</TableCell>
      <TableCell>{member.email ?? "—"}</TableCell>
      <TableCell onClick={(event) => event.stopPropagation()}>
        <MemberActions
          member={member}
          assignOpen={canAssignDgroup ? assignOpen : false}
          onAssignOpenChange={setAssignOpen}
        />
      </TableCell>
    </TableRow>
  );
}

function MemberActions({
  member,
  assignOpen,
  onAssignOpenChange,
}: {
  member: Member;
  assignOpen: boolean;
  onAssignOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const name = memberName(member);
  const canAssignDgroup = !member.isDgroupLeader && !member.dgroupMeeting;

  function onOpenChange(open: boolean) {
    if (deleting) {
      return;
    }
    setConfirmOpen(open);
    if (!open) {
      setError(null);
    }
  }

  async function remove() {
    setDeleting(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/members/${encodeURIComponent(member.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        setError("Could not delete this member. Please try again.");
        return;
      }
      toast.success("Member deleted.");
      setConfirmOpen(false);
      router.refresh();
    } catch {
      setError("Could not delete this member. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Modal
        open={confirmOpen}
        onOpenChange={onOpenChange}
        icon={<Trash2Icon />}
        title="Delete member"
        description="This action cannot be undone."
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        pending={deleting}
        onConfirm={() => void remove()}
      >
        <p>
          You are about to permanently delete{" "}
          <span className="font-semibold text-foreground">“{name}”</span>. They
          will no longer be in the members database.
          {member.isDgroupLeader
            ? " Meetings they lead will be removed as well."
            : null}
        </p>
        {error ? <p className="text-destructive">{error}</p> : null}
      </Modal>
      {canAssignDgroup ? (
        <AssignDgroupDialog
          member={member}
          open={assignOpen}
          onOpenChange={onAssignOpenChange}
        />
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
          <MoreHorizontalIcon />
          <span className="sr-only">Open actions for {name}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          <DropdownMenuGroup>
            <DropdownMenuItem
              onClick={() => router.push(`/members/${member.id}?edit=1`)}
            >
              Edit
            </DropdownMenuItem>
            {canAssignDgroup ? (
              <DropdownMenuItem onClick={() => onAssignOpenChange(true)}>
                Assign dgroup
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setConfirmOpen(true)}
            >
              Delete
            </DropdownMenuItem>
            {member.membershipType === "dgroup" ? null : (
              <DropdownMenuItem
                onClick={() => router.push(`/members/${member.id}?tab=glc`)}
              >
                GLC progress
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              onClick={() => router.push(`/members/${member.id}?tab=dgroup`)}
            >
              DGroups
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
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

type LeaderOption = {
  value: string;
  label: string;
  meeting: LeaderMeetingHit;
};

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

function AssignDgroupDialog({
  member,
  open,
  onOpenChange,
}: {
  member: Member;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [joiningId, setJoiningId] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<LeaderOption | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const searchTimer = React.useRef<number | null>(null);
  const requestSeq = React.useRef(0);
  const pendingResolve = React.useRef<
    ((options: LeaderOption[]) => void) | null
  >(null);

  const loadOptions = React.useCallback((inputValue: string) => {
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
        void fetchLeaderOptions(text)
          .then((options) => {
            if (requestSeq.current !== seq) {
              resolve([]);
              return;
            }
            setError(null);
            resolve(options);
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
  }, []);

  React.useEffect(() => {
    return () => {
      if (searchTimer.current !== null) {
        window.clearTimeout(searchTimer.current);
      }
      pendingResolve.current?.([]);
    };
  }, []);

  function handleOpenChange(next: boolean) {
    if (joiningId) {
      return;
    }
    onOpenChange(next);
    if (!next) {
      setSelected(null);
      setError(null);
    }
  }

  async function assign(meeting: LeaderMeetingHit) {
    setJoiningId(meeting.id);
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
          await readError(response, "Could not assign this dgroup."),
        );
      }
      toast.success(`${memberName(member)} assigned to ${meeting.name}.`);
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

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      icon={<UserPlusIcon />}
      title="Assign dgroup"
      description={`Search a dgroup leader to assign ${memberName(member)}.`}
      confirmLabel={joiningId ? "Assigning..." : "Assign"}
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
        <AsyncSelect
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
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

function MembersPagination({
  page,
  pageCount,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <Pagination className="mx-0 w-auto justify-end">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#"
            aria-disabled={page === 1}
            className={
              page === 1 ? "pointer-events-none opacity-50" : undefined
            }
            onClick={(event) => {
              event.preventDefault();
              onPageChange(page - 1);
            }}
          />
        </PaginationItem>
        {pageList(page, pageCount).map((item, index) => (
          <PaginationItem
            key={item === "ellipsis" ? `ellipsis-${index}` : item}
          >
            {item === "ellipsis" ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink
                href="#"
                isActive={item === page}
                onClick={(event) => {
                  event.preventDefault();
                  onPageChange(item);
                }}
              >
                {item}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext
            href="#"
            aria-disabled={page === pageCount}
            className={
              page === pageCount ? "pointer-events-none opacity-50" : undefined
            }
            onClick={(event) => {
              event.preventDefault();
              onPageChange(page + 1);
            }}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

function pageList(page: number, pageCount: number): Array<number | "ellipsis"> {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const items: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pageCount - 1, page + 1);
  if (start > 2) {
    items.push("ellipsis");
  }
  for (let number = start; number <= end; number += 1) {
    items.push(number);
  }
  if (end < pageCount - 1) {
    items.push("ellipsis");
  }
  items.push(pageCount);
  return items;
}

function FilterGroup<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-sm font-medium">{label}</p>
      <ChoiceGroup
        id={id}
        label={label}
        value={value}
        options={options}
        onChange={onChange}
      />
    </div>
  );
}

function dgroupStatus(member: Member, onAssign: () => void): React.ReactNode {
  if (member.isDgroupLeader) {
    return (
      <span className="text-xs bg-primary text-white px-2 py-1 rounded-md">
        Leader
      </span>
    );
  }
  if (member.dgroupMeeting) {
    return (
      <span className="text-xs bg-foreground text-background px-2 py-1 rounded-md">
        Member
      </span>
    );
  }
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={(event) => {
        event.stopPropagation();
        onAssign();
      }}
    >
      Assign dgroup
    </Button>
  );
}

function churchBranches(members: Member[]): Member["branch"][] {
  const byId = new Map<string, Member["branch"]>();
  for (const member of members) {
    if (!byId.has(member.branch.id)) {
      byId.set(member.branch.id, member.branch);
    }
  }
  return [...byId.values()].sort((a, b) => a.branch.localeCompare(b.branch));
}

type MemberFilters = {
  branchId: string;
  gender: (typeof GENDERS)[number]["value"];
  dgroupLeader: (typeof DGROUP_LEADERS)[number]["value"];
  civilStatus: (typeof CIVIL_STATUSES)[number]["value"];
  membership: (typeof MEMBERSHIP_TYPES)[number]["value"];
};

function filterMembers(
  members: Member[],
  query: string,
  filters: MemberFilters,
): Member[] {
  const normalized = query.trim().toLowerCase();
  return members.filter((member) => {
    if (filters.branchId !== ALL && member.branch.id !== filters.branchId) {
      return false;
    }
    if (filters.gender !== ALL && member.gender !== filters.gender) {
      return false;
    }
    if (filters.dgroupLeader === "yes" && !member.isDgroupLeader) {
      return false;
    }
    if (filters.dgroupLeader === "no" && member.isDgroupLeader) {
      return false;
    }
    if (
      filters.civilStatus !== ALL &&
      member.civilStatus !== filters.civilStatus
    ) {
      return false;
    }
    if (
      filters.membership !== ALL &&
      member.membershipType !== filters.membership
    ) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    const branch = branchLabel(member.branch).toLowerCase();
    return (
      memberName(member).toLowerCase().includes(normalized) ||
      (member.membershipId ?? "").toLowerCase().includes(normalized) ||
      member.mobileNumber.toLowerCase().includes(normalized) ||
      (member.email ?? "").toLowerCase().includes(normalized) ||
      branch.includes(normalized)
    );
  });
}

function emptyMembersMessage(
  memberCount: number,
  query: string,
  filtersActive: boolean,
): string {
  if (memberCount === 0) {
    return "No people in the directory yet.";
  }
  if (query.trim() && !filtersActive) {
    return "No members match this search.";
  }
  return "No members match these filters.";
}

function toLeaderOption(meeting: LeaderMeetingHit): LeaderOption {
  return {
    value: meeting.id,
    label: leaderMeetingLabel(meeting),
    meeting,
  };
}

async function fetchLeaderOptions(text: string): Promise<LeaderOption[]> {
  const response = await fetch(
    `/api/dgroup/leader-meetings?search=${encodeURIComponent(text)}`,
  );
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
