export const TRACKING_START_YEAR = 2026;

export const DGROUP_FREQUENCIES = [
  { value: "weekly", label: "Every week" },
  { value: "twice_monthly", label: "2x a month" },
  { value: "thrice_monthly", label: "3x a month" },
] as const;

export type DgroupFrequency = (typeof DGROUP_FREQUENCIES)[number]["value"];

/** Anything unknown or missing reads as weekly, the default for every meeting. */
export function parseFrequency(value: unknown): DgroupFrequency {
  return (
    DGROUP_FREQUENCIES.find((item) => item.value === value)?.value ?? "weekly"
  );
}

export function frequencyLabel(frequency: DgroupFrequency): string {
  return (
    DGROUP_FREQUENCIES.find((item) => item.value === frequency)?.label ?? ""
  );
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export type DgroupWeek = {
  id: string;
  number: number;
  startDay: number;
  endDay: number;
  startDate: string;
  endDate: string;
};

export type DgroupMonth = {
  id: string;
  name: string;
  weeks: DgroupWeek[];
};

export function yearsThrough(currentYear: number): number[] {
  const end = Math.max(currentYear, TRACKING_START_YEAR);
  return Array.from(
    { length: end - TRACKING_START_YEAR + 1 },
    (_, index) => TRACKING_START_YEAR + index,
  );
}

export function defaultYear(currentYear: number): number {
  return currentYear < TRACKING_START_YEAR ? TRACKING_START_YEAR : currentYear;
}

/** 2026 is December only. Later years are January through December. */
export function monthsForYear(year: number): DgroupMonth[] {
  if (year < TRACKING_START_YEAR) {
    return [];
  }
  const indexes =
    year === TRACKING_START_YEAR
      ? [11]
      : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  return indexes.map((month) => monthColumns(year, month));
}

/**
 * Months with one column per checkbox. A 2x or 3x a month group is not tied to
 * dates: its meeting n is stored as week n, so it uses the first n weeks.
 */
export function monthsForFrequency(
  year: number,
  frequency: DgroupFrequency,
): DgroupMonth[] {
  const months = monthsForYear(year);
  if (frequency === "weekly") {
    return months;
  }
  const count = frequency === "twice_monthly" ? 2 : 3;
  return months.map((month) => ({
    ...month,
    weeks: month.weeks.slice(0, count),
  }));
}

/** Column heading. Only weekly groups show a date range. */
export function columnLabel(
  week: DgroupWeek,
  frequency: DgroupFrequency,
): { label: string; detail?: string } {
  return frequency === "weekly"
    ? {
        label: `Week ${week.number}`,
        detail: `${week.startDay}–${week.endDay}`,
      }
    : { label: `Meeting ${week.number}` };
}

/**
 * Groups one person's checkboxes for the phone card. Undated meetings sit under
 * their month name, since "Meeting 1" repeats every month.
 */
export function checkGroups<T>(
  checks: T[],
  months: DgroupMonth[],
  frequency: DgroupFrequency,
): { id: string; label?: string; checks: T[] }[] {
  if (frequency === "weekly") {
    return [{ id: "weeks", checks }];
  }
  let start = 0;
  return months.map((month) => {
    const end = start + month.weeks.length;
    const group = {
      id: month.id,
      label: month.name,
      checks: checks.slice(start, end),
    };
    start = end;
    return group;
  });
}

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function monthColumns(year: number, month: number): DgroupMonth {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const weeks: DgroupWeek[] = [];
  for (let startDay = 1; startDay <= lastDay; startDay += 7) {
    const number = weeks.length + 1;
    const endDay = Math.min(startDay + 6, lastDay);
    weeks.push({
      id: `${year}-${month + 1}-${number}`,
      number,
      startDay,
      endDay,
      startDate: isoDate(year, month, startDay),
      endDate: isoDate(year, month, endDay),
    });
  }
  return {
    id: `${year}-${month + 1}`,
    name: MONTH_NAMES[month] ?? "",
    weeks,
  };
}
