import { DOCUMENT } from '@angular/common';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { TRANSLOCO_LOADER, TranslocoService, provideTransloco } from '@jsverse/transloco';
import { Subject } from 'rxjs';

import { getTranslocoTestingModule } from '@shared/testing/transloco-testing';

import { LanguageStore } from './language-store';

describe('LanguageStore', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [getTranslocoTestingModule()],
      providers: [provideZonelessChangeDetection()],
    });
  });

  it('should switch the active language and update <html lang>', () => {
    const service = TestBed.inject(LanguageStore);
    const translocoService = TestBed.inject(TranslocoService);
    const document = TestBed.inject(DOCUMENT);

    service.setActiveLang('fr');
    translocoService.langChanges$.subscribe();
    TestBed.tick();

    expect(service.activeLang()).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');
  });
});

describe('LanguageStore while a language is loading', () => {
  const files = { en: new Subject<object>(), fr: new Subject<object>() };

  const deliver = (lang: keyof typeof files): void => {
    files[lang].next({ hello: lang });
    files[lang].complete();
  };

  beforeEach(() => {
    files.en = new Subject();
    files.fr = new Subject();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideTransloco({ config: { availableLangs: ['en', 'fr'], defaultLang: 'en', reRenderOnLangChange: true } }),
        { provide: TRANSLOCO_LOADER, useValue: { getTranslation: (lang: keyof typeof files) => files[lang] } },
      ],
    });
  });

  it('should keep the current language until the texts of the new one are there', () => {
    const store = TestBed.inject(LanguageStore);

    store.setActiveLang('fr');
    expect(store.activeLang()).toBe('en');

    deliver('fr');
    expect(store.activeLang()).toBe('fr');
    expect(TestBed.inject(TranslocoService).translate('hello')).toBe('fr');
  });

  it('should end on the last language asked for, whatever arrives last', () => {
    const store = TestBed.inject(LanguageStore);

    store.setActiveLang('fr');
    store.setActiveLang('en');
    deliver('en');
    deliver('fr');

    expect(store.activeLang()).toBe('en');
  });
});
