export const DGROUP_FREQUENCIES = [
  'weekly',
  'twice_monthly',
  'thrice_monthly',
] as const;

export type DgroupFrequency = (typeof DGROUP_FREQUENCIES)[number];

/** Checkboxes per month, or `null` when every calendar week is tracked. */
export function meetingsPerMonth(frequency: DgroupFrequency): number | null {
  if (frequency === 'twice_monthly') return 2;
  if (frequency === 'thrice_monthly') return 3;
  return null;
}

/** Zero-based 1–7, 8–14, … slice of the month that holds this day. */
export function weekIndex(day: number): number {
  return Math.floor((day - 1) / 7);
}

/**
 * The dates to show for one person. Weekly groups keep their real dates.
 * Other groups get one date per checked box, where box n is the first day of
 * week n. Weeks past the last box fill the empty boxes, so checks made while
 * the group was weekly still count.
 */
export function displayedDates(
  dates: string[],
  frequency: DgroupFrequency,
): string[] {
  const perMonth = meetingsPerMonth(frequency);
  if (perMonth === null) {
    return [...dates].sort();
  }
  const months = new Map<string, Set<number>>();
  for (const date of dates) {
    const month = date.slice(0, 7);
    const weeks = months.get(month) ?? new Set<number>();
    weeks.add(weekIndex(Number(date.slice(8, 10))));
    months.set(month, weeks);
  }
  const shown: string[] = [];
  for (const [month, weeks] of months) {
    let extra = [...weeks].filter((week) => week >= perMonth).length;
    for (let box = 0; box < perMonth; box++) {
      if (!weeks.has(box)) {
        if (extra === 0) continue;
        extra--;
      }
      shown.push(`${month}-${String(box * 7 + 1).padStart(2, '0')}`);
    }
  }
  return shown.sort();
}
