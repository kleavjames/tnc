"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@repo/ui/components/button";
import { toast } from "sonner";
import type { MembershipType } from "@/lib/members";
import { useCanWrite } from "./write-access";

export function MemberOfficialStatus({
  memberId,
  membershipId,
  membershipType,
}: {
  memberId: string;
  membershipId: string | null;
  membershipType: MembershipType;
}) {
  const canWrite = useCanWrite();
  if (membershipId) {
    return <p className="text-muted-foreground">{membershipId}</p>;
  }
  if (membershipType === "dgroup") {
    return canWrite ? <BecomeOfficialMemberButton memberId={memberId} /> : null;
  }
  return <p className="text-muted-foreground">Pending registration</p>;
}

function BecomeOfficialMemberButton({ memberId }: { memberId: string }) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function promote() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/members/${encodeURIComponent(memberId)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ membershipType: "member" }),
        },
      );
      if (!response.ok) {
        throw new Error(await readError(response));
      }
      toast.success("This person is now an official member.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update this membership.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        size="sm"
        disabled={saving}
        onClick={() => void promote()}
      >
        Make official member
      </Button>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

async function readError(response: Response): Promise<string> {
  let detail = "Could not update this membership.";
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === "string") {
      detail = body.message;
    } else if (Array.isArray(body.message)) {
      detail = body.message.join(", ");
    }
  } catch {
    // status line only
  }
  return detail;
}
