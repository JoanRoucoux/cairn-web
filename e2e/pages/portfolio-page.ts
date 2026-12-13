import { type Locator, type Page } from '@playwright/test';

export class PortfolioPageObject {
  readonly staleLink: Locator;
  readonly ranges: Locator;
  readonly totalValue: Locator;
  readonly envelopeRows: Locator;
  readonly chart: Locator;
  readonly cursorDate: Locator;
  readonly scrubChange: Locator;
  readonly totalFigure: Locator;
  readonly moversList: Locator;
  readonly moversTable: Locator;
  readonly hideAmounts: Locator;

  constructor(private readonly page: Page) {
    this.staleLink = page.getByTestId('stale-link');
    this.ranges = page.getByRole('radio');
    this.totalValue = page.getByTestId('total-value');
    this.envelopeRows = page.getByRole('listitem');
    this.chart = page.getByRole('img', { name: /net worth|patrimoine/i });
    this.cursorDate = page.locator('[data-chart-cursor-date]');
    this.scrubChange = page.getByTestId('total-scrub-change');
    this.totalFigure = page.getByTestId('total-figure');
    this.moversList = page.getByTestId('movers-list');
    this.moversTable = page.getByTestId('movers-table');
    this.hideAmounts = page.getByTestId('hide-amounts');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  async pickRange(label: string): Promise<void> {
    await this.page.getByRole('radio', { name: label }).click();
  }
}
