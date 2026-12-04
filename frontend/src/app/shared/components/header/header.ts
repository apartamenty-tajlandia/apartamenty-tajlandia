import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, ElementRef, HostListener, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { LOCALE_NAMES, SITE_CONFIG } from '../../../core/config/site.config';
import { AdminAuthService } from '../../../core/services/admin-auth.service';
import { LocaleService } from '../../../core/services/locale.service';
import { VisitService } from '../../../core/services/visit.service';
import { IconName } from '../icon/icon';

@Component({
  selector: 'app-header',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.html',
})
export class HeaderComponent {
  private readonly router = inject(Router);
  private readonly visits = inject(VisitService);
  private readonly auth = inject(AdminAuthService);
  protected readonly loggedIn = this.auth.loggedIn;
  protected readonly locale = inject(LocaleService);
  protected readonly siteName = SITE_CONFIG.name;
  protected readonly localeNames = LOCALE_NAMES;
  protected readonly menuOpen = signal(false);
  /** Home hero is dark, so the bar stays clear until the page moves. */
  protected readonly scrolled = signal(false);
  protected readonly languageOpen = signal(false);
  /** Date and clock in Thailand (ICT, UTC+7), refreshed every second. */
  protected readonly thailandNow = signal('');
  /** Current conditions on Phuket, where the apartments are. */
  protected readonly weather = signal<ThailandWeather | null>(null);
  private readonly languageRoot = viewChild<ElementRef<HTMLElement>>('languageRoot');

  constructor() {
    this.thailandNow.set(formatThailandTime(this.locale.current));
    const clock = setInterval(
      () => this.thailandNow.set(formatThailandTime(this.locale.current)),
      1000,
    );
    void this.loadWeather();
    const forecast = setInterval(() => void this.loadWeather(), 30 * 60 * 1000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(clock);
      clearInterval(forecast);
    });
    effect(() => {
      if (!this.showLanguage()) this.languageOpen.set(false);
    });
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.recordSiteVisit();
    });
    this.recordSiteVisit();
  }

  private recordSiteVisit(): void {
    const path = this.router.url.split(/[?#]/)[0];
    if (!path.startsWith('/admin')) this.visits.recordSite();
  }

  /** Over the home hero the header is transparent with light text. */
  protected readonly overlay = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => isHomeUrl(event.urlAfterRedirects)),
    ),
    { initialValue: isHomeUrl(this.router.url) },
  );

  /** The language menu is on the home page and on the contact page. */
  protected readonly showLanguage = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => showsLanguageMenu(event.urlAfterRedirects)),
    ),
    { initialValue: showsLanguageMenu(this.router.url) },
  );

  /** Light text only while the bar sits on the dark hero. */
  protected readonly onHero = computed(
    () => this.overlay() && !this.menuOpen() && !this.scrolled(),
  );

  /** Site entries, visible only while the admin is logged in. */
  protected readonly siteVisits = computed(() =>
    this.auth.loggedIn() ? (this.visits.counts()?.site ?? null) : null,
  );

  /** The booking button stays off the home hero and the admin panel. */
  protected readonly showBook = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => showsBookButton(event.urlAfterRedirects)),
    ),
    { initialValue: showsBookButton(this.router.url) },
  );

  protected logout(): void {
    const path = this.router.url.split(/[?#]/)[0];
    this.auth.logout();
    if (path.startsWith('/admin')) this.router.navigate(['/admin/logowanie']);
  }

  protected switchLocale(value: string): void {
    this.languageOpen.set(false);
    const locale = this.locale.supported.find((code) => code === value);
    if (locale) this.locale.switchTo(locale, this.router.url);
  }

  protected toggleLanguage(): void {
    this.languageOpen.update((open) => !open);
  }

  @HostListener('window:scroll')
  protected onScroll(): void {
    const next = window.scrollY > 12;
    if (next !== this.scrolled()) this.scrolled.set(next);
  }

  @HostListener('document:click', ['$event.target'])
  protected closeLanguageOnOutsideClick(target: EventTarget | null): void {
    const root = this.languageRoot()?.nativeElement;
    if (this.languageOpen() && root && target instanceof Node && !root.contains(target)) {
      this.languageOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected closeLanguageOnEscape(): void {
    this.languageOpen.set(false);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  /** Sun when it is bright, rain when water is falling, otherwise a cloud. */
  protected weatherIcon(kind: WeatherKind): IconName {
    if (kind === 'clear' || kind === 'partly') return 'sun';
    if (kind === 'drizzle' || kind === 'rain' || kind === 'showers' || kind === 'storm') return 'rain';
    return 'cloud';
  }

  /** Open-Meteo, no key. Kept off HttpClient so the request dialog stays for our own API. */
  private loadWeather(): void {
    fetch(PHUKET_WEATHER)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: OpenMeteoCurrent | null) => {
        const current = data?.current;
        if (!current || typeof current.temperature_2m !== 'number') return;
        this.weather.set({
          temperature: Math.round(current.temperature_2m),
          kind: weatherKind(current.weather_code),
        });
      })
      .catch(() => undefined);
  }
}

const THAILAND_TIME = {
  timeZone: 'Asia/Bangkok',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
} as const;

function formatThailandTime(locale: string): string {
  return new Intl.DateTimeFormat(locale, THAILAND_TIME).format(new Date());
}

/** West-coast Phuket, shared by Karon, Kamala and Bang Tao. */
const PHUKET_WEATHER =
  'https://api.open-meteo.com/v1/forecast?latitude=7.88&longitude=98.30&current=temperature_2m,weather_code&timezone=Asia/Bangkok';

type WeatherKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'showers' | 'storm';

interface ThailandWeather {
  temperature: number;
  kind: WeatherKind;
}

interface OpenMeteoCurrent {
  current?: { temperature_2m?: number; weather_code?: number };
}

function weatherKind(code: number | undefined): WeatherKind {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 45 || code === 48) return 'fog';
  if (code !== undefined && code >= 51 && code <= 57) return 'drizzle';
  if (code !== undefined && code >= 61 && code <= 67) return 'rain';
  if (code !== undefined && code >= 80 && code <= 82) return 'showers';
  if (code !== undefined && code >= 95) return 'storm';
  return 'cloudy';
}

function isHomeUrl(url: string): boolean {
  const path = url.split(/[?#]/)[0];
  return path === '/' || path === '';
}

function showsLanguageMenu(url: string): boolean {
  const path = url.split(/[?#]/)[0];
  return path === '/' || path === '' || path === '/kontakt';
}

function showsBookButton(url: string): boolean {
  const path = url.split(/[?#]/)[0];
  if (path === '/' || path === '' || path === '/admin' || path.startsWith('/admin/')) return false;
  return true;
}
