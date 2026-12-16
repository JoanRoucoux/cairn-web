import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type ActivatedRoute, Router, provideRouter } from '@angular/router';

import { UiToasts } from '@joanroucoux/cairn-ui/toast';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { getTranslocoTestingModule } from '@shared/testing/transloco-testing';

import { AppShell, deepestData } from './app-shell';

@Component({ selector: 'app-stub', template: '' })
class StubPage {}

const renderShell = (routes: Parameters<typeof provideRouter>[0] = []): ReturnType<typeof render<AppShell>> =>
  render(AppShell, {
    imports: [getTranslocoTestingModule()],
    providers: [
      provideZonelessChangeDetection(),
      provideRouter(routes),
      provideHttpClient(),
      provideHttpClientTesting(),
    ],
  });

const settleSession = async (): Promise<void> => {
  const http = TestBed.inject(HttpTestingController);

  (await vi.waitFor(() => http.expectOne('/api/session'))).flush({
    displayName: 'Alex Martin',
    initials: 'AM',
    username: 'alex',
    signInMethod: 'PASSKEY',
  });
  (await vi.waitFor(() => http.expectOne('/api/session/preferences'))).flush({ language: 'fr', theme: 'system' });
};

describe('deepestData', () => {
  it('falls back to an empty record when a child route has not attached its snapshot yet', () => {
    const partiallyActivated = { firstChild: null } as unknown as ActivatedRoute;

    expect(deepestData(partiallyActivated)).toEqual({});
  });
});

