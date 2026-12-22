"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { UserPlusIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@repo/ui/components/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { Modal } from "@repo/ui/modal";
import {
  ACCESS_ROLE_DESCRIPTIONS,
  type AccessRole,
  accessRoleLabel,
  assignableRoles,
  isAccessRole,
} from "../lib/accounts";

export function CreateAccountDialog({
  open,
  onOpenChange,
  memberId,
  memberName,
  membershipId,
  viewerRole,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberId: string;
  memberName: string;
  membershipId: string;
  viewerRole: AccessRole;
}) {
  const router = useRouter();
  const [step, setStep] = React.useState<"role" | "confirm">("role");
  const [role, setRole] = React.useState<AccessRole | null>(null);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const roleItems = assignableRoles(viewerRole);

  function changeOpen(next: boolean) {
    onOpenChange(next);
    if (!next) {
      setStep("role");
      setRole(null);
      setError(null);
    }
  }

  async function create() {
    if (!role) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/accounts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ memberId, role }),
      });
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      toast.success(`Account created for ${memberName}.`);
      changeOpen(false);
      router.refresh();
    } catch {
      setError("Could not create the account. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (step === "role") {
    return (
      <Modal
        open={open}
        onOpenChange={changeOpen}
        icon={<UserPlusIcon />}
        title="Create account"
        description={`Choose an access role for ${memberName}.`}
        confirmLabel="Continue"
        confirmVariant="default"
        confirmDisabled={!role}
        onConfirm={() => setStep("confirm")}
      >
        <Field>
          <FieldLabel htmlFor="account-role">Access role</FieldLabel>
          <Select
            items={roleItems}
            value={role}
            onValueChange={(value) => {
              if (isAccessRole(value)) {
                setRole(value);
              }
            }}
          >
            <SelectTrigger id="account-role" className="w-full">
              <SelectValue placeholder="Select an access role" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {roleItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    <span className="flex flex-col items-start">
                      <span>{item.label}</span>
                      <span className="text-xs whitespace-normal text-muted-foreground">
                        {ACCESS_ROLE_DESCRIPTIONS[item.value]}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {role ? (
            <FieldDescription>{ACCESS_ROLE_DESCRIPTIONS[role]}</FieldDescription>
          ) : null}
        </Field>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onOpenChange={changeOpen}
      icon={<UserPlusIcon />}
      title="Confirm account"
      description="They can sign in to the admin right away."
      confirmLabel={pending ? "Creating..." : "Create account"}
      confirmVariant="default"
      pending={pending}
      onConfirm={() => void create()}
    >
      <p>
        Create an account for{" "}
        <span className="font-semibold text-foreground">{memberName}</span> as{" "}
        <span className="font-semibold text-foreground">
          {role ? accessRoleLabel(role) : ""}
        </span>
        ?
      </p>
      <p>
        The username and password will both be{" "}
        <span className="font-semibold text-foreground">{membershipId}</span>.
        They can change these in Settings.
      </p>
      {error ? <p className="text-destructive">{error}</p> : null}
    </Modal>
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
  return "Could not create the account. Please try again.";
}
