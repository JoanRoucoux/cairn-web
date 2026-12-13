import type { ChartPoint } from '@joanroucoux/cairn-ui/line-chart';

export type ScrubChange = { amount: number; ratio: number | null };

export const scrubChange = (points: readonly ChartPoint[], active: ChartPoint | null): ScrubChange | null => {
  const first = points[0];

  if (!active || !first) {
    return null;
  }

  const amount = active.v - first.v;

  return { amount, ratio: first.v === 0 ? null : amount / first.v };
};
