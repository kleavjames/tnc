import type { CivilStatus, LifeStage } from '../generated/prisma/enums.js';

/** "Today" for ages is the church's calendar day, wherever the server runs. */
export const LIFE_STAGE_TIME_ZONE = 'Asia/Manila';

const calendarDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: LIFE_STAGE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Keep the rules in step with packages/ui/src/lib/life-stage.ts, which previews
 * the result in the forms. life-stage.spec.ts runs the same cases on both.
 */
export function lifeStageFor(
  birthdate: Date,
  civilStatus: CivilStatus,
  now: Date = new Date(),
): LifeStage {
  const age = ageOn(birthdate, now);
  if (age < 12) {
    return 'kids';
  }
  if (age >= 60) {
    return 'seniors';
  }
  if (age >= 41) {
    return 'married';
  }
  if (civilStatus !== 'single') {
    return 'young_married';
  }
  return age <= 21 ? 'youth' : 'young_adult';
}

/** Completed years. `birthdate` is a calendar day stored as UTC midnight. */
function ageOn(birthdate: Date, now: Date): number {
  const born = birthdate.toISOString().slice(0, 10);
  const today = calendarDay.format(now);
  const years = Number(today.slice(0, 4)) - Number(born.slice(0, 4));
  return today.slice(5) < born.slice(5) ? years - 1 : years;
}
