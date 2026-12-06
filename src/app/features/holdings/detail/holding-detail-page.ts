import { Location, NgTemplateOutlet } from '@angular/common';
import { Component, LOCALE_ID, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { UI_AMOUNT_MASKED } from '@joanroucoux/cairn-ui/amount';
import { type AsyncState, UiAsync } from '@joanroucoux/cairn-ui/async';
import { UiBackLink } from '@joanroucoux/cairn-ui/back-link';
import { UiButton } from '@joanroucoux/cairn-ui/button';
import { UiCard } from '@joanroucoux/cairn-ui/card';
import { UiDrawer } from '@joanroucoux/cairn-ui/drawer';
import { type ChartPoint, UiLineChart } from '@joanroucoux/cairn-ui/line-chart';
import { UiMenu, UiMenuItem, UiMenuTrigger } from '@joanroucoux/cairn-ui/menu';
import { UiHighlight } from '@joanroucoux/cairn-ui/motion';
import { type SegmentedOption, UiSegmented } from '@joanroucoux/cairn-ui/segmented';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LucideEllipsis, LucidePencil, LucideTrash } from '@lucide/angular';

import { LanguageStore } from '@core/i18n/language-store';
import { injectTranslationEvents } from '@core/i18n/translation-events';

import { chartFormats } from '@shared/chart/chart-formats';
import { CHART_RANGES, type ChartRange } from '@shared/chart/chart-range';
import { FocusOnInit } from '@shared/focus/focus-on-init';
import { injectDesktop } from '@shared/layout/desktop-media';

import { HOLDINGS_PATHS } from '../contract/holdings-paths';
import { foreignCurrencyOf } from '../foreign-currency';
import { HoldingDetailActions } from './actions/holding-detail-actions';
import { HoldingDetailBar } from './bar/holding-detail-bar';
import { HoldingDetailDescription } from './description/holding-detail-description';
import { HoldingDetailDialogs } from './dialogs/holding-detail-dialogs';
import { HoldingDetailFacts } from './facts/holding-detail-facts';
import { HoldingDetailFigures } from './figures/holding-detail-figures';
import { HoldingDetailStore } from './holding-detail-store';
import { HoldingDetailMissing } from './missing/holding-detail-missing';
import { HoldingDetailQuoteAction } from './quote-action/holding-detail-quote-action';
import { HoldingDetailRangeChange } from './range-change/holding-detail-range-change';
import type { SellResult } from './sell-dialog/holding-sell-dialog-store';

@Component({
  selector: 'app-holding-detail-page',
  imports: [
    FocusOnInit,
    HoldingDetailActions,
    HoldingDetailBar,
    HoldingDetailDescription,
    HoldingDetailDialogs,
    HoldingDetailFacts,
    HoldingDetailFigures,
    HoldingDetailMissing,
    HoldingDetailQuoteAction,
    HoldingDetailRangeChange,
    LucideEllipsis,
    LucidePencil,
    LucideTrash,
    NgTemplateOutlet,
    TranslocoPipe,
    UiAsync,
    UiBackLink,
    UiButton,
    UiCard,
    UiDrawer,
    UiHighlight,
    UiLineChart,
    UiMenu,
    UiMenuItem,
    UiMenuTrigger,
    UiSegmented,
  ],
  templateUrl: './holding-detail-page.html',
  providers: [HoldingDetailStore],
  host: { class: 'block' },
})
export class HoldingDetailPage {
  #store = inject(HoldingDetailStore);
  #router = inject(Router);
  #location = inject(Location);
  #transloco = inject(TranslocoService);
  #language = inject(LanguageStore);
  #locale = inject(LOCALE_ID);
  #masked = inject(UI_AMOUNT_MASKED);

  readonly #queryParams = toSignal(inject(ActivatedRoute).queryParams, { requireSync: true });
  readonly #translocoEvents = injectTranslationEvents();

  protected readonly desktop = injectDesktop();
  protected readonly drawerOpen = signal(true);
  protected readonly flash = this.#store.flash;

  protected readonly listHref = computed(() =>
    this.#router.serializeUrl(this.#router.createUrlTree([HOLDINGS_PATHS.list], { queryParams: this.#queryParams() })),
  );

  protected readonly menu = viewChild.required<UiMenu>('menu');

