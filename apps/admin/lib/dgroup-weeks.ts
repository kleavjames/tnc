export const TRACKING_START_YEAR = 2026;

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
