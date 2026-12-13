import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LOCALE_ID, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { UI_AMOUNT_MASKED } from '@joanroucoux/cairn-ui/amount';
import type { ChartPoint } from '@joanroucoux/cairn-ui/line-chart';
import { provideTranslocoScope } from '@jsverse/transloco';
import { type RenderResult, render, screen } from '@testing-library/angular';
import { userEvent } from '@testing-library/user-event';

import type { HistoryResponse, IntradayHistoryResponse, PortfolioResponse } from '@core/api-client/cairnAPI.schemas';

import { getTranslocoTestingModule } from '@shared/testing/transloco-testing';

import { PortfolioCurve } from './curve/portfolio-curve';
import { PortfolioEnvelopes } from './envelopes/portfolio-envelopes';
import { PortfolioPage } from './portfolio-page';
import { PortfolioStore } from './portfolio-store';

const portfolio = {
  totalEur: 152318.64,
  dayChangeEur: -396.07,
  dayChangeRatio: -0.0026,
  unrealizedGainEur: null,
  unrealizedGainRatio: null,
  staleCount: 2,
  generatedAt: '2026-08-21T20:00:00Z',
  byAssetClass: [],
  byAccount: [],
  holdings: [{ id: 'h1' }],
} as unknown as PortfolioResponse;

const holdings = [
  {
    id: 'h1',
    instrumentName: 'Amundi MSCI World',
    accountName: 'PEA',
    marketValueEur: 100,
    dayChangeEur: 12.5,
    dayChangeRatio: 0.0125,
  },
];

const performance = {
  range: '1d',
  from: '2026-08-21',
  to: '2026-08-21',
  reconstructed: false,
  lastPriceAt: '2026-08-21T16:32:00Z',
  total: { valueEur: 152318.64, changeEur: -396.07, changeRatio: -0.0026 },
  byEnvelope: [{ accountType: 'PEA', valueEur: 152318.64, share: 1, changeEur: -396.07, changeRatio: -0.0026 }],
};

const intraday: IntradayHistoryResponse = {
  date: '2026-08-21',
  points: [
    { at: '2026-08-21T08:00:00Z', totalEur: 278859.43 },
    { at: '2026-08-21T16:00:00Z', totalEur: 152318.64 },
  ],
};

const history: HistoryResponse = {
  mode: 'constant-mix',
  reconstructed: false,
  points: [
    { date: '2026-08-20', totalEur: 278859.43 },
    { date: '2026-08-21', totalEur: 152318.64 },
  ],
};
const emptyHistory: HistoryResponse = { mode: 'constant-mix', reconstructed: false, points: [] };