describe('AppShell', () => {
  beforeEach(() => localStorage.clear());

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should take the logo back to the portfolio', async () => {
    const user = userEvent.setup();
    await renderShell([
      { path: '', component: StubPage },
      { path: 'lignes', component: StubPage },
    ]);
    await settleSession();
    await TestBed.inject(Router).navigateByUrl('/lignes');

    const logo = screen.getByRole('link', { name: 'Cairn' });
    expect(logo).toHaveAttribute('href', '/');

    await user.click(logo);

    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/'));
  });

  describe('floating glass', () => {
    it('should paint the ambient ground on the shell root', async () => {
      await renderShell();
      await settleSession();

      expect(screen.getByTestId('shell-root')).toHaveClass('bg-ambient');
    });

    it('should fix the sidebar flush to the left edge as a rail', async () => {
      await renderShell();
      await settleSession();
      const sidebar = screen.getAllByRole('navigation', { name: 'shell.primary' }).at(0)?.closest('aside');

      expect(sidebar).toHaveClass(
        'surface-rail',
        'hidden',
        'lg:fixed',
        'lg:inset-y-0',
        'lg:left-0',
        'lg:flex',
        'w-(--sidebar-width)',
      );
      expect(sidebar?.className).not.toMatch(/glass|rounded|lg:top-3|lg:left-3/);
    });

    it('should render the header as an app bar', async () => {
      await renderShell();
      await settleSession();
      const header = screen.getByRole('banner');

      expect(header).toHaveAttribute('ui-app-bar');
      expect(header.className).not.toContain('glass');
    });

    it('should keep the app bar row and the content column on the same width limit', async () => {
      await renderShell();
      await settleSession();

      expect(screen.getByTestId('app-bar-row').parentElement).toHaveClass('max-w-(--content-max)');
      expect(screen.getByTestId('content-column')).toHaveClass('max-w-(--content-max)');
    });

    it('should leave the tab bar to position itself', async () => {
      await renderShell();
      await settleSession();
      const tabBar = screen.getAllByRole('navigation', { name: 'shell.primary' }).at(1);

      expect(tabBar).toHaveClass('lg:hidden');
      expect(tabBar).not.toHaveClass('fixed', 'inset-x-0', 'bottom-0');
    });

    it('should project a filled active icon into every nav item and every tab', async () => {
      const { container } = await renderShell();
      await settleSession();

      expect(container.querySelectorAll('a[ui-nav-item] [data-nav-icon-active] svg[data-filled]')).toHaveLength(4);
      expect(container.querySelectorAll('a[ui-tab] [data-tab-icon-active] svg[data-filled]')).toHaveLength(4);
      expect(container.querySelectorAll('a[ui-nav-item] [data-nav-icon] svg:not([data-filled])')).toHaveLength(4);
    });
  });

  describe('titles', () => {
    it('should put the page heading in the desktop row and a large title in the content', async () => {
      await renderShell([{ path: '', component: StubPage, data: { headerKey: 'shell.portfolio' } }]);
      await settleSession();

      const headings = await screen.findAllByRole('heading', { level: 1, name: 'shell.portfolio' });
      const desktop = screen.getByTestId('app-bar-row').querySelector('h1');
      const large = screen.getByTestId('large-title');

      expect(headings).toHaveLength(2);
      expect(desktop).toHaveClass('max-lg:hidden', 'text-[1.625rem]', 'leading-8', 'font-semibold');
      expect(large.tagName).toBe('H1');
      expect(large).toHaveClass('lg:hidden', 'text-heading', 'font-semibold', 'tracking-display');
      expect(screen.getByRole('main')).toContainElement(large);
    });

    it('should hand the compact title the same text as the large title', async () => {
      const { container } = await renderShell([
        { path: '', component: StubPage, data: { headerKey: 'shell.portfolio' } },
      ]);
      await settleSession();

      await screen.findByTestId('large-title');
      await vi.waitFor(() =>
        expect(container.querySelector('[data-app-bar-title]')).toHaveTextContent('shell.portfolio'),
      );
    });

    it('should render no large title for a route without a headerKey', async () => {
      await renderShell([{ path: '', component: StubPage }]);
      await settleSession();

      expect(screen.queryByTestId('large-title')).not.toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    });
  });

  it('should expose the primary navigation under a name', async () => {
    await renderShell();
    await settleSession();

    expect(screen.getAllByRole('navigation', { name: 'shell.primary' })).toHaveLength(2);
  });

  it('should render one link per destination in the sidebar and the tab bar', async () => {
    await renderShell();
    await settleSession();

    expect(screen.getAllByRole('link', { name: 'shell.holdings' })).toHaveLength(2);
  });

  it('should offer the four destinations, with accounts instead of sources', async () => {
    await renderShell();
    await settleSession();

    expect(screen.getAllByRole('link', { name: 'shell.portfolio' })).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'shell.holdings' })).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'shell.allocation' })).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'shell.accounts' })).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'shell.sources' })).not.toBeInTheDocument();
  });

  it('should mark the destination matching the current URL as the current page', async () => {
    await renderShell([{ path: '', component: StubPage }]);
    await settleSession();

    expect(screen.getAllByRole('link', { name: 'shell.portfolio' })[0]).toHaveAttribute('aria-current', 'page');
    expect(screen.getAllByRole('link', { name: 'shell.holdings' })[0]).not.toHaveAttribute('aria-current');
  });

  it('should offer a way into the account screen', async () => {
    await renderShell();
    await settleSession();

    expect(screen.getByRole('link', { name: 'pageTitle.profile' })).toHaveAttribute('href', '/profile');
  });

  it('should offer a pressed-state eye button right before the avatar link', async () => {
    const user = userEvent.setup();
    await renderShell();
    await settleSession();
    const eye = screen.getByRole('button', { name: 'shell.hideAmounts' });

    expect(eye).toHaveAttribute('aria-pressed', 'false');
    expect(eye.nextElementSibling).toBe(screen.getByRole('link', { name: 'pageTitle.profile' }));

    await user.click(eye);

    expect(screen.getByRole('button', { name: 'shell.showAmounts' })).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('cairn-hide-amounts')).toBe('1');
  });

  it('should start pressed when amounts were hidden before', async () => {
    localStorage.setItem('cairn-hide-amounts', '1');
    await renderShell();
    await settleSession();

    expect(screen.getByRole('button', { name: 'shell.showAmounts' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('should keep the eye button on the profile route', async () => {
    await renderShell([
      { path: '', component: StubPage },
      { path: 'profile', component: StubPage },
    ]);
    await settleSession();

    await TestBed.inject(Router).navigateByUrl('/profile');

    expect(await screen.findByRole('button', { name: 'shell.hideAmounts' })).toBeInTheDocument();
  });

  it('should mark the avatar link as the current page on the profile route only', async () => {
    await renderShell([
      { path: '', component: StubPage },
      { path: 'profile', component: StubPage },
    ]);
    await settleSession();
    const avatar = screen.getByRole('link', { name: 'pageTitle.profile' });

    expect(avatar).not.toHaveAttribute('aria-current');

    await TestBed.inject(Router).navigateByUrl('/profile');

    await vi.waitFor(() => expect(avatar).toHaveAttribute('aria-current', 'page'));
  });

  it('should show the signed-in owner initials on the avatar once the session answers', async () => {
    await renderShell();
    await settleSession();

    expect(await screen.findByText('AM')).toBeInTheDocument();
  });

  it('should stay usable while the session is still loading', async () => {
    await renderShell();

    expect(screen.getByRole('link', { name: 'pageTitle.profile' })).toBeInTheDocument();

    await settleSession();
  });

  it('should show the translated header key of the current route', async () => {
    await renderShell([{ path: '', component: StubPage, data: { headerKey: 'shell.portfolio' } }]);
    await settleSession();

    expect(await screen.findAllByRole('heading', { level: 1, name: 'shell.portfolio' })).not.toHaveLength(0);
  });

  it('should show no header title for a route without a headerKey', async () => {
    await renderShell([{ path: '', component: StubPage }]);
    await settleSession();

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('should drop the app bar, the large title and the top padding on mobile for a route flagged mobileHeaderless', async () => {
    await renderShell([
      { path: '', component: StubPage, data: { headerKey: 'shell.portfolio', mobileHeaderless: true } },
    ]);
    await settleSession();

    await screen.findAllByRole('heading', { level: 1, name: 'shell.portfolio' });

    expect(screen.getByRole('banner')).toHaveClass('max-lg:hidden');
    expect(screen.queryByTestId('large-title')).not.toBeInTheDocument();
    expect(screen.getByRole('main').firstElementChild).toHaveClass('max-lg:pt-0');
  });

  it('should keep a headerless page below the iPhone status bar', async () => {
    await renderShell([
      { path: '', component: StubPage, data: { headerKey: 'shell.portfolio', mobileHeaderless: true } },
    ]);
    await settleSession();

    await screen.findAllByRole('heading', { level: 1, name: 'shell.portfolio' });

    expect(screen.getByTestId('shell-root')).toHaveClass('pt-[env(safe-area-inset-top)]');
  });

  it('should render no large title on mobile for a route flagged mobileHeaderHidden', async () => {
    await renderShell([
      { path: '', component: StubPage, data: { headerKey: 'shell.portfolio', mobileHeaderHidden: true } },
    ]);
    await settleSession();

    expect(await screen.findAllByRole('heading', { level: 1, name: 'shell.portfolio' })).toHaveLength(1);
    expect(screen.queryByTestId('large-title')).not.toBeInTheDocument();
  });

  it('should keep the app bar and the large title on mobile without the flag', async () => {
    await renderShell([{ path: '', component: StubPage, data: { headerKey: 'shell.portfolio' } }]);
    await settleSession();

    expect(await screen.findByTestId('large-title')).toBeInTheDocument();
    expect(screen.getByRole('banner')).not.toHaveClass('max-lg:hidden');
  });

  it('should show the confirmation message of a data change', async () => {
    await renderShell();
    await settleSession();

    TestBed.inject(UiToasts).show('Purchase saved');

    expect((await screen.findByText('Purchase saved')).closest('ui-toaster')).toHaveAttribute('role', 'status');
  });

  it('should give the skip link a target', async () => {
    const { container } = await renderShell();
    await settleSession();

    expect(screen.getByRole('link', { name: 'shell.skipToContent' })).toHaveAttribute('href', '#main-content');
    expect(container.querySelector('#main-content')).toBeInTheDocument();
  });
});
