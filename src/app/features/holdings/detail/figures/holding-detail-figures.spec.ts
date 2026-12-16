import { LOCALE_ID, provideZonelessChangeDetection, signal } from '@angular/core';

import { UI_AMOUNT_MASKED } from '@joanroucoux/cairn-ui/amount';
import type { ChartPoint } from '@joanroucoux/cairn-ui/line-chart';
import { type RenderResult, render, screen } from '@testing-library/angular';

import type { HoldingResponse } from '@core/api-client/cairnAPI.schemas';

import { chartFormats } from '@shared/chart/chart-formats';
import { getTranslocoTestingModule } from '@shared/testing/transloco-testing';

import { HoldingDetailFigures } from './holding-detail-figures';

const holding = {
  marketValueEur: 330,
  unrealizedGainEur: 63,
  unrealizedGainRatio: 0.2,
  dayChangeEur: 1,
  dayChangeRatio: 0.003,
} as HoldingResponse;

const points: ChartPoint[] = [
  { t: Date.UTC(2026, 7, 25), v: 300 },
  { t: Date.UTC(2026, 8, 25), v: 330 },
];
const scrubbed: ChartPoint = { t: Date.UTC(2026, 8, 10), v: 360 };

describe('HoldingDetailFigures', () => {
  const renderFigures = async (
    masked: boolean,
    activePoint: ChartPoint | null = null,
    range: ChartPoint[] = points,
  ): Promise<RenderResult<HoldingDetailFigures>> =>
    render(HoldingDetailFigures, {
      imports: [getTranslocoTestingModule()],
      inputs: { holding, activePoint, points: range, formats: chartFormats('en-GB', masked, '1m') },
      providers: [
        provideZonelessChangeDetection(),
        { provide: LOCALE_ID, useValue: 'en-GB' },
        { provide: UI_AMOUNT_MASKED, useValue: signal(masked) },
      ],
    });

  it('should separate the gain and the day change from their ratio while amounts are visible', async () => {
    const { container } = await renderFigures(false);

    expect(container).toHaveTextContent(/63\.00\s*·\s*\+20\.00%/);
    expect(container).toHaveTextContent(/1\.00\s*·\s*\+0\.30%/);
  });

  it('should drop the separators with the amounts when they are masked', async () => {
    const { container } = await renderFigures(true);

    expect(container).toHaveTextContent('+20.00%');
    expect(container).toHaveTextContent('+0.30%');
    expect(container).not.toHaveTextContent('·');
  });

  it('should show the value in hero size with subdued cents', async () => {
    await renderFigures(false);

    const figure = screen.getByTestId('holding-figure');

    expect(figure).toHaveClass('text-hero');
    expect(figure).toHaveTextContent('€330.00');
    expect(figure.querySelectorAll('ui-amount span').length).toBeGreaterThan(1);
  });

  it('should show the scrubbed value and the change since the range start with the point date', async () => {
    await renderFigures(false, scrubbed);

    expect(screen.getByTestId('holding-figure')).toHaveTextContent('€360.00');

    const change = screen.getByTestId('holding-scrub-change');

    expect(change).toHaveTextContent(/\+€60\.00\s*·\s*\+20\.00%/);
    expect(change).toHaveTextContent('10 Sept');
    expect(screen.queryByText('holdings.detail.today')).not.toBeInTheDocument();
  });

  it('should keep the scrubbed value masked when amounts are hidden', async () => {
    await renderFigures(true, scrubbed);

    expect(screen.getByTestId('holding-figure')).not.toHaveTextContent('360');
    expect(screen.getByTestId('holding-scrub-change')).not.toHaveTextContent('60.00');
    expect(screen.getByTestId('holding-scrub-change')).toHaveTextContent('+20.00%');
  });

  it('should restore the live value and the day change when the scrub ends', async () => {
    const { fixture } = await renderFigures(false, scrubbed);

    fixture.componentRef.setInput('activePoint', null);

    await vi.waitFor(() => expect(screen.getByTestId('holding-figure')).toHaveTextContent('€330.00'));
    expect(screen.queryByTestId('holding-scrub-change')).not.toBeInTheDocument();
    expect(screen.getByText('holdings.detail.today')).toBeInTheDocument();
  });

  it('should drop the ratio and its separator when the range starts at zero', async () => {
    await renderFigures(false, { t: Date.UTC(2026, 8, 10), v: 50 }, [
      { t: Date.UTC(2026, 7, 25), v: 0 },
      { t: Date.UTC(2026, 8, 25), v: 100 },
    ]);

    const change = screen.getByTestId('holding-scrub-change');

    expect(change).toHaveTextContent('+€50.00');
    expect(change).not.toHaveTextContent('%');
    expect(change).not.toHaveTextContent('·');
  });

  it('should align the figure digits with the other heroes', async () => {
    await renderFigures(false);

    expect(screen.getByTestId('holding-figure').querySelector('.tabular-nums')).toBeNull();
  });
});
