import { Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { UiAppBar } from '@joanroucoux/cairn-ui/app-bar';
import { UiAvatar, UiAvatarLink } from '@joanroucoux/cairn-ui/avatar';
import { UiIconToggle } from '@joanroucoux/cairn-ui/icon-toggle';
import { UiNavItem } from '@joanroucoux/cairn-ui/nav-item';
import { UiTab, UiTabBar } from '@joanroucoux/cairn-ui/tab-bar';
import { UiToaster } from '@joanroucoux/cairn-ui/toast';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideEye, LucideEyeOff } from '@lucide/angular';
import { filter, map } from 'rxjs';

import { AmountVisibility } from '@core/amounts/amount-visibility';
import { PreferencesStore } from '@core/preferences/preferences-store';
import { SessionStore } from '@core/session/session-store';

import { PORTFOLIO_PATHS } from '@features/portfolio/contract/portfolio-paths';
import { PROFILE_PATHS } from '@features/profile/contract/profile-paths';

import { CairnLogo } from './cairn-logo';
import { OfflineBanner } from './offline-banner';
import { ShellDestinationIcon } from './shell-destination-icon';
import { SHELL_DESTINATIONS } from './shell-nav';
import type { ShellRouteData } from './shell-route-data';

export const deepestData = (route: ActivatedRoute): ShellRouteData => {
  let current: ActivatedRoute | null = route;

  while (current?.firstChild) {
    current = current.firstChild;
  }

  return (current?.snapshot?.data ?? {}) as ShellRouteData;
};

@Component({
  selector: 'app-shell',
  imports: [
    CairnLogo,
    LucideEye,
    LucideEyeOff,
    OfflineBanner,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    ShellDestinationIcon,
    TranslocoPipe,
    UiAppBar,
    UiAvatar,
    UiAvatarLink,
    UiIconToggle,
    UiNavItem,
    UiTab,
    UiTabBar,
    UiToaster,
  ],
  templateUrl: './app-shell.html',
  host: { class: 'lg:[--sidebar-width:248px]' },
})
export class AppShell {
  protected readonly profilePaths = PROFILE_PATHS;
  protected readonly portfolioPaths = PORTFOLIO_PATHS;

  #router = inject(Router);
  #route = inject(ActivatedRoute);
  #session = inject(SessionStore);
  protected readonly preferences = inject(PreferencesStore);
  #amountVisibility = inject(AmountVisibility);

  protected readonly destinations = SHELL_DESTINATIONS;
  protected readonly owner = this.#session.owner;
  protected readonly amountsHidden = this.#amountVisibility.hidden;

  #navigationEnd = this.#router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd));

  protected readonly url = toSignal(this.#navigationEnd.pipe(map(() => this.#router.url)), {
    initialValue: this.#router.url,
  });

  protected readonly headerKey = toSignal(this.#navigationEnd.pipe(map(() => this.#currentHeaderKey())), {
    initialValue: this.#currentHeaderKey(),
  });

  protected readonly mobileHeaderHidden = toSignal(
    this.#navigationEnd.pipe(map(() => this.#currentMobileHeaderHidden())),
    { initialValue: this.#currentMobileHeaderHidden() },
  );

  protected readonly mobileHeaderless = toSignal(this.#navigationEnd.pipe(map(() => this.#currentMobileHeaderless())), {
    initialValue: this.#currentMobileHeaderless(),
  });

  protected readonly largeTitleKey = computed(() =>
    this.mobileHeaderless() || this.mobileHeaderHidden() ? undefined : this.headerKey(),
  );

  private readonly largeTitleRef = viewChild<ElementRef<HTMLElement>>('largeTitle');
  protected readonly largeTitle = computed(() => this.largeTitleRef()?.nativeElement ?? null);

  #currentHeaderKey(): string | undefined {
    return deepestData(this.#route.root).headerKey;
  }

  #currentMobileHeaderless(): boolean {
    return deepestData(this.#route.root).mobileHeaderless === true;
  }

  #currentMobileHeaderHidden(): boolean {
    return deepestData(this.#route.root).mobileHeaderHidden === true;
  }

  protected toggleAmounts(): void {
    this.#amountVisibility.toggle();
  }

  protected isActive(path: string): boolean {
    return path === PORTFOLIO_PATHS.home ? this.url() === PORTFOLIO_PATHS.home : this.url().startsWith(path);
  }
}
