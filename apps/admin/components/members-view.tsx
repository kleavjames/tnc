"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LibraryBigIcon,
  LinkIcon,
  MoreHorizontalIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@repo/ui/components/avatar";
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
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
  LIFE_STAGES,
  type LifeStage,
  lifeStageLabel,
} from "@repo/ui/lib/life-stage";
import { Modal } from "@repo/ui/modal";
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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { ChoiceGroup } from "@repo/ui/choice-group";
import {
  AssignDgroupDialog,
  assignMemberToMeeting,
} from "./assign-dgroup-dialog";
import { CreateAccountDialog } from "./create-account-dialog";
import { CreateMemberDialog } from "./create-member-dialog";
import { useCanWrite } from "./write-access";
import { type AccessRole, canManageAccounts } from "../lib/accounts";
import type { ChurchBranch } from "../lib/church-branches";
import { memberAvatarTone, memberInitials } from "../lib/member-avatar";
import { branchLabel, memberName } from "../lib/member-display";
import type { Member } from "../lib/members";
import { reportLinkMessage } from "../lib/report-link-message";
import { useListSearchQuery } from "../lib/use-list-search-query";
import { Separator } from "@repo/ui/components/separator";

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

const LIFE_STAGE_OPTIONS: readonly {
  value: LifeStage | typeof ALL;
  label: string;
}[] = [{ value: ALL, label: "All" }, ...LIFE_STAGES];

const MEMBERSHIP_TYPES = [
  { value: ALL, label: "All" },
  { value: "member", label: "Members" },
  { value: "dgroup", label: "Dgroup" },
] as const;

const PAGE_SIZES = [25, 50, 75, 100] as const;
const NAME_COLUMN = "16rem";

type PageSize = (typeof PAGE_SIZES)[number];

export function MembersView({
  members,
  pendingCount,
  churchBranches: directoryBranches,
  viewerRole,
}: {
  members: Member[];
  pendingCount: number;
  churchBranches: ChurchBranch[];
  viewerRole: AccessRole;
}) {
  const canWrite = useCanWrite();
  const [query, setQuery] = useListSearchQuery();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [branchId, setBranchId] = React.useState(ALL);
  const [gender, setGender] =
    React.useState<(typeof GENDERS)[number]["value"]>(ALL);
  const [dgroupLeader, setDgroupLeader] =
    React.useState<(typeof DGROUP_LEADERS)[number]["value"]>(ALL);
  const [civilStatus, setCivilStatus] =
    React.useState<(typeof CIVIL_STATUSES)[number]["value"]>(ALL);
  const [lifeStage, setLifeStage] = React.useState<LifeStage | typeof ALL>(ALL);
  const [membership, setMembership] =
    React.useState<(typeof MEMBERSHIP_TYPES)[number]["value"]>(ALL);
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState<PageSize>(25);
  const [reportLinks, setReportLinks] = React.useState<
    Record<string, { url: string | null; active: boolean }>
  >({});
  const branches = churchBranches(members);
  const filters = {
    branchId,
    gender,
    dgroupLeader,
    civilStatus,
    lifeStage,
    membership,
  };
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
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8 bg-background">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
            Church directory
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Members</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {canWrite ? (
            <Button
              type="button"
              size="lg"
              className="shrink-0"
              variant="outline"
              onClick={() => setCreateOpen(true)}
            >
              Create member
            </Button>
          ) : null}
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
      </div>

      {canWrite ? (
        <CreateMemberDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          branches={directoryBranches}
        />
      ) : null}

      {members.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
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
            <FilterGroup
              id="member-life-stage"
              label="Life stage"
              value={lifeStage}
              options={LIFE_STAGE_OPTIONS}
              onChange={(value) => {
                setLifeStage(value);
                setPage(1);
              }}
            />
          </CardContent>
        </Card>
      ) : null}

      {members.length === 0 ? (
        <p className="rounded-md border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No people in the directory yet.
        </p>
      ) : (
        <div className="min-w-0 overflow-hidden rounded-md border bg-card">
          <Table className="border-separate border-spacing-0">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead
                  colSpan={7}
                  className="h-auto border-b bg-primary/15 py-2"
                >
                  <div className="relative">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value);
                        setPage(1);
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
                  style={lockedColumn(NAME_COLUMN)}
                  className="sticky left-0 z-20 border-r border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)]"
                >
                  Name
                </TableHead>
                <TableHead className="min-w-40 border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Dgroup
                </TableHead>
                <TableHead className="min-w-36 border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Life stage
                </TableHead>
                <TableHead className="min-w-52 border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  GLC
                </TableHead>
                <TableHead className="min-w-36 border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Membership ID
                </TableHead>
                <TableHead className="min-w-32 border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Mobile
                </TableHead>
                <TableHead className="min-w-20 border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="[&_tr:last-child_td]:border-b-0">
              {pageMembers.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={7}
                    className="bg-card py-8 text-center text-sm text-muted-foreground"
                  >
                    {emptyMembersMessage(query, filtersActive)}
                  </TableCell>
                </TableRow>
              ) : (
                pageMembers.map((member) => (
                  <MemberRow
                    key={member.id}
                    member={member}
                    viewerRole={viewerRole}
                    reportUrl={reportLinks[member.id]?.url ?? null}
                    reportLinkActive={
                      reportLinks[member.id]?.active ?? member.reportLinkActive
                    }
                    onReportLinkChange={(next) => {
                      setReportLinks((current) => ({
                        ...current,
                        [member.id]: next,
                      }));
                    }}
                  />
                ))
              )}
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

