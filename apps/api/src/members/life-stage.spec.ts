import { previewLifeStage } from '../../../../packages/ui/src/lib/life-stage.js';
import { lifeStageFor } from './life-stage.js';

const NOW = new Date('2026-12-28T04:00:00.000Z');

const cases = [
  // birthdate, single, married / widowed / separated
  ['2026-12-28', 'kids', 'kids'],
  ['2014-12-29', 'kids', 'kids'], // 11, turns 12 tomorrow
  ['2014-12-28', 'youth', 'young_married'], // 12 today
  ['2004-12-29', 'youth', 'young_married'], // 21
  ['2004-12-28', 'young_adult', 'young_married'], // 22 today
  ['1985-12-29', 'young_adult', 'young_married'], // 40
  ['1985-12-28', 'married', 'married'], // 41 today
  ['1966-12-29', 'married', 'married'], // 59
  ['1966-12-28', 'seniors', 'seniors'], // 60 today
] as const;

describe.each([
  [
    'API',
    (birthdate: string, status: 'single' | 'married', now: Date) =>
      lifeStageFor(new Date(`${birthdate}T00:00:00.000Z`), status, now),
  ],
  ['form preview', previewLifeStage],
] as const)('life stage rules: %s', (_name, stage) => {
  it.each(cases)('born %s', (birthdate, single, other) => {
    expect(stage(birthdate, 'single', NOW)).toBe(single);
    for (const status of ['married', 'widowed', 'separated'] as const) {
      expect(stage(birthdate, status as 'married', NOW)).toBe(other);
    }
  });

  it('counts a 29 February birthday from 1 March in a common year', () => {
    const feb = new Date('2026-02-28T04:00:00.000Z');
    const mar = new Date('2026-03-01T04:00:00.000Z');
    expect(stage('2004-02-29', 'single', feb)).toBe('youth');
    expect(stage('2004-02-29', 'single', mar)).toBe('young_adult');
  });

  it('uses the calendar day in Manila', () => {
    // 16:30 UTC is already 28 December in Manila.
    const now = new Date('2026-12-27T16:30:00.000Z');
    expect(stage('1966-12-28', 'single', now)).toBe('seniors');
  });
});

describe('previewLifeStage', () => {
  it.each([
    ['', 'single'],
    ['0019-01-01', 'single'],
    ['2026-12-29', 'single'],
    ['1990-01-01', null],
  ] as const)('shows nothing for %s, %s', (birthdate, status) => {
    expect(previewLifeStage(birthdate, status, NOW)).toBeNull();
  });
});
