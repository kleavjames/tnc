"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { UserPlusIcon } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { ChoiceGroup } from "@repo/ui/choice-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@repo/ui/components/field";
import { Input } from "@repo/ui/components/input";
import { lifeStageLabel, previewLifeStage } from "@repo/ui/lib/life-stage";
import type { ChurchBranch } from "@/lib/church-branches";

const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
] as const;

const CIVIL_STATUSES = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married" },
  { value: "widowed", label: "Widowed" },
  { value: "separated", label: "Separated" },
] as const;

type Gender = (typeof GENDERS)[number]["value"];
type CivilStatus = (typeof CIVIL_STATUSES)[number]["value"];

type FormValues = {
  firstName: string;
  lastName: string;
  mobileNumber: string;
  email: string;
  messengerName: string;
  birthdate: string;
  gender: Gender | null;
  civilStatus: CivilStatus | null;
  branch: string | null;
};

type Errors = Record<string, string>;

const PERSON_FIELDS = [
  "firstName",
  "lastName",
  "mobileNumber",
  "email",
  "birthdate",
  "gender",
  "civilStatus",
  "branch",
] as const;

export type PendingMemberTarget = {
  meetingId: string;
  meetingName: string;
  branchId: string;
  firstName: string;
  endpoint: string;
};

