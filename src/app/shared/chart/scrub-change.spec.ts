import type { ChartPoint } from '@joanroucoux/cairn-ui/line-chart';

import { scrubChange } from './scrub-change';

const points: ChartPoint[] = [
  { t: Date.UTC(2026, 7, 25), v: 200 },
  { t: Date.UTC(2026, 8, 25), v: 250 },
];

describe('scrubChange', () => {
  it('should return nothing without an active point', () => {
    expect(scrubChange(points, null)).toBeNull();
  });

  it('should return nothing without any point', () => {
    expect(scrubChange([], points[1] as ChartPoint)).toBeNull();
  });

  it('should measure the change from the first point, with its ratio', () => {
    expect(scrubChange(points, points[1] as ChartPoint)).toEqual({ amount: 50, ratio: 0.25 });
  });

  it('should give no ratio when the range starts at zero', () => {
    expect(
      scrubChange(
        [
          { t: 0, v: 0 },
          { t: 1, v: 10 },
        ],
        { t: 1, v: 10 },
      ),
    ).toEqual({ amount: 10, ratio: null });
  });
});
