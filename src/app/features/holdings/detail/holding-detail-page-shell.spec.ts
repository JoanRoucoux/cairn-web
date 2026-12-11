import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterOutlet } from '@angular/router';

import { provideTranslocoScope } from '@jsverse/transloco';
import { render, screen } from '@testing-library/angular';

import { getTranslocoTestingModule } from '@shared/testing/transloco-testing';

import { HoldingChanges } from '../holding-changes';
import { HoldingDetailPage } from './holding-detail-page';

@Component({ selector: 'app-test-host', imports: [RouterOutlet], template: '<router-outlet />' })
class TestHost {}

@Component({ selector: 'app-stub-list', template: 'list' })
class StubList {}

describe('HoldingDetailPage shell', () => {
  let httpTesting: HttpTestingController;

  const renderPage = async (): Promise<void> => {
    await render(TestHost, {
      imports: [getTranslocoTestingModule()],
      routes: [
        { path: 'holdings', component: StubList },
        { path: 'holdings/:holdingId', component: HoldingDetailPage, title: 'pageTitle.holdingDetail' },
      ],
      initialRoute: 'holdings/h1',
      providers: [
        HoldingChanges,
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'en-GB' },
        provideTranslocoScope('holdings'),
      ],
    });
    httpTesting = TestBed.inject(HttpTestingController);
  };

  afterEach(() => httpTesting.verify());

  it('should keep the back link and a loading status while the holdings load', async () => {
    await renderPage();

    expect(screen.getByTestId('holding-detail-back')).toHaveAttribute('href', '/holdings');
    expect(await screen.findByRole('status')).toHaveTextContent('holdings.loading');
    await vi.waitFor(() => expect(document.querySelector('ui-skeleton')).not.toBeNull());
    httpTesting.expectOne('/api/holdings').flush([]);
  });

  it('should open the mobile page below the iPhone status bar', async () => {
    await renderPage();

    expect(screen.getByRole('article')).toHaveClass('top-[env(safe-area-inset-top)]');
    httpTesting.expectOne('/api/holdings').flush([]);
  });

  it('should pad the phone scroller by the action bar token, not a fixed length', async () => {
    await renderPage();
    httpTesting.expectOne('/api/holdings').flush([
      {
        id: 'h1',
        instrumentId: 'i1',
        instrumentName: 'Contoso Index Fund',
        accountName: 'Northwind PEA',
        accountType: 'PEA',
        assetClass: 'ETF',
        quantity: 10,
        priceSource: 'YAHOO',
        stale: false,
      },
    ]);

    const scroller = await screen.findByRole('article');
    await vi.waitFor(() => expect(scroller).toHaveClass('pb-[calc(var(--action-bar-height,0px)+1rem)]'));
    expect(scroller).not.toHaveClass('pb-25');
    httpTesting.match((request) => request.url.includes('/quotes')).forEach((request) => request.flush([]));
  });

  it('should tell the user when the holdings could not be loaded', async () => {
    await renderPage();
    httpTesting.expectOne('/api/holdings').flush('boom', { status: 500, statusText: 'Server error' });

    expect(await screen.findByRole('alert')).toHaveTextContent('holdings.error');
    expect(screen.getByTestId('holding-detail-back')).toHaveAttribute('href', '/holdings');
  });
});
