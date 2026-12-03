import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AppLocale } from '../../../core/models/apartment.model';

@Component({
  selector: 'app-flag',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg class="h-3.5 w-5 overflow-hidden rounded-[2px] ring-1 ring-black/15" viewBox="0 0 60 40">
      @switch (code()) {
        @case ('pl') {
          <rect width="60" height="20" fill="#fff" />
          <rect y="20" width="60" height="20" fill="#dc143c" />
        }
        @case ('en') {
          <rect width="60" height="40" fill="#012169" />
          <path d="M0 0 L60 40 M60 0 L0 40" stroke="#fff" stroke-width="8" />
          <path d="M0 0 L60 40 M60 0 L0 40" stroke="#c8102e" stroke-width="4" />
          <path d="M30 0 V40 M0 20 H60" stroke="#fff" stroke-width="14" />
          <path d="M30 0 V40 M0 20 H60" stroke="#c8102e" stroke-width="8" />
        }
        @case ('ru') {
          <rect width="60" height="13.34" fill="#fff" />
          <rect y="13.34" width="60" height="13.33" fill="#0039a6" />
          <rect y="26.67" width="60" height="13.33" fill="#d52b1e" />
        }
        @case ('de') {
          <rect width="60" height="13.34" fill="#000" />
          <rect y="13.34" width="60" height="13.33" fill="#dd0000" />
          <rect y="26.67" width="60" height="13.33" fill="#ffce00" />
        }
        @case ('zh') {
          <rect width="60" height="40" fill="#de2910" />
          <polygon
            fill="#ffde00"
            points="12,6 14.4,13.2 22,13.2 15.8,17.6 18.2,25 12,20.6 5.8,25 8.2,17.6 2,13.2 9.6,13.2"
          />
        }
      }
    </svg>
  `,
})
export class FlagComponent {
  readonly code = input.required<AppLocale>();
}