function MemberRow({
  member,
  viewerRole,
  reportUrl,
  reportLinkActive,
  onReportLinkChange,
}: {
  member: Member;
  viewerRole: AccessRole;
  reportUrl: string | null;
  reportLinkActive: boolean;
  onReportLinkChange: (next: { url: string | null; active: boolean }) => void;
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [assignOpen, setAssignOpen] = React.useState(false);
  const canAssignDgroup =
    canWrite && !member.isDgroupLeader && !member.dgroupMeeting;

  return (
    <TableRow
      className="group cursor-pointer hover:bg-transparent"
      onClick={() => {
        if (window.getSelection()?.toString()) {
          return;
        }
        router.push(`/members/${member.id}`);
      }}
    >
      <TableCell
        style={lockedColumn(NAME_COLUMN)}
        className="sticky left-0 z-10 border-r border-b bg-card whitespace-normal shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)] group-hover:bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))]"
      >
        <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <Avatar>
            <AvatarFallback className={memberAvatarTone(member.id)}>
              {memberInitials(member)}
            </AvatarFallback>
          </Avatar>
          <span className="min-w-0 font-semibold">{memberName(member)}</span>
        </div>
      </TableCell>
      <TableCell className="min-w-40 border-b bg-card group-hover:bg-muted/50">
        {dgroupStatus(member, canWrite ? () => setAssignOpen(true) : null)}
      </TableCell>
      <TableCell className="min-w-36 border-b bg-card group-hover:bg-muted/50">
        {lifeStageLabel(member.lifeStage)}
      </TableCell>
      <TableCell
        className="min-w-52 border-b bg-card group-hover:bg-muted/50"
        onClick={(event) => event.stopPropagation()}
      >
        <GlcCell member={member} />
      </TableCell>
      <TableCell className="min-w-36 border-b bg-card font-medium group-hover:bg-muted/50">
        {member.membershipId ?? "—"}
      </TableCell>
      <TableCell className="min-w-32 border-b bg-card group-hover:bg-muted/50">
        {member.mobileNumber}
      </TableCell>
      <TableCell
        className="border-b bg-card group-hover:bg-muted/50"
        onClick={(event) => event.stopPropagation()}
      >
        <MemberActions
          member={member}
          viewerRole={viewerRole}
          assignOpen={canAssignDgroup ? assignOpen : false}
          onAssignOpenChange={setAssignOpen}
          reportUrl={reportUrl}
          reportLinkActive={reportLinkActive}
          onReportLinkChange={onReportLinkChange}
        />
      </TableCell>
    </TableRow>
  );
}

function MemberActions({
  member,
  viewerRole,
  assignOpen,
  onAssignOpenChange,
  reportUrl,
  reportLinkActive,
  onReportLinkChange,
}: {
  member: Member;
  viewerRole: AccessRole;
  assignOpen: boolean;
  onAssignOpenChange: (open: boolean) => void;
  reportUrl: string | null;
  reportLinkActive: boolean;
  onReportLinkChange: (next: { url: string | null; active: boolean }) => void;
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [linkOpen, setLinkOpen] = React.useState(false);
  const [generatedUrl, setGeneratedUrl] = React.useState<string | null>(null);
  const [linkBusy, setLinkBusy] = React.useState<"generate" | "revoke" | null>(
    null,
  );
  const copyUrl = generatedUrl ?? reportUrl;
  const copyMessage = copyUrl
    ? reportLinkMessage(member.firstName, copyUrl)
    : null;
  const name = memberName(member);
  const canAssignDgroup =
    canWrite && !member.isDgroupLeader && !member.dgroupMeeting;
  const [accountOpen, setAccountOpen] = React.useState(false);
  const accountMembershipId =
    canWrite && canManageAccounts(viewerRole) && !member.account
      ? member.membershipId
      : null;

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

  async function generateReportLink() {
    setLinkBusy("generate");
    try {
      const response = await fetch(
        `/api/reports/leaders/${encodeURIComponent(member.id)}/link`,
        { method: "POST" },
      );
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not generate a link."),
        );
      }
      const body = (await response.json()) as {
        url?: unknown;
        expiresAt?: unknown;
      };
      if (typeof body.url !== "string" || typeof body.expiresAt !== "string") {
        throw new Error("Could not generate a link.");
      }
      onReportLinkChange({ url: body.url, active: true });
      setGeneratedUrl(body.url);
      setLinkOpen(true);
      toast.success("Report link generated. Copy it now; it is shown once.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not generate a link.",
      );
    } finally {
      setLinkBusy(null);
    }
  }

  async function copyReportLink() {
    if (!copyMessage) {
      return;
    }
    try {
      await navigator.clipboard.writeText(copyMessage);
      toast.success("Message copied.");
    } catch {
      toast.error("Could not copy the message.");
    }
  }

  async function revokeReportLink() {
    setLinkBusy("revoke");
    try {
      const response = await fetch(
        `/api/reports/leaders/${encodeURIComponent(member.id)}/link`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        throw new Error(
          await readError(response, "Could not revoke the link."),
        );
      }
      onReportLinkChange({ url: null, active: false });
      setGeneratedUrl(null);
      setLinkOpen(false);
      toast.success("Report link revoked.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not revoke the link.",
      );
    } finally {
      setLinkBusy(null);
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
      <Modal
        open={linkOpen}
        onOpenChange={setLinkOpen}
        icon={<LinkIcon />}
        title="Report link"
        description="Copy this message now. The link is shown once."
        cancelLabel="Close"
        confirmLabel="Copy"
        confirmVariant="default"
        confirmDisabled={!copyMessage}
        onConfirm={() => void copyReportLink()}
      >
        {copyMessage ? (
          <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm wrap-anywhere whitespace-pre-line text-foreground">
            {copyMessage}
          </p>
        ) : null}
      </Modal>
      {canAssignDgroup ? (
        <AssignDgroupDialog
          member={member}
          open={assignOpen}
          onOpenChange={onAssignOpenChange}
          onAssign={(meeting) => assignMemberToMeeting(member.id, meeting.id)}
        />
      ) : null}
      {accountMembershipId ? (
        <CreateAccountDialog
          open={accountOpen}
          onOpenChange={setAccountOpen}
          memberId={member.id}
          memberName={name}
          membershipId={accountMembershipId}
          viewerRole={viewerRole}
        />
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
          <MoreHorizontalIcon />
          <span className="sr-only">Open actions for {name}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          <DropdownMenuGroup>
            {canWrite ? (
              <DropdownMenuItem
                onClick={() => router.push(`/members/${member.id}?edit=1`)}
              >
                Edit
              </DropdownMenuItem>
            ) : null}
            {canAssignDgroup ? (
              <DropdownMenuItem onClick={() => onAssignOpenChange(true)}>
                Assign dgroup
              </DropdownMenuItem>
            ) : null}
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
            {member.isDgroupLeader ? (
              <>
                <DropdownMenuItem
                  onClick={() => router.push(`/report/${member.id}`)}
                >
                  Open report
                </DropdownMenuItem>
                {canWrite ? (
                  <DropdownMenuItem
                    disabled={linkBusy !== null}
                    onClick={() => void generateReportLink()}
                  >
                    {reportLinkActive ? "Generate new link" : "Generate link"}
                  </DropdownMenuItem>
                ) : null}
                {copyMessage ? (
                  <DropdownMenuItem onClick={() => void copyReportLink()}>
                    Copy link
                  </DropdownMenuItem>
                ) : null}
                {canWrite && reportLinkActive ? (
                  <DropdownMenuItem
                    disabled={linkBusy !== null}
                    onClick={() => void revokeReportLink()}
                  >
                    Revoke link
                  </DropdownMenuItem>
                ) : null}
              </>
            ) : null}

            {accountMembershipId ? (
              <>
                <Separator className="my-1" />

                <DropdownMenuItem onClick={() => setAccountOpen(true)}>
                  Create account
                </DropdownMenuItem>
              </>
            ) : null}
            {canWrite ? (
              <>
                <Separator className="my-1" />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setConfirmOpen(true)}
                >
                  Delete
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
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
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value}
        items={options}
        onValueChange={(next) => {
          if (next !== null) {
            onChange(next);
          }
        }}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}

function dgroupStatus(
  member: Member,
  onAssign: (() => void) | null,
): React.ReactNode {
  if (member.isDgroupLeader) {
    return memberName(member);
  }
  if (member.dgroupMeeting) {
    return memberName(member.dgroupMeeting.leader);
  }
  if (!onAssign) {
    return "—";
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

function GlcCell({ member }: { member: Member }) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [starting, setStarting] = React.useState(false);
  const name = memberName(member);

  function onOpenChange(open: boolean) {
    if (starting) {
      return;
    }
    setConfirmOpen(open);
  }

  async function start() {
    setStarting(true);
    try {
      const response = await fetch(
        `/api/glc/members/${encodeURIComponent(member.id)}/progress`,
        { method: "POST" },
      );
      if (!response.ok) {
        throw new Error("Could not start GLC.");
      }
      toast.success("GLC started.");
      setConfirmOpen(false);
      router.refresh();
    } catch {
      toast.error("Could not start GLC.");
    } finally {
      setStarting(false);
    }
  }

  if (member.membershipType === "dgroup") {
    return "—";
  }
  if (member.glc?.completed) {
    return "Completed";
  }
  if (member.glc) {
    return `GLC ${member.glc.level} · Book ${member.glc.book} · Session ${member.glc.session}`;
  }
  if (!canWrite) {
    return "—";
  }
  return (
    <>
      <Modal
        open={confirmOpen}
        onOpenChange={onOpenChange}
        icon={<LibraryBigIcon />}
        title="Start GLC"
        description="Confirm enrollment in GLC."
        confirmLabel={starting ? "Starting..." : "Start GLC"}
        confirmVariant="default"
        pending={starting}
        onConfirm={() => void start()}
      >
        <p>
          Enroll <span className="font-semibold text-foreground">“{name}”</span>{" "}
          in GLC? They will start at the first session.
        </p>
      </Modal>
      <Button
        variant="outline"
        size="sm"
        disabled={starting}
        onClick={() => setConfirmOpen(true)}
      >
        Start GLC
      </Button>
    </>
  );
}

function lockedColumn(width: string): React.CSSProperties {
  return { width, minWidth: width, maxWidth: width };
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
  lifeStage: LifeStage | typeof ALL;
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
    if (filters.lifeStage !== ALL && member.lifeStage !== filters.lifeStage) {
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

function emptyMembersMessage(query: string, filtersActive: boolean): string {
  if (query.trim() && !filtersActive) {
    return "No members match this search.";
  }
  return "No members match these filters.";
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
