"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SearchIcon, UserPlusIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@repo/ui/components/field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Input } from "@repo/ui/components/input";
import {
  AsyncSelect,
  components as selectComponents,
  type DropdownIndicatorProps,
  type StylesConfig,
} from "@repo/ui/components/react-select";
import { ChoiceGroup } from "@repo/ui/choice-group";
import { lifeStageLabel, previewLifeStage } from "@repo/ui/lib/life-stage";
import type { ChurchBranch } from "@/lib/church-branches";
import { labelize } from "@/lib/member-display";
import { useCanWrite } from "./write-access";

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

const WEEKDAYS = [
  { value: "sunday", label: "Sunday" },
  { value: "monday", label: "Monday" },
  { value: "tuesday", label: "Tuesday" },
  { value: "wednesday", label: "Wednesday" },
  { value: "thursday", label: "Thursday" },
  { value: "friday", label: "Friday" },
  { value: "saturday", label: "Saturday" },
] as const;

const LEADER = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

type Gender = (typeof GENDERS)[number]["value"];
type CivilStatus = (typeof CIVIL_STATUSES)[number]["value"];
type Weekday = (typeof WEEKDAYS)[number]["value"];

type Meeting = {
  id: string;
  name: string;
  description: string;
  days: Weekday[];
  time: string;
};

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
  isDgroupLeader: boolean;
  meetings: Meeting[];
};

type LeaderOption = {
  value: string;
  label: string;
  meeting: {
    id: string;
    name: string;
    days: string[];
    time: string;
    leaderFirstName: string;
    leaderLastName: string;
  };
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
};

export function CreateMemberDialog({
  open,
  onOpenChange,
  branches,
  onCreated,
  pending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branches: ChurchBranch[];
  onCreated?: (memberId: string) => void | Promise<void>;
  pending?: PendingMemberTarget;
}) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [values, setValues] = React.useState<FormValues>(emptyForm);
  const [meeting, setMeeting] = React.useState<LeaderOption | null>(null);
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
      setMeeting(null);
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

  function updateMeeting(id: string, partial: Partial<Omit<Meeting, "id">>) {
    setValues((current) => ({
      ...current,
      meetings: current.meetings.map((item) =>
        item.id === id ? { ...item, ...partial } : item,
      ),
    }));
  }

  function onLeader(next: "yes" | "no") {
    setValues((current) => ({
      ...current,
      isDgroupLeader: next === "yes",
      meetings:
        next === "yes" && current.meetings.length === 0
          ? [blankMeeting()]
          : current.meetings,
    }));
  }

  function addMeeting() {
    setValues((current) => ({
      ...current,
      meetings: [...current.meetings, blankMeeting()],
    }));
  }

  function removeMeeting(id: string) {
    setValues((current) => ({
      ...current,
      meetings: current.meetings.filter((item) => item.id !== id),
    }));
    setErrors((current) => {
      const next = { ...current };
      for (const field of ["name", "days", "time"]) {
        delete next[`meeting.${id}.${field}`];
      }
      return next;
    });
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validate(values);
    setErrors(nextErrors);
    const errorId = firstErrorId(nextErrors, values.meetings);
    if (errorId) {
      document.getElementById(errorId)?.focus();
      return;
    }
    if (!values.gender || !values.civilStatus || !values.branch) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const endpoint = pending ? "/api/members/pending" : "/api/members";
      const response = await fetch(endpoint, {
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
          dgroupMeetingId: pending ? pending.meetingId : meeting?.value,
          isDgroupLeader: values.isDgroupLeader,
          dgroupMeetings: values.isDgroupLeader
            ? values.meetings.map(({ name, description, days, time }) => ({
                name,
                description,
                days,
                time,
              }))
            : undefined,
        }),
      });
      if (!response.ok) {
        throw new Error(await readError(response));
      }
      const created: unknown = await response.json();
      const memberId =
        created &&
        typeof created === "object" &&
        typeof (created as { id?: unknown }).id === "string"
          ? (created as { id: string }).id
          : null;
      if (pending) {
        setCreatedName(
          `${values.firstName.trim()} ${values.lastName.trim()}`.trim(),
        );
        router.refresh();
        return;
      }
      toast.success("Member created.");
      setValues(emptyForm());
      setMeeting(null);
      setErrors({});
      onOpenChange(false);
      router.refresh();
      if (memberId && onCreated) {
        await onCreated(memberId);
      }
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
      open={open && canWrite}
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
              {pending
                ? "Add a new person to this dgroup. They will be saved as a pending registration until an admin approves them."
                : "Add a dgroup person directly to the directory. They are accepted immediately and do not go through registration."}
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