describe('PortfolioPage', () => {
  let httpTesting: HttpTestingController;

  const masked = signal(false);

  const renderPage = async (
    respondToPortfolio: (request: ReturnType<HttpTestingController['expectOne']>) => void = (request) =>
      request.flush(portfolio),
    respondToPerformance: (request: ReturnType<HttpTestingController['expectOne']>) => void = (request) =>
      request.flush(performance),
    respondToHistory: (request: ReturnType<HttpTestingController['expectOne']>) => void = (request) =>
      request.flush(intraday),
    respondToHoldings: (request: ReturnType<HttpTestingController['expectOne']>) => void = (request) =>
      request.flush(holdings),
  ): Promise<RenderResult<PortfolioPage>> => {
    const rendered = await render(PortfolioPage, {
      imports: [getTranslocoTestingModule()],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'en-GB' },
        provideTranslocoScope('portfolio'),
        PortfolioStore,
        { provide: UI_AMOUNT_MASKED, useValue: masked },
      ],
    });
    httpTesting = TestBed.inject(HttpTestingController);
    respondToPortfolio(httpTesting.expectOne((request) => request.url === '/api/portfolio'));
    respondToHoldings(httpTesting.expectOne((request) => request.url === '/api/holdings'));
    await vi.waitFor(() =>
      respondToHistory(httpTesting.expectOne((request) => request.url === '/api/history/intraday')),
    );
    await vi.waitFor(() =>
      respondToPerformance(httpTesting.expectOne((request) => request.url === '/api/portfolio/performance')),
    );

    return rendered;
  };

  afterEach(() => {
    masked.set(false);
    httpTesting.verify();
  });

  it('should display the total portfolio value', async () => {
    await renderPage();

    expect(await screen.findByTestId('total-value')).toHaveTextContent('€152,318.64');
  });

  it('should display one envelope row per envelope', async () => {
    await renderPage();

    expect(await screen.findByText('enums.accountType.PEA')).toBeInTheDocument();
  });

  it('should render the curve', async () => {
    await renderPage();

    expect(await screen.findByRole('img')).toBeInTheDocument();
  });

  it('should render the movers', async () => {
    await renderPage();

    expect((await screen.findAllByText('Amundi MSCI World')).length).toBeGreaterThan(0);
  });

  it('should render only portfolio-empty when the portfolio has no holding', async () => {
    await renderPage((request) => request.flush({ ...portfolio, holdings: [] }));

    expect(await screen.findByText('portfolio.empty.title')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('should show only the total block in error when the portfolio call fails, keeping the others', async () => {
    await renderPage((request) => request.flush(null, { status: 500, statusText: 'Server Error' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('portfolio.total.error');
    expect(await screen.findByRole('img')).toBeInTheDocument();
    expect(await screen.findByText('enums.accountType.PEA')).toBeInTheDocument();
    expect((await screen.findAllByText('Amundi MSCI World')).length).toBeGreaterThan(0);
  });

  it('should show only the movers block in error when the holdings call fails, keeping the total', async () => {
    await renderPage(undefined, undefined, undefined, (request) =>
      request.flush(null, { status: 500, statusText: 'Server Error' }),
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('portfolio.movers.error');
    expect(await screen.findByTestId('total-value')).toBeInTheDocument();
  });

  it('should show the page-level error only when every call fails', async () => {
    await renderPage(
      (request) => request.flush(null, { status: 500, statusText: 'Server Error' }),
      (request) => request.flush(null, { status: 500, statusText: 'Server Error' }),
      (request) => request.flush(null, { status: 500, statusText: 'Server Error' }),
      (request) => request.flush(null, { status: 500, statusText: 'Server Error' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('portfolio.pageError');
    expect(screen.getByRole('alert').closest('ui-alert')).not.toHaveClass('ui-enter-fade');
  });

  it('should recover a failed block once its retry is pressed', async () => {
    const user = userEvent.setup();
    await renderPage((request) => request.flush(null, { status: 500, statusText: 'Server Error' }));

    await user.click(await screen.findByRole('button', { name: 'portfolio.error.retry' }));

    httpTesting.expectOne((request) => request.url === '/api/portfolio').flush(portfolio);
    await vi.waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('should open on the one-day range, requesting its intraday history and performance', async () => {
    await renderPage(undefined, (request) => {
      expect(request.request.params.get('range')).toBe('1d');
      request.flush(performance);
    });

    expect(await screen.findByRole('radio', { name: 'chart.range.1d' })).toBeChecked();
  });

  it('should request the constant-mix history and the performance for a picked multi-day range', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(await screen.findByRole('radio', { name: 'chart.range.1m' }));

    await vi.waitFor(() => {
      const pending = httpTesting.match((request) => request.url === '/api/history');
      expect(pending).toHaveLength(1);
      pending[0]?.flush(history);
    });
    await vi.waitFor(() => {
      const pending = httpTesting.match((request) => request.url === '/api/portfolio/performance');
      expect(pending).toHaveLength(1);
      expect(pending[0]?.request.params.get('range')).toBe('1m');
      pending[0]?.flush({ ...performance, range: '1m' });
    });
  });

  it('should request the constant-mix history and the performance for a picked range beyond one day', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(await screen.findByRole('radio', { name: 'chart.range.max' }));

    await vi.waitFor(() => {
      const pending = httpTesting.match((request) => request.url === '/api/history');
      expect(pending).toHaveLength(1);
      pending[0]?.flush(emptyHistory);
    });
    await vi.waitFor(() => {
      const pending = httpTesting.match((request) => request.url === '/api/portfolio/performance');
      expect(pending).toHaveLength(1);
      pending[0]?.flush({ ...performance, range: 'max' });
    });
  });

  it('should date the Max range from its first point, on the curve and on the envelopes', async () => {
    const user = userEvent.setup();
    const { fixture } = await renderPage();
    const since = (type: typeof PortfolioCurve | typeof PortfolioEnvelopes): string | null =>
      (fixture.debugElement.query(By.directive(type)).componentInstance as PortfolioCurve | PortfolioEnvelopes).since();

    expect(since(PortfolioCurve)).toBeNull();

    await user.click(await screen.findByRole('radio', { name: 'chart.range.max' }));
    await vi.waitFor(() =>
      httpTesting
        .expectOne((request) => request.url === '/api/history')
        .flush({
          ...history,
          points: [
            { date: '2019-03-01', totalEur: 80000 },
            { date: '2026-08-21', totalEur: 152318.64 },
          ],
        }),
    );
    await vi.waitFor(() =>
      httpTesting
        .expectOne((request) => request.url === '/api/portfolio/performance')
        .flush({ ...performance, range: 'max' }),
    );

    await vi.waitFor(() => expect(since(PortfolioCurve)).toBe('March 2019'));
    expect(since(PortfolioEnvelopes)).toBe('March 2019');
  });

  it('should leave the Max range undated while it has no point', async () => {
    const user = userEvent.setup();
    const { fixture } = await renderPage();

    await user.click(await screen.findByRole('radio', { name: 'chart.range.max' }));
    await vi.waitFor(() => httpTesting.expectOne((request) => request.url === '/api/history').flush(emptyHistory));
    await vi.waitFor(() =>
      httpTesting
        .expectOne((request) => request.url === '/api/portfolio/performance')
        .flush({ ...performance, range: 'max' }),
    );

    await vi.waitFor(() =>
      expect(
        (fixture.debugElement.query(By.directive(PortfolioEnvelopes)).componentInstance as PortfolioEnvelopes).range(),
      ).toBe('max'),
    );
    expect(
      (fixture.debugElement.query(By.directive(PortfolioEnvelopes)).componentInstance as PortfolioEnvelopes).since(),
    ).toBeNull();
  });

  it('should retry only the history call when the curve alone failed', async () => {
    const user = userEvent.setup();
    await renderPage(undefined, undefined, (request) =>
      request.flush(null, { status: 500, statusText: 'Server Error' }),
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('portfolio.curve.error');

    await user.click(screen.getByRole('button', { name: 'portfolio.error.retry' }));

    httpTesting.expectOne((request) => request.url === '/api/history/intraday').flush(intraday);
    await vi.waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('should recover once the movers block retry is pressed', async () => {
    const user = userEvent.setup();
    await renderPage(undefined, undefined, undefined, (request) =>
      request.flush(null, { status: 500, statusText: 'Server Error' }),
    );

    await user.click(await screen.findByRole('button', { name: 'portfolio.error.retry' }));

    httpTesting.expectOne((request) => request.url === '/api/holdings').flush(holdings);
    await vi.waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('should retry only the performance call when the envelopes alone failed', async () => {
    const user = userEvent.setup();
    await renderPage(undefined, (request) => request.flush(null, { status: 500, statusText: 'Server Error' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('portfolio.envelopes.error');

    await user.click(screen.getByRole('button', { name: 'portfolio.error.retry' }));

    httpTesting.expectOne((request) => request.url === '/api/portfolio/performance').flush(performance);
    await vi.waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('should put the hero on the ground, outside any card, across the whole grid', async () => {
    await renderPage();

    const hero = await screen.findByTestId('portfolio-hero');

    expect(hero).toHaveClass('xl:col-span-2');
    expect(hero.closest('ui-card')).toBeNull();
    expect(hero).toContainElement(screen.getByTestId('total-value'));
    expect(hero).toContainElement(screen.getByRole('img'));
  });

  it('should keep one order, hero then envelopes then movers, in a single column below xl and two columns from xl', async () => {
    await renderPage();

    const hero = await screen.findByTestId('portfolio-hero');
    const envelopes = screen.getByTestId('portfolio-envelopes');
    const movers = screen.getByTestId('portfolio-movers');

    expect(hero.compareDocumentPosition(envelopes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(envelopes.compareDocumentPosition(movers) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(hero.parentElement).toHaveClass('grid-cols-1', 'xl:grid-cols-[1fr_2fr]');
    expect(movers.className).not.toMatch(/order-|col-start|row-start/);
    expect(envelopes.className).not.toMatch(/order-|col-start|row-start/);
  });

  const scrub = (rendered: RenderResult<PortfolioPage>, point: ChartPoint | null): void => {
    const curve = rendered.fixture.debugElement.query(By.directive(PortfolioCurve)).componentInstance as PortfolioCurve;
    curve.activeChange.emit(point);
    rendered.fixture.detectChanges();
  };

  it('should show the scrubbed value in the headline and restore the live total on release', async () => {
    const rendered = await renderPage();
    await screen.findByRole('img');

    scrub(rendered, { t: Date.UTC(2026, 7, 20), v: 200000 });

    await vi.waitFor(() => expect(screen.getByTestId('total-figure')).toHaveTextContent('€200,000.00'));
    expect(screen.getByTestId('total-scrub-change')).toHaveTextContent('−€78,859.43');

    scrub(rendered, null);

    await vi.waitFor(() => expect(screen.getByTestId('total-figure')).toHaveTextContent('€152,318.64'));
    expect(screen.queryByTestId('total-scrub-change')).not.toBeInTheDocument();
  });

  it('should keep the scrubbed headline masked when amounts are hidden', async () => {
    masked.set(true);
    const rendered = await renderPage();
    await screen.findByRole('img');

    scrub(rendered, { t: Date.UTC(2026, 7, 20), v: 200000 });

    await vi.waitFor(() => expect(screen.getByTestId('total-scrub-change')).toBeInTheDocument());
    expect(screen.getByTestId('total-figure')).not.toHaveTextContent('200');
    expect(screen.getByTestId('total-scrub-change')).not.toHaveTextContent('78');
  });
});
