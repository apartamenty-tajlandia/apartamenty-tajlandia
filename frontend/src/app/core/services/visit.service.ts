import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AdminAuthService } from './admin-auth.service';
import { withRequestDialog } from './request-dialog.service';

export interface VisitCounts {
  site: number;
  apartments: Record<string, number>;
}

const SITE_KEY = 'visit-site';

/** Public visit recording, plus the counters shown only to a logged-in admin. */
@Injectable({ providedIn: 'root' })
export class VisitService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AdminAuthService);
  private readonly api = environment.apiUrl;

  readonly counts = signal<VisitCounts | null>(null);

  constructor() {
    effect(() => {
      if (this.auth.loggedIn()) this.load();
      else this.counts.set(null);
    });
  }

  /** One site entry per browser tab, including a later return from the admin panel. */
  recordSite(): void {
    this.record(SITE_KEY, { kind: 'site' });
  }

  /** One entry per offer per browser tab. */
  recordApartment(slug: string): void {
    this.record(`visit-apartment:${slug}`, { kind: 'apartment', slug });
  }

  private load(): void {
    this.http
      .get<VisitCounts>(
        `${this.api}/api/admin/visits`,
        withRequestDialog({
          loadingTitle: $localize`:@@visits.loading:Wczytujemy wejścia…`,
          errorTitle: $localize`:@@visits.failed:Nie udało się wczytać wejść`,
        }),
      )
      .subscribe((counts) => this.counts.set(counts));
  }

  private record(storageKey: string, body: { kind: 'site' } | { kind: 'apartment'; slug: string }): void {
    if (sessionStorage.getItem(storageKey)) return;
    this.http
      .post(`${this.api}/api/visits`, body, withRequestDialog({ silent: true }))
      .subscribe({
        next: () => {
          sessionStorage.setItem(storageKey, '1');
          if (this.auth.loggedIn()) this.load();
        },
      });
  }
}
