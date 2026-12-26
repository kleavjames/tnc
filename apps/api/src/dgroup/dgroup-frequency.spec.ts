import { displayedDates } from './dgroup-frequency.js';

describe('displayedDates', () => {
  const both = ['2026-12-01', '2026-12-08'];

  it('keeps weekly dates as they are', () => {
    expect(displayedDates(['2026-12-22', '2026-12-01'], 'weekly')).toEqual([
      '2026-12-01',
      '2026-12-22',
    ]);
  });

  it.each([
    ['weeks 3 and 4', ['2026-12-15', '2026-12-22'], both],
    ['weeks 1 and 4', ['2026-12-01', '2026-12-22'], both],
    ['week 2 only', ['2026-12-08'], ['2026-12-08']],
    ['week 4 only', ['2026-12-22'], ['2026-12-01']],
    [
      'every week',
      ['2026-12-01', '2026-12-08', '2026-12-15', '2026-12-22', '2026-12-29'],
      both,
    ],
    ['two dates in one week', ['2026-12-01', '2026-12-03'], ['2026-12-01']],
  ])('carries %s into two boxes', (_name, dates, expected) => {
    expect(displayedDates(dates, 'twice_monthly')).toEqual(expected);
  });

  it('fills three boxes and keeps months apart', () => {
    expect(
      displayedDates(['2026-12-22', '2027-01-15', '2027-01-29'], 'thrice_monthly'),
    ).toEqual(['2026-12-01', '2027-01-01', '2027-01-15']);
  });
});
