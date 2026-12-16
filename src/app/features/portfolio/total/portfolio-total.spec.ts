import { LOCALE_ID, provideZonelessChangeDetection, signal } from '@angular/core';
import { provideRouter } from '@angular/router';

import { UI_AMOUNT_MASKED } from '@joanroucoux/cairn-ui/amount';
import type { ChartPoint } from '@joanroucoux/cairn-ui/line-chart';
import { type RenderResult, render, screen } from '@testing-library/angular';
import { userEvent } from '@testing-library/user-event';

import type { PortfolioResponse } from '@core/api-client/cairnAPI.schemas';

import { chartFormats } from '@shared/chart/chart-formats';
import { getTranslocoTestingModule } from '@shared/testing/transloco-testing';

import { PortfolioTotal } from './portfolio-total';

const portfolio = {
  totalEur: 152318.64,
  dayChangeEur: 412.56,
  dayChangeRatio: 0.003,
  unrealizedGainEur: 21846.9,
  unrealizedGainRatio: 0.1534,
  staleCount: 0,
} as unknown as PortfolioResponse;

const points: ChartPoint[] = [
  { t: Date.UTC(2026, 7, 25), v: 140000 },
  { t: Date.UTC(2026, 8, 25), v: 152318.64 },
];
const scrubbed: ChartPoint = { t: Date.UTC(2026, 8, 10), v: 154000 };

