import {
  Injectable,
  type ResourceStatus,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

import type { ChartPoint } from '@joanroucoux/cairn-ui/line-chart';
import { map } from 'rxjs';

import type { QuoteResponse } from '@core/api-client/cairnAPI.schemas';
import { HoldingService } from '@core/api-client/holding/holding.service';
import { QuoteService } from '@core/api-client/quote/quote.service';

import { type ChartRange, rangeStart } from '@shared/chart/chart-range';
import { parisDateString, parisStartOfDay } from '@shared/format/paris-date';

import { type HoldingChange, HoldingChanges } from '../holding-changes';
import { hasIntradayQuotes } from './intraday';
import type { RangeChange } from './range-change/holding-detail-range-change';

const EPOCH = '1900-01-01';
const SESSION_LOOKBACK_DAYS = 10;

const dayOf = (quote: QuoteResponse): string => quote.asOf.slice(0, 10);

@Injectable()
export class HoldingDetailStore {
  #holdingsApiClient = inject(HoldingService);
  #quotesApiClient = inject(QuoteService);
  #route = inject(ActivatedRoute);
  #changes = inject(HoldingChanges);

  readonly holdingId = toSignal(this.#route.paramMap.pipe(map((params) => params.get('holdingId') ?? undefined)));

  readonly holdings = rxResource({
    stream: () => this.#holdingsApiClient.listHoldings(),
    defaultValue: [],
  });

  readonly holding = computed(() =>
    this.holdings.hasValue() ? this.holdings.value().find((candidate) => candidate.id === this.holdingId()) : undefined,
  );

  readonly intraday = computed(() => {
    const holding = this.holding();

    return holding ? hasIntradayQuotes(holding) : false;
  });

  readonly range = linkedSignal<boolean, ChartRange>({
    source: this.intraday,
    computation: (intraday, previous) => (previous?.value === '1d' && !intraday ? '1m' : (previous?.value ?? '1m')),
  });

  readonly quotes = rxResource({
    params: () => {
      const instrumentId = this.holding()?.instrumentId;

      return instrumentId ? { instrumentId, range: this.range() } : undefined;
    },
    stream: ({ params }) =>
      this.#quotesApiClient.listQuotes(params.instrumentId, {
        from:
          params.range === '1d'
            ? parisDateString(new Date(Date.now() - SESSION_LOOKBACK_DAYS * 86_400_000))
            : (rangeStart(params.range) ?? EPOCH),
        to: parisDateString(new Date()),
      }),
    defaultValue: [],
  });

  readonly #series = linkedSignal<
    { instrumentId: string | undefined; range: ChartRange; quotes: QuoteResponse[] | undefined },
    { range: ChartRange; quotes: QuoteResponse[] }
  >({
    source: () => {
      const status = this.quotes.status();

      return {
        instrumentId: this.holding()?.instrumentId,
        range: this.range(),
        quotes: status === 'loading' || status === 'error' ? undefined : this.quotes.value(),
      };
    },
    computation: (source, previous) =>
      source.quotes
        ? { range: source.range, quotes: source.quotes }
        : previous && previous.source.instrumentId === source.instrumentId
          ? previous.value
          : { range: source.range, quotes: [] },
  });

  readonly shownRange = computed(() => this.#series().range);

  readonly quotesFailed = computed(() => this.quotes.status() === 'error');

  readonly #retrying = linkedSignal<ResourceStatus, boolean>({
    source: () => this.quotes.status(),
    computation: (status, previous) =>
      status === 'resolved' || status === 'error' ? false : (previous?.value ?? false),
  });

  readonly quotesRetrying = this.#retrying.asReadonly();

  readonly points = computed<ChartPoint[]>(() => {
    const holding = this.holding();
    const quantity = holding?.quantity ?? 0;
    const { range, quotes } = this.#series();

    if (range === '1d') {
      const today = parisDateString(new Date());
      const start = parisStartOfDay(today);
      const last = quotes.at(-1);

      if (!last) {
        return [];
      }

      if (dayOf(last) !== today) {
        return [
          { t: start, v: last.price * quantity },
          { t: Date.now(), v: last.price * quantity },
        ];
      }

      const previous = quotes.at(-2);

      if (!previous) {
        return [];
      }

      const end = Math.max(start, holding?.priceFetchedAt ? Date.parse(holding.priceFetchedAt) : Date.now());

      return [
        { t: start, v: previous.price * quantity },
        { t: end, v: last.price * quantity },
      ];
    }

    return quotes.map((quote) => ({ t: Date.parse(quote.asOf), v: quote.price * quantity }));
  });

  readonly rangeChange = computed<RangeChange | undefined>(() => {
    const points = this.points();
    const first = points[0];
    const last = points.at(-1);

    if (!first || !last || points.length < 2) {
      return undefined;
    }

    const amount = last.v - first.v;
    const ratio = first.v === 0 ? null : amount / first.v;

    return { amount, ratio };
  });

  readonly #flash = signal<HoldingChange | null>(null);
  readonly flash = this.#flash.asReadonly();
  readonly #pendingFlash = signal<HoldingChange | null>(null);

  #changesSeen = false;

  constructor() {
    effect(() => {
      const touched = this.#changes.lastTouched();

      if (this.#changesSeen) {
        untracked(() => {
          if (touched?.id === this.holdingId()) {
            this.#pendingFlash.set(touched);
          }
          this.reload();
        });
      }

      this.#changesSeen = true;
    });

    effect(() => {
      const pending = this.#pendingFlash();
      const status = this.holdings.status();

      if (status === 'error') {
        untracked(() => this.#pendingFlash.set(null));
      } else if (pending && status === 'resolved' && this.#changes.lastRevealed() === pending) {
        untracked(() => {
          this.#flash.set(pending);
          this.#pendingFlash.set(null);
        });
      }
    });
  }

  retryQuotes(): void {
    this.#retrying.set(true);
    this.quotes.reload();
  }

  reload(): void {
    this.holdings.reload();
    this.quotes.reload();
  }
}
