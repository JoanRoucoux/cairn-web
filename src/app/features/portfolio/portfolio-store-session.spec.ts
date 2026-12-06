import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, type TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { PortfolioStore } from './portfolio-store';

const portfolio = (sessionDate: string): object => ({
  totalEur: 100,
  dayChangeEur: 1,
  dayChangeRatio: 0.01,
  unrealizedGainEur: null,
  unrealizedGainRatio: null,
  staleCount: 0,
  generatedAt: '2026-08-21T20:00:00Z',
  sessionDate,
  byAssetClass: [],
  byAccount: [],
  holdings: [{ id: 'h1' }],
});

const intraday = { date: '2026-08-21', points: [{ at: '2026-08-21T08:00:00Z', totalEur: 100 }] };

describe('PortfolioStore session', () => {
  let store: PortfolioStore;
  let httpTesting: HttpTestingController;

  const flushWhenSeen = (url: string, body: object): Promise<TestRequest> =>
    vi.waitFor(() => {
      const [request] = httpTesting.match((candidate) => candidate.url === url);
      expect(request).toBeDefined();
      request?.flush(body);

      return request as TestRequest;
    });

  const load = async (sessionDate: string): Promise<TestRequest> => {
    TestBed.tick();
    const intradayRequest = await flushWhenSeen('/api/history/intraday', intraday);
    await flushWhenSeen('/api/portfolio', portfolio(sessionDate));
    await flushWhenSeen('/api/portfolio/performance', {});
    await flushWhenSeen('/api/holdings', []);
    await TestBed.inject(ApplicationRef).whenStable();

    return intradayRequest;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(), PortfolioStore],
    });
    store = TestBed.inject(PortfolioStore);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting
      .match(() => true)
      .filter((request) => !request.cancelled)
      .forEach((request) => request.flush({}));
  });

  it('should request the intraday history without a date', async () => {
    const request = await load('2026-08-21');

    expect(request.request.params.has('date')).toBe(false);
  });

  it('should be undefined until the portfolio is loaded', () => {
    expect(store.session()).toBeUndefined();
  });

  it('should name the session day when it is in the past', async () => {
    await load('2026-08-21');

    expect(store.session()).toBe('2026-08-21');
  });

  it('should be undefined when the session is today', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });

    try {
      vi.setSystemTime(new Date('2026-08-21T12:00:00Z'));
      await load('2026-08-21');

      expect(store.session()).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });
});
