import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { UiAmount } from '@joanroucoux/cairn-ui/amount';
import { type AsyncState, UiAsync } from '@joanroucoux/cairn-ui/async';
import { UiDelta } from '@joanroucoux/cairn-ui/delta';
import { UiSkeleton } from '@joanroucoux/cairn-ui/skeleton';
import { UiStaleLink } from '@joanroucoux/cairn-ui/stale-link';
import { TranslocoPipe } from '@jsverse/transloco';

import type { PortfolioResponse } from '@core/api-client/cairnAPI.schemas';

import { HOLDINGS_PATHS } from '@features/holdings/contract/holdings-paths';

import { AmountSeparator } from '@shared/format/amount-separator';
import { excludedTotal } from '@shared/format/excluded-lines';
import { pluralKey } from '@shared/format/plural-key';
import { RatioPipe } from '@shared/format/ratio-pipe';
import { UpperFirstPipe } from '@shared/format/upper-first-pipe';

@Component({
  selector: 'app-portfolio-total',
  imports: [
    AmountSeparator,
    RatioPipe,
    RouterLink,
    TranslocoPipe,
    UiAmount,
    UiAsync,
    UiDelta,
    UiSkeleton,
    UiStaleLink,
    UpperFirstPipe,
  ],
  templateUrl: './portfolio-total.html',
})
export class PortfolioTotal {
  protected readonly holdingsPaths = HOLDINGS_PATHS;

  readonly state = input.required<AsyncState>();
  readonly portfolio = input<PortfolioResponse | undefined>();
  readonly session = input<string | undefined>();
  readonly retry = output<void>();

  protected readonly excluded = computed(() => excludedTotal(this.portfolio()!));
  protected readonly staleKey = computed(() => pluralKey('portfolio.total.staleCount', this.portfolio()!.staleCount));
}
