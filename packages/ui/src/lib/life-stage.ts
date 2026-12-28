export const LIFE_STAGES = [
  { value: "kids", label: "Kids" },
  { value: "youth", label: "Youth" },
  { value: "young_adult", label: "Young Adult" },
  { value: "young_married", label: "Young Married" },
  { value: "married", label: "Married" },
  { value: "seniors", label: "Seniors" },
] as const;

export type LifeStage = (typeof LIFE_STAGES)[number]["value"];

type CivilStatus = "single" | "married" | "widowed" | "separated";

const calendarDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function isLifeStage(value: unknown): value is LifeStage {
  return LIFE_STAGES.some((stage) => stage.value === value);
}

export function lifeStageLabel(value: LifeStage): string {
  return LIFE_STAGES.find((stage) => stage.value === value)?.label ?? "";
}

/**
 * Previews the life stage while a form is being filled in. The API saves its own
 * result: keep the rules in step with apps/api/src/members/life-stage.ts.
 * Null until there is a civil status and a plausible YYYY-MM-DD birthdate.
 */
export function previewLifeStage(
  birthdate: string,
  civilStatus: CivilStatus | null,
  now: Date = new Date(),
): LifeStage | null {
  const today = calendarDay.format(now);
  // A date input reports years such as 0019 while the year is being typed.
  if (
    !civilStatus ||
    !/^\d{4}-\d{2}-\d{2}$/.test(birthdate) ||
    birthdate < "1900" ||
    birthdate > today
  ) {
    return null;
  }

  const years = Number(today.slice(0, 4)) - Number(birthdate.slice(0, 4));
  const age = today.slice(5) < birthdate.slice(5) ? years - 1 : years;
  if (age < 12) return "kids";
  if (age >= 60) return "seniors";
  if (age >= 41) return "married";
  if (civilStatus !== "single") return "young_married";
  return age <= 21 ? "youth" : "young_adult";
}
