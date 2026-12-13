import { Component, computed, input } from '@angular/core';

import { UiAmount, UiAmountText } from '@joanroucoux/cairn-ui/amount';
import { UiDelta } from '@joanroucoux/cairn-ui/delta';
import type { ChartPoint } from '@joanroucoux/cairn-ui/line-chart';
import { TranslocoPipe } from '@jsverse/transloco';

import type { HoldingResponse } from '@core/api-client/cairnAPI.schemas';

import type { ChartFormats } from '@shared/chart/chart-formats';
import { scrubChange } from '@shared/chart/scrub-change';
import { AmountSeparator } from '@shared/format/amount-separator';
import { RatioPipe } from '@shared/format/ratio-pipe';

import { foreignCurrencyOf } from '../../foreign-currency';

@Component({
  selector: 'app-holding-detail-figures',
  imports: [AmountSeparator, RatioPipe, TranslocoPipe, UiAmount, UiAmountText, UiDelta],
  templateUrl: './holding-detail-figures.html',
  host: { class: 'block' },
})
export class HoldingDetailFigures {
  readonly holding = input.required<HoldingResponse>();
  readonly activePoint = input<ChartPoint | null>(null);
  readonly points = input<ChartPoint[]>([]);
  readonly formats = input<ChartFormats>();

  protected readonly scrub = computed(() => {
    const active = this.activePoint();
    const change = scrubChange(this.points(), active);
    const formats = this.formats();

    return active && change && formats ? { ...change, date: formats.time(active.t), value: active.v } : null;
  });

  protected readonly foreign = computed(() => foreignCurrencyOf(this.holding()) !== undefined);
}
