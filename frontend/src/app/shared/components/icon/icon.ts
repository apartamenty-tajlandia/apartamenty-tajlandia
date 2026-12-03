import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'logo'
  | 'heart'
  | 'star'
  | 'users'
  | 'bed'
  | 'bath'
  | 'area'
  | 'check'
  | 'chevron-left'
  | 'chevron-right'
  | 'arrow-right'
  | 'pin'
  | 'mail'
  | 'phone'
  | 'whatsapp'
  | 'search'
  | 'shield'
  | 'chat'
  | 'lock'
  | 'palm'
  | 'grid'
  | 'close'
  | 'menu'
  | 'sun'
  | 'cloud'
  | 'rain'
  | 'minus'
  | 'plus'
  | 'building'
  | 'key'
  | 'trending';

@Component({
  selector: 'app-icon',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      @switch (name()) {
        @case ('logo') {
          <path
            d="M6.8 20c.3-4 .1-8.5-.5-12.5M6.3 7.5c-1-2.2-3.3-3-5.5-2.2 1.5.9 3 1.7 5.5 2.2zM6.3 7.5c.6-2.4 2.6-3.6 5-3.3-1.2 1.4-2.6 2.5-5 3.3zM6.3 7.5c-2 .2-3.8 1.5-4.5 3.5 1.7-.5 3.2-1.6 4.5-3.5zM6.3 7.5c2-.3 3.8.7 4.8 2.6-1.8-.2-3.4-1-4.8-2.6zM12 18.5V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v14.5M2 21.2c1.7 0 1.7-1.3 3.3-1.3s1.7 1.3 3.3 1.3 1.7-1.3 3.4-1.3 1.6 1.3 3.3 1.3 1.7-1.3 3.3-1.3 1.7 1.3 3.4 1.3"
          />
          <path
            d="M14.5 6.5h.01M17.5 6.5h.01M14.5 9.5h.01M17.5 9.5h.01M14.5 12.5h.01M17.5 12.5h.01M14.5 15.5h.01M17.5 15.5h.01"
            stroke-width="2.6"
          />
        }
        @case ('heart') {
          <path
            d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"
          />
        }
        @case ('star') {
          <path
            fill="currentColor"
            stroke="none"
            d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z"
          />
        }
        @case ('users') {
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
        }
        @case ('bed') {
          <path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9" />
        }
        @case ('bath') {
          <path
            d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.7 3 4 3.7 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M2 12h20M7 19v2M17 19v2"
          />
        }
        @case ('area') {
          <path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" />
        }
        @case ('check') {
          <path d="M20 6 9 17l-5-5" />
        }
        @case ('chevron-left') {
          <path d="m15 18-6-6 6-6" />
        }
        @case ('chevron-right') {
          <path d="m9 18 6-6-6-6" />
        }
        @case ('arrow-right') {
          <path d="M5 12h14M12 5l7 7-7 7" />
        }
        @case ('pin') {
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
          <circle cx="12" cy="10" r="3" />
        }
        @case ('mail') {
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-10 6L2 7" />
        }
        @case ('phone') {
          <path
            d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"
          />
        }
        @case ('whatsapp') {
          <path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6z" />
          <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-.8.8a4 4 0 0 1-2-2l.8-.8-1-2z" />
        }
        @case ('search') {
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        }
        @case ('shield') {
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        }
        @case ('chat') {
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        }
        @case ('lock') {
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        }
        @case ('palm') {
          <path
            d="M13 8c0-2.8 2.5-5 6-5-1 2-2 3-6 5zM13 8c-2-3-6-3.5-9-2 2.5 1 4.5 2 9 2zM13 8c2.5-.5 6.5.5 8 3.5-3 0-5-1-8-3.5zM13 8c-1 4-1 9 0 14M9 22h8"
          />
        }
        @case ('grid') {
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        }
        @case ('close') {
          <path d="M18 6 6 18M6 6l12 12" />
        }
        @case ('menu') {
          <path d="M4 6h16M4 12h16M4 18h16" />
        }
        @case ('sun') {
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        }
        @case ('cloud') {
          <path d="M7 18h10.5a3.5 3.5 0 0 0 .5-7 6 6 0 0 0-11.6-1.5A4.5 4.5 0 0 0 7 18z" />
        }
        @case ('rain') {
          <path d="M7 15h10.5a3.5 3.5 0 0 0 .5-7 6 6 0 0 0-11.6-1.5A4.5 4.5 0 0 0 7 15z" />
          <path d="M8 18.5v2M12 18.5v2M16 18.5v2" />
        }
        @case ('minus') {
          <path d="M5 12h14" />
        }
        @case ('plus') {
          <path d="M12 5v14M5 12h14" />
        }
        @case ('building') {
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01" />
        }
        @case ('key') {
          <circle cx="7.5" cy="15.5" r="5.5" />
          <path d="m11.5 11.5 9-9M16 7l3 3M18.5 4.5l2 2" />
        }
        @case ('trending') {
          <path d="m22 7-8.5 8.5-5-5L2 17" />
          <path d="M16 7h6v6" />
        }
      }
    </svg>
  `,
})
export class IconComponent {
  readonly name = input.required<IconName>();
  readonly size = input(18);
}