export function CreateMemberDialog({
  open,
  onOpenChange,
  branches,
  pending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branches: ChurchBranch[];
  pending?: PendingMemberTarget;
}) {
  const router = useRouter();
  const [values, setValues] = React.useState<FormValues>(emptyForm);
  const [errors, setErrors] = React.useState<Errors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [createdName, setCreatedName] = React.useState<string | null>(null);
  const branchOptions = branches.map((item) => ({
    value: item.id,
    label: item.branch,
    disabled: pending ? item.id !== pending.branchId : undefined,
  }));

  React.useEffect(() => {
    if (open && pending) {
      setValues({
        ...emptyForm(),
        firstName: pending.firstName,
        branch: pending.branchId,
      });
    }
  }, [open, pending]);

  function handleOpenChange(next: boolean) {
    if (submitting) {
      return;
    }
    if (!next) {
      setValues(emptyForm());
      setErrors({});
      setSubmitError(null);
      setCreatedName(null);
    }
    onOpenChange(next);
  }

  function clearError(key: string) {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  const lifeStage = previewLifeStage(values.birthdate, values.civilStatus);

  function patch(partial: Partial<FormValues>) {
    setValues((current) => ({ ...current, ...partial }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !pending) return;
    const nextErrors = validate(values);
    setErrors(nextErrors);
    const errorId = firstErrorId(nextErrors);
    if (errorId) {
      document.getElementById(errorId)?.focus();
      return;
    }
    if (!values.gender || !values.civilStatus || !values.branch) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await fetch(pending.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          firstName: values.firstName,
          lastName: values.lastName,
          mobileNumber: values.mobileNumber,
          email: values.email,
          messengerName: values.messengerName,
          birthdate: values.birthdate,
          gender: values.gender,
          civilStatus: values.civilStatus,
          branchId: values.branch,
          dgroupMeetingId: pending.meetingId,
          isDgroupLeader: false,
        }),
      });
      if (!response.ok) {
        throw new Error(await readError(response));
      }
      setCreatedName(
        `${values.firstName.trim()} ${values.lastName.trim()}`.trim(),
      );
      router.refresh();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not create this member.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (submitting) {
          return;
        }
        handleOpenChange(next);
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden bg-background p-0 sm:max-w-3xl"
      >
        <DialogHeader className="flex-row items-center gap-4 rounded-t-xl bg-primary px-6 py-5 text-primary-foreground">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15 [&_svg]:size-5">
            <UserPlusIcon />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <DialogTitle className="text-lg font-semibold">
              {createdName ? "Member added: pending approval" : "Create member"}
            </DialogTitle>
            <DialogDescription className="text-primary-foreground/80">
              Add a new person to this dgroup. They will be saved as a pending
              registration until an admin approves them.
            </DialogDescription>
          </div>
        </DialogHeader>
        {createdName && pending ? (
          <>
            <div className="flex flex-col gap-3 px-6 py-6 text-sm text-foreground">
              <p>
                <span className="font-semibold">{createdName}</span> has been
                added to{" "}
                <span className="font-semibold">{pending.meetingName}</span>,
                but their account is still pending.
              </p>
              <p className="text-muted-foreground">
                They will appear under Pending registrations until an admin with
                access approves or rejects them. Once approved, they will
                automatically join this dgroup.
              </p>
            </div>
            <DialogFooter className="m-0 border-t-0 bg-background px-6 pt-0 pb-6">
              <Button type="button" onClick={() => handleOpenChange(false)}>
                Done
              </Button>
            </DialogFooter>
          </>
        ) : null}
        <form
          hidden={Boolean(createdName)}
          onSubmit={(event) => void onSubmit(event)}
        >
          <div className="flex max-h-[calc(100vh-14rem)] flex-col gap-8 overflow-y-auto px-6 py-6 text-foreground">
            {submitError ? (
              <p
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {submitError}
              </p>
            ) : null}
            <FieldGroup>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="create-firstName">First name</FieldLabel>
                  <Input
                    id="create-firstName"
                    name="firstName"
                    autoComplete="given-name"
                    value={values.firstName}
                    aria-invalid={Boolean(errors.firstName) || undefined}
                    disabled={submitting}
                    onChange={(event) => {
                      patch({ firstName: event.target.value });
                      clearError("firstName");
                    }}
                  />
                  <FieldError>{errors.firstName}</FieldError>
                </Field>
                <Field>
                  <FieldLabel htmlFor="create-lastName">Last name</FieldLabel>
                  <Input
                    id="create-lastName"
                    name="lastName"
                    autoComplete="family-name"
                    value={values.lastName}
                    aria-invalid={Boolean(errors.lastName) || undefined}
                    disabled={submitting}
                    onChange={(event) => {
                      patch({ lastName: event.target.value });
                      clearError("lastName");
                    }}
                  />
                  <FieldError>{errors.lastName}</FieldError>
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="create-mobileNumber">
                    Mobile number
                  </FieldLabel>
                  <Input
                    id="create-mobileNumber"
                    name="mobileNumber"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    value={values.mobileNumber}
                    aria-invalid={Boolean(errors.mobileNumber) || undefined}
                    disabled={submitting}
                    onChange={(event) => {
                      patch({ mobileNumber: event.target.value });
                      clearError("mobileNumber");
                    }}
                  />
                  <FieldError>{errors.mobileNumber}</FieldError>
                </Field>

                <Field>
                  <FieldLabel htmlFor="create-email">Email</FieldLabel>
                  <Input
                    id="create-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    value={values.email}
                    aria-invalid={Boolean(errors.email) || undefined}
                    disabled={submitting}
                    onChange={(event) => {
                      patch({ email: event.target.value });
                      clearError("email");
                    }}
                  />
                  <FieldDescription>Optional</FieldDescription>
                  <FieldError>{errors.email}</FieldError>
                </Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <Field>
                  <FieldLabel htmlFor="create-messengerName">
                    Messenger Name
                  </FieldLabel>
                  <Input
                    id="create-messengerName"
                    name="messengerName"
                    autoComplete="nickname"
                    value={values.messengerName}
                    disabled={submitting}
                    onChange={(event) =>
                      patch({ messengerName: event.target.value })
                    }
                  />
                  <FieldDescription>Optional</FieldDescription>
                </Field>

                <Field>
                  <FieldLabel htmlFor="create-birthdate">Birthdate</FieldLabel>
                  <Input
                    id="create-birthdate"
                    name="birthdate"
                    type="date"
                    autoComplete="bday"
                    max={todayIso()}
                    value={values.birthdate}
                    aria-invalid={Boolean(errors.birthdate) || undefined}
                    disabled={submitting}
                    onChange={(event) => {
                      patch({ birthdate: event.target.value });
                      clearError("birthdate");
                    }}
                  />
                  <FieldError>{errors.birthdate}</FieldError>
                </Field>

                <Field>
                  <FieldLabel>Gender</FieldLabel>
                  <ChoiceGroup
                    id="create-gender"
                    label="Gender"
                    value={values.gender}
                    options={GENDERS}
                    invalid={Boolean(errors.gender)}
                    onChange={(gender) => {
                      patch({ gender });
                      clearError("gender");
                    }}
                  />
                  <FieldError>{errors.gender}</FieldError>
                </Field>
              </div>

              <Field>
                <FieldLabel>Civil status</FieldLabel>
                <ChoiceGroup
                  id="create-civilStatus"
                  label="Civil status"
                  value={values.civilStatus}
                  options={CIVIL_STATUSES}
                  invalid={Boolean(errors.civilStatus)}
                  onChange={(civilStatus) => {
                    patch({ civilStatus });
                    clearError("civilStatus");
                  }}
                />
                {lifeStage ? (
                  <FieldDescription role="status">
                    Life stage:{" "}
                    <span className="font-medium text-foreground">
                      {lifeStageLabel(lifeStage)}
                    </span>
                  </FieldDescription>
                ) : null}
                <FieldError>{errors.civilStatus}</FieldError>
              </Field>

              <Field>
                <FieldLabel>Church branch</FieldLabel>
                <ChoiceGroup
                  id="create-branch"
                  label="Church branch"
                  value={values.branch}
                  options={branchOptions}
                  invalid={Boolean(errors.branch)}
                  onChange={(branch) => {
                    patch({ branch });
                    clearError("branch");
                  }}
                />
                {branchOptions.length === 0 ? (
                  <FieldError>No church branches are available yet.</FieldError>
                ) : null}
                <FieldError>{errors.branch}</FieldError>
              </Field>
            </FieldGroup>
          </div>
          <DialogFooter className="m-0 border-t-0 bg-background px-6 pt-0 pb-6">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create member"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function emptyForm(): FormValues {
  return {
    firstName: "",
    lastName: "",
    mobileNumber: "",
    email: "",
    messengerName: "",
    birthdate: "",
    gender: null,
    civilStatus: null,
    branch: null,
  };
}

function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function validate(values: FormValues): Errors {
  const errors: Errors = {};
  if (!values.firstName.trim()) errors.firstName = "Enter a first name.";
  if (!values.lastName.trim()) errors.lastName = "Enter a last name.";
  if (!values.mobileNumber.trim()) {
    errors.mobileNumber = "Enter a mobile number.";
  }
  if (
    values.email.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
  ) {
    errors.email = "Enter a valid email.";
  }
  if (!values.birthdate) {
    errors.birthdate = "Enter a birthdate.";
  } else if (values.birthdate > todayIso()) {
    errors.birthdate = "Birthdate cannot be in the future.";
  }
  if (!values.gender) errors.gender = "Choose male or female.";
  if (!values.civilStatus) errors.civilStatus = "Choose a civil status.";
  if (!values.branch) errors.branch = "Choose a church branch.";
  return errors;
}

function firstErrorId(errors: Errors): string | null {
  for (const key of PERSON_FIELDS) {
    if (errors[key]) return `create-${key}`;
  }
  return null;
}

async function readError(response: Response): Promise<string> {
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
  return "Could not create this member.";
}
