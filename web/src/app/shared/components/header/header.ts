import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { SITE_CONFIG } from '../../../core/config/site.config';
import { AppLocale } from '../../../core/models/apartment.model';
import { LocaleService } from '../../../core/services/locale.service';

@Component({
  selector: 'app-header',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.html',
})
export class HeaderComponent {
  private readonly router = inject(Router);
  protected readonly locale = inject(LocaleService);
  protected readonly siteName = SITE_CONFIG.name;
  protected readonly menuOpen = signal(false);

  /** Over the home hero the header is transparent with light text. */
  protected readonly overlay = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => isHomeUrl(event.urlAfterRedirects)),
    ),
    { initialValue: isHomeUrl(this.router.url) },
  );

  protected switchLocale(locale: AppLocale): void {
    this.locale.switchTo(locale, this.router.url);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }
}

function isHomeUrl(url: string): boolean {
  const path = url.split(/[?#]/)[0];
  return path === '/' || path === '';
}