  protected readonly holding = this.#store.holding;
  protected readonly holdings = this.#store.holdings;
  protected readonly missingState = computed<AsyncState>(() =>
    this.holdings.error() ? 'error' : this.holdings.isLoading() ? 'loading' : 'empty',
  );
  protected readonly points = this.#store.points;
  protected readonly range = this.#store.range;
  protected readonly rangeChange = computed(() => (this.#store.quotesFailed() ? undefined : this.#store.rangeChange()));
  protected readonly chartState = computed<AsyncState>(() =>
    this.#store.quotesRetrying() ? 'loading' : this.#store.quotesFailed() ? 'error' : 'ready',
  );
  protected readonly shownRange = this.#store.shownRange;
  protected readonly quotesFailed = this.#store.quotesFailed;

  protected readonly foreignCurrency = computed(() => foreignCurrencyOf(this.holding()!));

  protected readonly priced = computed(
    () => (this.holding()?.price ?? null) !== null && this.foreignCurrency() === undefined,
  );

  protected readonly noQuoteKey = computed(() =>
    this.foreignCurrency() ? 'holdings.foreignQuote' : 'holdings.noQuoteYet',
  );

  protected readonly needsQuote = computed(() => {
    const holding = this.holding()!;

    return (
      this.foreignCurrency() === undefined && (holding.priceSource === 'MANUAL' || (holding.price ?? null) === null)
    );
  });

  protected readonly isCash = computed(() => this.holding()?.assetClass === 'CASH');

  protected readonly tradable = computed(() => !this.isCash() && this.foreignCurrency() === undefined);

  protected readonly rangeOptions = computed<SegmentedOption[]>(() => {
    this.#language.activeLang();
    const intraday = this.#store.intraday();

    return CHART_RANGES.filter((value) => value !== '1d' || intraday).map((value) => ({
      value,
      label: this.#transloco.translate(`chart.range.${value}`),
    }));
  });

  protected readonly startLabel = computed(() => {
    this.#language.activeLang();
    return this.#transloco.translate('chart.startLabel');
  });

  protected readonly chart = computed(() => chartFormats(this.#locale, this.#masked(), this.shownRange()));

  protected readonly tooltipFormat = computed(() => {
    this.#language.activeLang();

    const quantity = this.holding()!.quantity;
    const { value } = this.chart();

    return (point: ChartPoint): string =>
      this.#transloco.translate('holdings.detail.tooltip', {
        value: value(point.v),
        price: value(point.v / quantity),
      });
  });

  protected readonly pricingInstrument = signal<{ id: string; name: string } | undefined>(undefined);
  protected readonly buyOpen = signal(false);
  protected readonly sellOpen = signal(false);
  protected readonly editOpen = signal(false);
  protected readonly deleteOpen = signal(false);

  protected readonly drawerLabel = computed(() => {
    this.#translocoEvents();

    return this.#transloco.translate('holdings.detail.panel');
  });

  protected readonly drawerDescription = computed(() => {
    this.#language.activeLang();

    const holding = this.holding();

    return holding
      ? `${holding.accountName} · ${this.#transloco.translate(`enums.accountType.${holding.accountType}`)}`
      : undefined;
  });

  protected readonly priceSourceLabel = computed(() => {
    this.#language.activeLang();
    return this.#transloco.translate(`enums.priceSource.${this.holding()?.priceSource}`);
  });

  protected setRange(value: string): void {
    this.range.set(value as ChartRange);
  }

  protected retryQuotes(): void {
    this.#store.retryQuotes();
  }

  protected onEnterQuote(): void {
    const holding = this.holding();

    if (holding) {
      this.pricingInstrument.set({ id: holding.instrumentId, name: holding.instrumentName });
    }
  }

  protected onQuoteSaved(): void {
    this.pricingInstrument.set(undefined);
  }

  protected onQuoteDismissed(): void {
    this.pricingInstrument.set(undefined);
  }

  protected onSold(result: SellResult): void {
    this.sellOpen.set(false);

    if (result.outcome === 'closed') {
      this.leaveIfStillOn(result.holdingId);
    }
  }

  protected onDeleted(holdingId: string): void {
    this.deleteOpen.set(false);
    this.leaveIfStillOn(holdingId);
  }

  protected openEdit(): void {
    this.menu().close();
    this.editOpen.set(true);
  }

  protected openDelete(): void {
    this.menu().close();
    this.deleteOpen.set(true);
  }

  protected onDrawerClosed(): void {
    this.backToList();
  }

  protected onBack(event: MouseEvent): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }

    event.preventDefault();
    this.backToList();
  }

  private leaveIfStillOn(holdingId: string): void {
    if (this.#store.holdingId() !== holdingId) {
      return;
    }

    if (this.desktop()) {
      this.drawerOpen.set(false);
    } else {
      this.backToList();
    }
  }

  private backToList(): void {
    if (this.listIsPreviousEntry()) {
      this.#location.back();
    } else {
      void this.#router.navigate([HOLDINGS_PATHS.list], { queryParamsHandling: 'preserve' });
    }
  }

  private listIsPreviousEntry(): boolean {
    const previous = this.#router.lastSuccessfulNavigation()?.previousNavigation?.finalUrl;

    return previous !== undefined && this.#router.serializeUrl(previous).split(/[?#]/)[0] === HOLDINGS_PATHS.list;
  }
}
