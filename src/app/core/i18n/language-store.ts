import { DOCUMENT } from '@angular/common';
import { Injectable, type Signal, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { TranslocoService } from '@jsverse/transloco';
import { type Subscription, take } from 'rxjs';

import { AVAILABLE_LANGS } from '@core/i18n/initial-lang';

@Injectable({
  providedIn: 'root',
})
export class LanguageStore {
  #translocoService = inject(TranslocoService);
  #document = inject(DOCUMENT);
  #switching: Subscription | undefined;

  readonly activeLang: Signal<string> = toSignal(this.#translocoService.langChanges$, {
    initialValue: this.#translocoService.getActiveLang(),
  });

  readonly availableLangs: readonly string[] = AVAILABLE_LANGS;

  constructor() {
    effect(() => {
      this.#document.documentElement.lang = this.activeLang();
    });
  }

  setActiveLang(lang: string): void {
    this.#switching?.unsubscribe();
    this.#switching = this.#translocoService
      .load(lang)
      .pipe(take(1))
      .subscribe(() => this.#translocoService.setActiveLang(lang));
  }
}
