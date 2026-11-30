import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { withRequestDialog } from './request-dialog.service';

interface AdminSession {
  token: string;
  expiresAt: string;
}

const STORAGE_KEY = 'admin-session';

/** Session lives in sessionStorage, so closing the browser tab logs the admin out. */
@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<AdminSession | null>(readStoredSession());

  readonly apiPrefix = `${environment.apiUrl}/api/admin`;
  readonly loggedIn = computed(() => this.session() !== null);

  token(): string | null {
    const session = this.session();
    if (session && Date.parse(session.expiresAt) <= Date.now()) {
      this.logout();
      return null;
    }
    return session?.token ?? null;
  }

  login(password: string): Observable<AdminSession> {
    return this.http
      .post<AdminSession>(
        `${this.apiPrefix}/login`,
        { password },
        withRequestDialog({
          loadingTitle: $localize`:@@admin.loggingIn:Logowanie…`,
          errorTitle: $localize`:@@admin.loginFailed:Nie udało się zalogować`,
        }),
      )
      .pipe(
        tap(({ token, expiresAt }) => {
          const session = { token, expiresAt };
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
          this.session.set(session);
        }),
      );
  }

  logout(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
  }
}

function readStoredSession(): AdminSession | null {
  try {
    const session = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as AdminSession | null;
    return session && Date.parse(session.expiresAt) > Date.now() ? session : null;
  } catch {
    return null;
  }
}
