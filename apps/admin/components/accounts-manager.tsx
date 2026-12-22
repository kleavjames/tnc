"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRoundIcon, MoreHorizontalIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { Input } from "@repo/ui/components/input";
import { Modal } from "@repo/ui/modal";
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
import {
  type AccessRole,
  type Account,
  accessRoleLabel,
  assignableRoles,
  isAccessRole,
} from "../lib/accounts";
import { useCanWrite } from "./write-access";

export function AccountsManager({
  accounts,
  viewerId,
  viewerRole,
}: {
  accounts: Account[];
  viewerId: string;
  viewerRole: AccessRole;
}) {
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Accounts</h2>
        <p className="text-sm text-muted-foreground">
          Create accounts from the Members page. Changing a role or password
          signs that account out.
        </p>
      </div>
      <div className="overflow-hidden rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Username</TableHead>
              <TableHead className="w-44">Access role</TableHead>
              <TableHead className="w-16">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.map((account) => (
              <AccountRow
                key={account.id}
                account={account}
                isSelf={account.id === viewerId}
                viewerRole={viewerRole}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function AccountRow({
  account,
  isSelf,
  viewerRole,
}: {
  account: Account;
  isSelf: boolean;
  viewerRole: AccessRole;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [resetOpen, setResetOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const name = account.member?.name ?? account.username;
  const canWrite = useCanWrite();
  const canManage =
    canWrite && (account.role !== "superadmin" || viewerRole === "superadmin");
  const roles = assignableRoles(viewerRole);
  const roleItems = roles.some((role) => role.value === account.role)
    ? roles
    : [{ value: account.role, label: accessRoleLabel(account.role) }, ...roles];

  async function send(
    method: "PATCH" | "DELETE",
    body: Record<string, unknown> | undefined,
    success: string,
  ): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/accounts/${encodeURIComponent(account.id)}`,
        {
          method,
          headers: body ? { "content-type": "application/json" } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        },
      );
      if (!response.ok) {
        const message = await readError(response);
        setError(message);
        toast.error(message);
        return false;
      }
      toast.success(success);
      router.refresh();
      return true;
    } catch {
      setError("Something went wrong. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <TableRow>
      <TableCell className="font-medium">
        {name}
        {isSelf ? (
          <span className="ml-2 text-xs text-muted-foreground">(you)</span>
        ) : null}
      </TableCell>
      <TableCell>{account.username}</TableCell>
      <TableCell>
        <Select
          items={roleItems}
          value={account.role}
          disabled={busy || isSelf || !canManage}
          onValueChange={(value) => {
            if (isAccessRole(value) && value !== account.role) {
              void send(
                "PATCH",
                { role: value },
                `${name} is now ${accessRoleLabel(value)}.`,
              );
            }
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {roleItems.map((role) => (
                <SelectItem key={role.value} value={role.value}>
                  {role.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        {canManage ? (
          <>
            <Modal
              open={resetOpen}
              onOpenChange={(open) => {
                setResetOpen(open);
                setError(null);
              }}
              icon={<KeyRoundIcon />}
              title="Reset password"
              description={`Set a new password for ${name}.`}
              confirmLabel={busy ? "Saving..." : "Reset password"}
              confirmVariant="default"
              pending={busy}
              confirmDisabled={password.length < 8}
              onConfirm={() =>
                void send("PATCH", { password }, "Password reset.").then(
                  (ok) => ok && setResetOpen(false),
                )
              }
            >
              <Input
                aria-label="New password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <p>
                {account.member?.membershipId
                  ? "Defaults to their membership ID. "
                  : ""}
                At least 8 characters.
              </p>
              {error ? <p className="text-destructive">{error}</p> : null}
            </Modal>
            <Modal
              open={deleteOpen}
              onOpenChange={(open) => {
                setDeleteOpen(open);
                setError(null);
              }}
              icon={<Trash2Icon />}
              title="Delete account"
              description="The member stays in the directory."
              confirmLabel={busy ? "Deleting..." : "Delete"}
              pending={busy}
              onConfirm={() =>
                void send("DELETE", undefined, "Account deleted.").then(
                  (ok) => ok && setDeleteOpen(false),
                )
              }
            >
              <p>
                <span className="font-semibold text-foreground">{name}</span>{" "}
                will no longer be able to sign in.
              </p>
              {error ? <p className="text-destructive">{error}</p> : null}
            </Modal>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon" />}
              >
                <MoreHorizontalIcon />
                <span className="sr-only">Open actions for {name}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-40">
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => {
                      setPassword(account.member?.membershipId ?? "");
                      setResetOpen(true);
                    }}
                  >
                    Reset password
                  </DropdownMenuItem>
                  {isSelf ? null : (
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setDeleteOpen(true)}
                    >
                      Delete
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : null}
      </TableCell>
    </TableRow>
  );
}

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === "string") {
      return body.message;
    }
  } catch {
    // status line only
  }
  return "Something went wrong. Please try again.";
}
