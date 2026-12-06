import { Component, LOCALE_ID, computed, inject, input } from '@angular/core';

import { UiAmount } from '@joanroucoux/cairn-ui/amount';
import { UiDelta } from '@joanroucoux/cairn-ui/delta';
import { TranslocoPipe } from '@jsverse/transloco';

import type { ChartRange } from '@shared/chart/chart-range';
import { AmountSeparator } from '@shared/format/amount-separator';
import { RatioPipe } from '@shared/format/ratio-pipe';

export type RangeChange = { amount: number; ratio: number | null; session?: string };

@Component({
  selector: 'app-holding-detail-range-change',
  imports: [AmountSeparator, RatioPipe, TranslocoPipe, UiAmount, UiDelta],
  templateUrl: './holding-detail-range-change.html',
  host: { class: 'contents' },
})
export class HoldingDetailRangeChange {
  readonly change = input<RangeChange>();
  readonly range = input.required<ChartRange>();

  readonly #locale = inject(LOCALE_ID);

  protected readonly session = computed(() => {
    const session = this.range() === '1d' ? this.change()?.session : undefined;

    return session
      ? new Intl.DateTimeFormat(this.#locale, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC',
        }).format(Date.parse(`${session}T00:00:00Z`))
      : undefined;
  });
}
