import { LOCALE_ID, provideZonelessChangeDetection, signal } from '@angular/core';
import { provideRouter } from '@angular/router';

import { UI_AMOUNT_MASKED } from '@joanroucoux/cairn-ui/amount';
import { render, screen } from '@testing-library/angular';
import { userEvent } from '@testing-library/user-event';

import type { PortfolioResponse } from '@core/api-client/cairnAPI.schemas';

import { getTranslocoTestingModule } from '@shared/testing/transloco-testing';

import { PortfolioTotal } from './portfolio-total';

const portfolio = {
  totalEur: 152318.64,
  dayChangeEur: 412.56,
  dayChangeRatio: 0.003,
  unrealizedGainEur: 21846.9,
  unrealizedGainRatio: 0.1534,
  staleCount: 0,
  sessionDate: '2026-08-21',
} as unknown as PortfolioResponse;

describe('PortfolioTotal', () => {
  const renderComponent = async (inputs: {
    state?: 'loading' | 'error' | 'empty' | 'ready';
    portfolio?: PortfolioResponse;
    session?: string;
    masked?: boolean;
  }): Promise<void> => {
    await render(PortfolioTotal, {
      imports: [getTranslocoTestingModule()],
      inputs: { state: inputs.state ?? 'ready', portfolio: inputs.portfolio, session: inputs.session },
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

    expect(await screen.findByText('152 318,64 €')).toBeInTheDocument();
  });

  it('should show the day change and its ratio together, with a separate label', async () => {
    await renderComponent({ portfolio });

    expect(await screen.findByText('+412,56 €', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('+0,30 %', { exact: false })).toBeInTheDocument();
  });

  it('should say today next to the day change when there is no session to name', async () => {
    await renderComponent({ portfolio });

    expect(await screen.findByText('portfolio.total.today')).toBeInTheDocument();
    expect(screen.queryByText('portfolio.total.session')).not.toBeInTheDocument();
  });

  it('should name the session instead of today when the last session is in the past', async () => {
    await renderComponent({ portfolio, session: 'Fri, 4 Dec' });

    expect(await screen.findByText('portfolio.total.session')).toBeInTheDocument();
    expect(screen.queryByText('portfolio.total.today')).not.toBeInTheDocument();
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
});
