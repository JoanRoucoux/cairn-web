import type { ChartRange } from '@shared/chart/chart-range';

export type PeriodLabel = { readonly key: string; readonly params: Record<string, string> };

export const periodLabel = (range: ChartRange, since: string | null, session?: string): PeriodLabel => {
  if (range === 'max' && since) {
    return { key: 'portfolio.curve.period.since', params: { date: since } };
  }

  return range === '1d' && session
    ? { key: 'portfolio.curve.period.session', params: { date: session } }
    : { key: `portfolio.curve.period.${range}`, params: {} };
};