function JoinMeetingField({
  meeting,
  disabled,
  onChange,
}: {
  meeting: LeaderOption | null;
  disabled: boolean;
  onChange: (meeting: LeaderOption | null) => void;
}) {
  const [error, setError] = React.useState<string | null>(null);
  const [mounted, setMounted] = React.useState(false);
  const searchTimer = React.useRef<number | null>(null);
  const requestSeq = React.useRef(0);

  React.useEffect(() => {
    setMounted(true);
    return () => {
      if (searchTimer.current !== null) {
        window.clearTimeout(searchTimer.current);
      }
    };
  }, []);

  const loadOptions = React.useCallback((inputValue: string) => {
    if (searchTimer.current !== null) {
      window.clearTimeout(searchTimer.current);
      searchTimer.current = null;
    }
    const seq = requestSeq.current + 1;
    requestSeq.current = seq;
    const text = inputValue.trim();
    if (!text) {
      setError(null);
      return Promise.resolve([]);
    }
    return new Promise<LeaderOption[]>((resolve) => {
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
          });
      }, 300);
    });
  }, []);

  return (
    <Field>
      <FieldLabel>Join a dgroup</FieldLabel>
      <AsyncSelect
        inputId="create-dgroupMeeting"
        instanceId="create-dgroupMeeting"
        aria-label="Join a dgroup"
        placeholder="Search a dgroup leader"
        value={meeting}
        isDisabled={disabled}
        isClearable
        cacheOptions={false}
        filterOption={null}
        loadOptions={loadOptions}
        menuPortalTarget={mounted ? document.body : null}
        menuPosition="fixed"
        styles={meetingSelectStyles()}
        components={{ DropdownIndicator: SearchIndicator }}
        loadingMessage={() => "Searching..."}
        noOptionsMessage={({ inputValue }) =>
          inputValue.trim()
            ? "No dgroup leaders match this search."
            : "Type to search a dgroup leader."
        }
        onChange={(option) => onChange(option)}
      />
      <FieldDescription>Optional</FieldDescription>
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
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
    isDgroupLeader: false,
    meetings: [],
  };
}

function blankMeeting(): Meeting {
  return {
    id: crypto.randomUUID(),
    name: "",
    description: "",
    days: [],
    time: "",
  };
}

function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function sortDays(days: Weekday[]): Weekday[] {
  return WEEKDAYS.map((day) => day.value).filter((day) => days.includes(day));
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
  if (values.isDgroupLeader) {
    for (const meeting of values.meetings) {
      if (!meeting.name.trim()) {
        errors[`meeting.${meeting.id}.name`] = "Enter the meeting name.";
      }
      if (meeting.days.length === 0) {
        errors[`meeting.${meeting.id}.days`] = "Choose at least one day.";
      }
      if (!meeting.time) {
        errors[`meeting.${meeting.id}.time`] = "Enter a meeting time.";
      }
    }
  }
  return errors;
}

function firstErrorId(errors: Errors, meetings: Meeting[]): string | null {
  for (const key of PERSON_FIELDS) {
    if (errors[key]) return `create-${key}`;
  }
  for (const meeting of meetings) {
    for (const field of ["name", "days", "time"] as const) {
      const key = `meeting.${meeting.id}.${field}`;
      if (errors[key]) return key;
    }
  }
  return null;
}

function meetingSelectStyles(): StylesConfig<LeaderOption, false> {
  return {
    control: (base, state) => ({
      ...base,
      minHeight: "2.25rem",
      borderRadius: "var(--radius-md)",
      backgroundColor: "var(--card)",
      borderColor: state.isFocused ? "var(--ring)" : "var(--input)",
      boxShadow: state.isFocused
        ? "0 0 0 3px color-mix(in oklch, var(--ring) 50%, transparent)"
        : "none",
      fontSize: "0.875rem",
      cursor: "text",
    }),
    valueContainer: (base) => ({ ...base, padding: "0 0.625rem" }),
    input: (base) => ({
      ...base,
      margin: 0,
      padding: 0,
      color: "var(--foreground)",
    }),
    placeholder: (base) => ({ ...base, color: "var(--muted-foreground)" }),
    singleValue: (base) => ({ ...base, color: "var(--foreground)" }),
    menuPortal: (base) => ({ ...base, zIndex: 80 }),
    menu: (base) => ({
      ...base,
      overflow: "hidden",
      borderRadius: "var(--radius-md)",
      border: "1px solid var(--border)",
      backgroundColor: "var(--popover)",
      color: "var(--popover-foreground)",
    }),
    option: (base, state) => ({
      ...base,
      fontSize: "0.875rem",
      cursor: "pointer",
      backgroundColor:
        state.isFocused || state.isSelected ? "var(--muted)" : "transparent",
      color: "var(--foreground)",
    }),
    indicatorSeparator: () => ({ display: "none" }),
    noOptionsMessage: (base) => ({
      ...base,
      fontSize: "0.875rem",
      color: "var(--muted-foreground)",
    }),
  };
}

function SearchIndicator(props: DropdownIndicatorProps<LeaderOption, false>) {
  return (
    <selectComponents.DropdownIndicator {...props}>
      <SearchIcon className="size-4" />
    </selectComponents.DropdownIndicator>
  );
}

async function fetchLeaderOptions(text: string): Promise<LeaderOption[]> {
  const response = await fetch(
    `/api/dgroup/leader-meetings?search=${encodeURIComponent(text)}`,
  );
  if (!response.ok) {
    throw new Error(await readError(response));
  }
  return parseLeaderMeetings(await response.json()).map((item) => ({
    value: item.id,
    label: leaderMeetingLabel(item),
    meeting: item,
  }));
}

function leaderMeetingLabel(meeting: LeaderOption["meeting"]): string {
  const leader = `${meeting.leaderFirstName} ${meeting.leaderLastName}`.trim();
  const days = meeting.days.map(labelize).filter(Boolean).join(", ");
  return [leader, meeting.name, days, meeting.time].filter(Boolean).join(" · ");
}

function parseLeaderMeetings(value: unknown): LeaderOption["meeting"][] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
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
