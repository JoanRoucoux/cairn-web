import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { provideTranslocoScope } from '@jsverse/transloco';
import { render, screen } from '@testing-library/angular';

import { getTranslocoTestingModule } from '@shared/testing/transloco-testing';

import { AccountListPage } from './account-list-page';
import { AccountListStore } from './account-list-store';

const northwind = { id: 'a1', name: 'Northwind PEA', type: 'PEA', institution: 'Northwind Bank' };

describe('AccountListPage total', () => {
  let httpTesting: HttpTestingController;

  const renderPage = async (): Promise<void> => {
    await render(AccountListPage, {
      imports: [getTranslocoTestingModule()],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'fr-FR' },
        provideTranslocoScope('accounts'),
        AccountListStore,
      ],
    });
    httpTesting = TestBed.inject(HttpTestingController);
  };

  const answer = (): void => {
    httpTesting.expectOne('/api/accounts').flush([northwind]);
    httpTesting
      .expectOne('/api/portfolio')
      .flush({ totalEur: 1500, unvaluedCount: 0, nonEurCount: 0, byAssetClass: [], byAccount: [], holdings: [] });
  };

  afterEach(() => httpTesting.verify());

  it('should render the total as a hero figure with subdued cents', async () => {
    await renderPage();
    answer();

    const figure = await screen.findByTestId('accounts-total-figure');

    expect(figure).toHaveClass('text-hero');
    expect(figure).toHaveTextContent(/1[^0-9]500,00/);
    expect(figure.querySelectorAll('ui-amount span').length).toBeGreaterThan(1);
    expect(figure.closest('ui-card')).toBeNull();
  });

  it('should label the total above the figure, the count below it', async () => {
    await renderPage();
    answer();

    const figure = await screen.findByTestId('accounts-total-figure');
    const label = screen.getByTestId('accounts-total-label');
    const summary = screen.getByTestId('accounts-summary');

    expect(label).toHaveTextContent('accounts.total');
    expect(label).toHaveClass('text-label', 'font-medium');
    expect(label.compareDocumentPosition(figure) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(figure.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('should show a hero skeleton for the total while loading', async () => {
    await renderPage();

    expect(await screen.findByTestId('accounts-total-skeleton')).toBeInTheDocument();
    expect(screen.queryByTestId('accounts-total-figure')).not.toBeInTheDocument();

    answer();
  });

  it('should reserve the hero line height for the figure skeleton', async () => {
    await renderPage();

    expect(await screen.findByTestId('accounts-total-skeleton')).toHaveClass('text-hero', 'h-lh');

    answer();
  });
});
