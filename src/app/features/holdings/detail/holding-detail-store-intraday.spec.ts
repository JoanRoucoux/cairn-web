import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, type TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, type ParamMap, convertToParamMap } from '@angular/router';

import { BehaviorSubject } from 'rxjs';

import { HoldingChanges } from '../holding-changes';
import { HoldingDetailStore } from './holding-detail-store';

const holdings = [
  {
    id: 'h1',
    instrumentId: 'i1',
    instrumentName: 'BNP Paribas Easy S&P 500',
    assetClass: 'ETF',
    priceSource: 'YAHOO',
    quantity: 2,
    marketValueEur: 22515.47,
  },
  {
    id: 'h2',
    instrumentId: 'i2',
    instrumentName: 'Amundi MSCI World Swap',
    assetClass: 'FUND',
    priceSource: 'AMUNDI',
    marketValueEur: 19903,
  },
];

describe('HoldingDetailStore intraday', () => {
  let store: HoldingDetailStore;
  let httpTesting: HttpTestingController;
  let route: { paramMap: BehaviorSubject<ParamMap> };

  const settle = async (): Promise<void> => {
    for (let i = 0; i < 10; i++) {
      TestBed.tick();
      await Promise.resolve();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  };

  const quoteRequests = (): TestRequest[] =>
    httpTesting.match((request) => request.url.includes('/quotes')).filter((request) => !request.cancelled);

  const open = async (holdingId: string, list: Record<string, unknown>[] = holdings): Promise<void> => {
    route = { paramMap: new BehaviorSubject(convertToParamMap({ holdingId })) };
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: route },
        HoldingChanges,
        HoldingDetailStore,
      ],
    });
    store = TestBed.inject(HoldingDetailStore);
    httpTesting = TestBed.inject(HttpTestingController);
    TestBed.tick();
    httpTesting.expectOne('/api/holdings').flush(list);
    await settle();
  };

  const withClock = async (now: string, run: () => Promise<void>): Promise<void> => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(now));

    try {
      await run();
    } finally {
      vi.useRealTimers();
    }
  };

  const pickSession = async (quotes: unknown[]): Promise<void> => {
    quoteRequests().forEach((request) => request.flush([]));
    await settle();
    store.range.set('1d');
    await settle();
    quoteRequests().forEach((request) => request.flush(quotes));
    await settle();
  };

  afterEach(() => httpTesting.verify());

  it('should ask for the last ten days up to today in Paris', async () => {
    await withClock('2026-12-04T23:30:00Z', async () => {
      await open('h1');
      quoteRequests().forEach((request) => request.flush([]));
      await settle();

      store.range.set('1d');
      await settle();

      const [request] = quoteRequests();

      expect(request?.request.params.get('from')).toBe('2026-11-25');
      expect(request?.request.params.get('to')).toBe('2026-12-05');
      request?.flush([]);
    });
  });

  it('should draw the previous quote at the start of the session and the last one at the price time', async () => {
    await withClock('2026-12-04T12:00:00Z', async () => {
      await open('h1', [{ ...holdings[0], priceFetchedAt: '2026-12-04T10:15:00Z' }]);
      await pickSession([
        { asOf: '2026-12-02', price: 10 },
        { asOf: '2026-12-03', price: 20 },
        { asOf: '2026-12-04', price: 25 },
      ]);

      expect(store.points()).toEqual([
        { t: Date.parse('2026-12-03T23:00:00Z'), v: 40 },
        { t: Date.parse('2026-12-04T10:15:00Z'), v: 50 },
      ]);
      expect(store.rangeChange()).toEqual({ amount: 10, ratio: 0.25 });
    });
  });

  it('should end the session now when the price time is unknown', async () => {
    await withClock('2026-12-04T12:00:00Z', async () => {
      await open('h1');
      await pickSession([
        { asOf: '2026-12-03T18:00:00Z', price: 20 },
        { asOf: '2026-12-04T18:00:00Z', price: 25 },
      ]);

      expect(store.points().map((point) => point.t)).toEqual([
        Date.parse('2026-12-03T23:00:00Z'),
        Date.parse('2026-12-04T12:00:00Z'),
      ]);
    });
  });

  it('should never end the session before it starts', async () => {
    await withClock('2026-12-04T12:00:00Z', async () => {
      await open('h1', [{ ...holdings[0], priceFetchedAt: '2026-12-01T10:00:00Z' }]);
      await pickSession([
        { asOf: '2026-12-03', price: 20 },
        { asOf: '2026-12-04', price: 25 },
      ]);

      const start = Date.parse('2026-12-03T23:00:00Z');

      expect(store.points().map((point) => point.t)).toEqual([start, start]);
    });
  });

  it('should name the session when the last quote is not from today', async () => {
    await withClock('2026-12-05T09:00:00Z', async () => {
      await open('h1');
      await pickSession([
        { asOf: '2026-12-03', price: 20 },
        { asOf: '2026-12-04', price: 25 },
      ]);

      expect(store.rangeChange()).toEqual({ amount: 10, ratio: 0.25, session: '2026-12-04' });
    });
  });

  it('should leave the session out when the last quote is from today', async () => {
    await withClock('2026-12-04T12:00:00Z', async () => {
      await open('h1');
      await pickSession([
        { asOf: '2026-12-03', price: 20 },
        { asOf: '2026-12-04', price: 25 },
      ]);

      expect(store.rangeChange()).not.toHaveProperty('session');
    });
  });

  it('should draw nothing with a single quote', async () => {
    await open('h1');
    await pickSession([{ asOf: '2026-12-04', price: 25 }]);

    expect(store.points()).toEqual([]);
    expect(store.rangeChange()).toBeUndefined();
  });

  it('should tell whether the line has intraday prices', async () => {
    await open('h1');

    expect(store.intraday()).toBe(true);

    route.paramMap.next(convertToParamMap({ holdingId: 'h2' }));
    await settle();
    expect(store.intraday()).toBe(false);

    route.paramMap.next(convertToParamMap({ holdingId: 'nope' }));
    await settle();
    expect(store.intraday()).toBe(false);
    quoteRequests().forEach((request) => request.flush([]));
  });

  it('should fall back to one month when the line has no intraday prices', async () => {
    await open('h1');
    quoteRequests().forEach((request) => request.flush([]));
    await settle();
    store.range.set('1d');
    await settle();
    quoteRequests().forEach((request) => request.flush([]));

    route.paramMap.next(convertToParamMap({ holdingId: 'h2' }));
    await settle();

    expect(store.range()).toBe('1m');
    quoteRequests().forEach((request) => request.flush([]));
  });

  it('should keep the range when it is not 1D or the line keeps its intraday prices', async () => {
    await open('h1', [holdings[0]!, { ...holdings[0]!, id: 'h3', instrumentId: 'i3' }, holdings[1]!]);
    quoteRequests().forEach((request) => request.flush([]));
    await settle();
    store.range.set('1d');
    await settle();
    quoteRequests().forEach((request) => request.flush([]));

    route.paramMap.next(convertToParamMap({ holdingId: 'h3' }));
    await settle();
    expect(store.range()).toBe('1d');
    quoteRequests().forEach((request) => request.flush([]));

    store.range.set('1y');
    await settle();
    quoteRequests().forEach((request) => request.flush([]));
    route.paramMap.next(convertToParamMap({ holdingId: 'h2' }));
    await settle();

    expect(store.range()).toBe('1y');
    quoteRequests().forEach((request) => request.flush([]));
  });
});
