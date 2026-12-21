import '@testing-library/jest-dom/vitest';

declare const process: { env: Record<string, string | undefined> };

process.env['TZ'] = 'America/New_York';

Reflect.deleteProperty(window, 'matchMedia');

HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement): void {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function (this: HTMLDialogElement): void {
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};

HTMLElement.prototype.showPopover ??= function (this: HTMLElement): void {
  this.setAttribute('data-popover-open', '');
};
HTMLElement.prototype.hidePopover ??= function (this: HTMLElement): void {
  this.removeAttribute('data-popover-open');
};

globalThis.ResizeObserver ??= class {
  observe = (): undefined => undefined;
  unobserve = (): undefined => undefined;
  disconnect = (): undefined => undefined;
};

Element.prototype.animate ??= function (): Animation {
  return { cancel: (): undefined => undefined } as unknown as Animation;
};

Element.prototype.getAnimations ??= (): Animation[] => [];
Object.defineProperty(document.documentElement, 'getAnimations', { value: undefined, configurable: true });
