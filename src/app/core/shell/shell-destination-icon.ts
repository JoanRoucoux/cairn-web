import { Component, booleanAttribute, input } from '@angular/core';

import { LucideChartPie, LucideHouse, LucideTable } from '@lucide/angular';

import type { ShellIcon } from './shell-nav';

@Component({
  selector: 'app-shell-destination-icon',
  imports: [LucideChartPie, LucideHouse, LucideTable],
  template: `
    @if (filled()) {
      <svg
        aria-hidden="true"
        data-filled
        fill="currentColor"
        viewBox="0 0 24 24"
        [attr.height]="size()"
        [attr.width]="size()"
      >
        @switch (icon()) {
          @case ('portfolio') {
            <path
              d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM10 21v-5.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V21z"
              fill-rule="evenodd"
            />
          }
          @case ('holdings') {
            <rect height="5.5" rx="1.4" width="5.5" x="3" y="3" />
            <rect height="5.5" rx="1.4" width="5.5" x="9.25" y="3" />
            <rect height="5.5" rx="1.4" width="5.5" x="15.5" y="3" />
            <rect height="5.5" rx="1.4" width="5.5" x="3" y="9.25" />
            <rect height="5.5" rx="1.4" width="5.5" x="9.25" y="9.25" />
            <rect height="5.5" rx="1.4" width="5.5" x="15.5" y="9.25" />
            <rect height="5.5" rx="1.4" width="5.5" x="3" y="15.5" />
            <rect height="5.5" rx="1.4" width="5.5" x="9.25" y="15.5" />
            <rect height="5.5" rx="1.4" width="5.5" x="15.5" y="15.5" />
          }
          @case ('allocation') {
            <path d="M11 13V4a9 9 0 1 0 9 9z" />
            <path d="M12.6 11.4V2.4a9 9 0 0 1 9 9z" />
          }
          @case ('accounts') {
            <path d="M11.1 1.6a1.7 1.7 0 0 1 1.8 0l7.6 4.8c.8.5.4 1.6-.5 1.6H4c-.9 0-1.3-1.1-.5-1.6z" />
            <rect height="9" rx="1" width="2.4" x="4.8" y="9.5" />
            <rect height="9" rx="1" width="2.4" x="8.8" y="9.5" />
            <rect height="9" rx="1" width="2.4" x="12.8" y="9.5" />
            <rect height="9" rx="1" width="2.4" x="16.8" y="9.5" />
            <rect height="2.5" rx="1.25" width="18" x="3" y="19.5" />
          }
        }
      </svg>
    } @else {
      @switch (icon()) {
        @case ('portfolio') {
          <svg lucideHouse [size]="size()" [strokeWidth]="1.75" />
        }
        @case ('holdings') {
          <svg lucideTable [size]="size()" [strokeWidth]="1.75" />
        }
        @case ('allocation') {
          <svg lucideChartPie [size]="size()" [strokeWidth]="1.75" />
        }
        @case ('accounts') {
          <svg
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.75"
            viewBox="0 0 24 24"
            [attr.height]="size()"
            [attr.width]="size()"
          >
            <line x1="3" x2="21" y1="22" y2="22" />
            <line x1="6" x2="6" y1="18" y2="11" />
            <line x1="10" x2="10" y1="18" y2="11" />
            <line x1="14" x2="14" y1="18" y2="11" />
            <line x1="18" x2="18" y1="18" y2="11" />
            <polygon points="12 2 20 7 4 7" />
          </svg>
        }
      }
    }
  `,
})
export class ShellDestinationIcon {
  readonly icon = input.required<ShellIcon>();
  readonly size = input.required<number>();
  readonly filled = input(false, { transform: booleanAttribute });
}