describe('PortfolioTotal', () => {
  const renderComponent = async (inputs: {
    state?: 'loading' | 'error' | 'empty' | 'ready';
    portfolio?: PortfolioResponse;
    masked?: boolean;
    activePoint?: ChartPoint | null;
    points?: ChartPoint[];
  }): Promise<RenderResult<PortfolioTotal>> => {
    return render(PortfolioTotal, {
      imports: [getTranslocoTestingModule()],
      inputs: {
        state: inputs.state ?? 'ready',
        portfolio: inputs.portfolio,
        activePoint: inputs.activePoint ?? null,
        points: inputs.points ?? points,
        formats: chartFormats('fr-FR', inputs.masked ?? false, '1m'),
      },
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'fr-FR' },
        { provide: UI_AMOUNT_MASKED, useValue: signal(inputs.masked ?? false) },
      ],
    });
  };

  it('should show the total through ui-amount', async () => {
    await renderComponent({ portfolio });

    expect(await screen.findByTestId('total-figure')).toHaveTextContent('152 318,64 €');
  });

  it('should show the day change and its ratio together, with a separate label', async () => {
    await renderComponent({ portfolio });

    expect(await screen.findByText('+412,56 €', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('+0,30 %', { exact: false })).toBeInTheDocument();
  });

  it('should hide only the euro figure of the day change when amounts are masked', async () => {
    await renderComponent({ portfolio, masked: true });

    expect(screen.queryByText('+412,56 €', { exact: false })).not.toBeInTheDocument();
    expect(await screen.findByText('+0,30 %', { exact: false })).toBeInTheDocument();
  });

  it('should separate each amount from its ratio while amounts are visible', async () => {
    await renderComponent({ portfolio });

    expect(await screen.findByTestId('total-value')).toHaveTextContent(/412,56 €\s*·\s*\+0,30 %/);
    expect(screen.getByTestId('total-value')).toHaveTextContent(/21 846,90 €\s*·\s*\+15,34 %/);
  });

  it('should drop the separators with the amounts when they are masked', async () => {
    await renderComponent({ portfolio, masked: true });

    const total = await screen.findByTestId('total-value');

    expect(total).toHaveTextContent('+0,30 %');
    expect(total).not.toHaveTextContent('·');
  });

  it('should show the unrealized gain and its ratio', async () => {
    await renderComponent({ portfolio });

    expect(await screen.findByText('+21 846,90 €', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('+15,34 %', { exact: false })).toBeInTheDocument();
  });

  it('should link to the holdings only when staleCount is positive', async () => {
    await renderComponent({ portfolio: { ...portfolio, staleCount: 1 } });

    const link = await screen.findByTestId('stale-link');
    expect(link).toHaveAttribute('href', '/holdings');
  });

  it('should not link to stale holdings when staleCount is zero', async () => {
    await renderComponent({ portfolio });

    expect(screen.queryByTestId('stale-link')).not.toBeInTheDocument();
  });

  it('should say nothing about lines left out when there are none', async () => {
    await renderComponent({ portfolio: { ...portfolio, unvaluedCount: 0, nonEurCount: 0 } });

    await screen.findByTestId('total-value');

    expect(screen.queryByTestId('total-excluded')).not.toBeInTheDocument();
    expect(screen.queryByTestId('total-excluded-mobile')).not.toBeInTheDocument();
  });

  it('should say how many unpriced lines the total leaves out', async () => {
    await renderComponent({ portfolio: { ...portfolio, unvaluedCount: 1, nonEurCount: 0 } });

    expect(await screen.findByTestId('total-excluded-mobile')).toHaveTextContent('Excluded.noQuote_one');
    expect(screen.getByTestId('total-excluded')).toHaveTextContent('Excluded.noQuote_one');
  });

  it('should keep the desktop caption beside the stale link', async () => {
    await renderComponent({ portfolio: { ...portfolio, staleCount: 1, unvaluedCount: 1 } });

    const link = await screen.findByTestId('stale-link');

    expect(link.parentElement?.parentElement).toContainElement(screen.getByTestId('total-excluded'));
  });

  it('should say "hors N lignes" once a non-EUR line is among them, counting both', async () => {
    await renderComponent({ portfolio: { ...portfolio, unvaluedCount: 1, nonEurCount: 1 } });

    expect(await screen.findByTestId('total-excluded')).toHaveTextContent('Excluded.lines_other');
  });

  it('should show a skeleton while loading', async () => {
    await renderComponent({ state: 'loading' });

    expect(await screen.findByTestId('total-loading')).toBeInTheDocument();
  });

  it('should show an error with a working retry', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(PortfolioTotal, {
      imports: [getTranslocoTestingModule()],
      inputs: { state: 'error' },
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'fr-FR' },
        { provide: UI_AMOUNT_MASKED, useValue: signal(false) },
      ],
    });
    const retried = vi.fn();
    fixture.componentInstance.retry.subscribe(retried);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'portfolio.error.retry' }));

    expect(retried).toHaveBeenCalledOnce();
  });

  it('should show the scrubbed value in place of the total', async () => {
    await renderComponent({ portfolio, activePoint: scrubbed });

    expect(await screen.findByTestId('total-figure')).toHaveTextContent('154 000,00 €');
  });

  it('should replace the day change with the change since the range start and the point date', async () => {
    await renderComponent({ portfolio, activePoint: scrubbed });

    const change = await screen.findByTestId('total-scrub-change');

    expect(change).toHaveTextContent(/\+14 000,00 €\s*·\s*\+10,00 %/);
    expect(change).toHaveTextContent('10 sept.');
    expect(screen.queryByText('+412,56 €', { exact: false })).not.toBeInTheDocument();
  });

  it('should keep the unrealized gain while scrubbing', async () => {
    await renderComponent({ portfolio, activePoint: scrubbed });

    expect(await screen.findByText('+21 846,90 €', { exact: false })).toBeInTheDocument();
  });

  it('should keep the scrubbed value and its change masked when amounts are hidden', async () => {
    await renderComponent({ portfolio, activePoint: scrubbed, masked: true });

    const figure = await screen.findByTestId('total-figure');
    const change = await screen.findByTestId('total-scrub-change');

    expect(figure).not.toHaveTextContent('154');
    expect(change).not.toHaveTextContent('14 000');
    expect(change).toHaveTextContent('+10,00 %');
  });

  it('should restore the live total and the day change when the scrub ends', async () => {
    const { fixture } = await renderComponent({ portfolio, activePoint: scrubbed });
    await screen.findByTestId('total-scrub-change');

    fixture.componentRef.setInput('activePoint', null);

    await vi.waitFor(() => expect(screen.getByTestId('total-figure')).toHaveTextContent('152 318,64 €'));
    expect(screen.queryByTestId('total-scrub-change')).not.toBeInTheDocument();
    expect(screen.getByText('+412,56 €', { exact: false })).toBeInTheDocument();
  });

  it('should render the figure in hero size with subdued cents', async () => {
    await renderComponent({ portfolio });

    const figure = await screen.findByTestId('total-figure');

    expect(figure).toHaveClass('text-hero');
    expect(figure.querySelector('ui-amount')).toHaveTextContent('152 318,64 €');
    expect(figure.querySelectorAll('ui-amount span').length).toBeGreaterThan(1);
  });

  it('should drop the ratio and its separator when the range starts at zero', async () => {
    await renderComponent({
      portfolio,
      activePoint: { t: Date.UTC(2026, 8, 10), v: 50 },
      points: [
        { t: Date.UTC(2026, 7, 25), v: 0 },
        { t: Date.UTC(2026, 8, 25), v: 100 },
      ],
    });

    const change = await screen.findByTestId('total-scrub-change');

    expect(change).toHaveTextContent('+50,00 €');
    expect(change).not.toHaveTextContent('%');
    expect(change).not.toHaveTextContent('·');
  });

  it('should reserve the hero line height for the figure skeleton', async () => {
    await renderComponent({ state: 'loading' });

    const wrapper = (await screen.findByTestId('total-loading')).firstElementChild;

    expect(wrapper).toHaveClass('text-hero', 'h-lh');
  });
});
