import { provideZonelessChangeDetection } from '@angular/core';

import { render } from '@testing-library/angular';

import { ShellDestinationIcon } from './shell-destination-icon';
import { SHELL_ICONS } from './shell-nav';

describe('ShellDestinationIcon', () => {
  it.each(SHELL_ICONS)('renders an icon for %s', async (icon) => {
    const { container } = await render(ShellDestinationIcon, {
      inputs: { icon, size: 18 },
      providers: [provideZonelessChangeDetection()],
    });

    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it.each(SHELL_ICONS)('renders a filled glyph for %s without stroke', async (icon) => {
    const { container } = await render(ShellDestinationIcon, {
      inputs: { icon, size: 24, filled: true },
      providers: [provideZonelessChangeDetection()],
    });
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('data-filled');
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    expect(svg).toHaveAttribute('fill', 'currentColor');
    expect(svg).not.toHaveAttribute('stroke');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders the outline glyph by default', async () => {
    const { container } = await render(ShellDestinationIcon, {
      inputs: { icon: 'portfolio', size: 24 },
      providers: [provideZonelessChangeDetection()],
    });

    expect(container.querySelector('svg')).not.toHaveAttribute('data-filled');
  });
});
