import { parisDateString, parisStartOfDay } from './paris-date';

describe('parisDateString', () => {
  it('should give the Paris calendar date for an instant still in the previous UTC day', () => {
    expect(parisDateString(new Date('2026-01-15T23:30:00Z'))).toBe('2026-01-16');
  });
});

describe('parisStartOfDay', () => {
  it.each([
    ['a CET day', '2026-12-04', '2026-12-03T23:00:00Z'],
    ['a CEST day', '2026-07-14', '2026-07-13T22:00:00Z'],
    ['the spring switch day', '2026-03-29', '2026-03-28T23:00:00Z'],
    ['the autumn switch day', '2026-10-25', '2026-10-24T22:00:00Z'],
  ])('should give midnight in Paris on %s', (_label, day, expected) => {
    expect(parisStartOfDay(day)).toBe(Date.parse(expected));
  });
});
