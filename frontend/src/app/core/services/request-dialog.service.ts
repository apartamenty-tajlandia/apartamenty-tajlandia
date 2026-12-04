import { HttpContext, HttpContextToken, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';

export type RequestState = 'idle' | 'loading' | 'success' | 'error';

export interface RequestDialogOptions {
  /** Skip the dialog entirely (background requests). */
  silent?: boolean;
  /** Response statuses handled by the caller, e.g. 404 shown as an in-page "not found". */
  expectedStatuses?: readonly number[];
  loadingTitle?: string;
  /** When set, a success message is shown after the request completes. */
  successTitle?: string;
  successText?: string;
  errorTitle?: string;
}

export const REQUEST_DIALOG = new HttpContextToken<RequestDialogOptions>(() => ({}));

export function withRequestDialog(options: RequestDialogOptions): { context: HttpContext } {
  return { context: new HttpContext().set(REQUEST_DIALOG, options) };
}

export interface RequestDialogView {
  state: RequestState;
  loadingTitle: string;
  successTitle: string;
  successText: string;
  errorTitle: string;
  errorDetail: string;
  retryable: boolean;
}

interface Outcome {
  state: 'success' | 'error';
  options: RequestDialogOptions;
  errorDetail: string;
  retryable: boolean;
}

/**
 * State of the single app-wide dialog that accompanies every backend request:
 * progress while waiting (Render's free plan can take ~50 s to wake up), then the outcome.
 */
@Injectable({ providedIn: 'root' })
export class RequestDialogService {
  private nextTicket = 0;
  private readonly visible = signal<ReadonlyMap<number, RequestDialogOptions>>(new Map());
  private readonly outcome = signal<Outcome | null>(null);
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  readonly view = computed<RequestDialogView>(() => {
    const outcome = this.outcome();
    const pending = [...this.visible().values()].at(-1);
    const options = outcome?.options ?? pending ?? {};
    return {
      state: outcome?.state ?? (pending ? 'loading' : 'idle'),
      loadingTitle: options.loadingTitle ?? DEFAULT_TEXTS.loadingTitle,
      successTitle: options.successTitle ?? '',
      successText: options.successText ?? '',
      errorTitle: options.errorTitle ?? DEFAULT_TEXTS.errorTitle,
      errorDetail: outcome?.errorDetail ?? '',
      retryable: outcome?.retryable ?? false,
    };
  });

  start(options: RequestDialogOptions, showAfterMs: number): number {
    const ticket = ++this.nextTicket;
    const show = () => {
      this.timers.delete(ticket);
      this.visible.update((map) => new Map(map).set(ticket, options));
    };
    if (showAfterMs > 0) {
      this.timers.set(ticket, setTimeout(show, showAfterMs));
    } else {
      show();
    }
    return ticket;
  }

  succeed(options: RequestDialogOptions): void {
    if (options.successTitle) {
      this.outcome.set({ state: 'success', options, errorDetail: '', retryable: false });
    }
  }

  fail(options: RequestDialogOptions, error: unknown, retryable: boolean): void {
    if (error instanceof HttpErrorResponse && options.expectedStatuses?.includes(error.status)) {
      return;
    }
    this.outcome.set({ state: 'error', options, errorDetail: describeError(error), retryable });
  }

  finish(ticket: number): void {
    clearTimeout(this.timers.get(ticket));
    this.timers.delete(ticket);
    if (this.visible().has(ticket)) {
      this.visible.update((map) => {
        const next = new Map(map);
        next.delete(ticket);
        return next;
      });
    }
  }

  close(): void {
    this.outcome.set(null);
  }
}

const DEFAULT_TEXTS = {
  loadingTitle: $localize`:@@dialog.loadTitle:Wczytujemy dane…`,
  errorTitle: $localize`:@@dialog.loadErrorTitle:Nie udało się połączyć z serwerem`,
};

const ERROR_CODES: Record<string, string> = {
  captcha: $localize`:@@inquiry.error.captcha:Kod jest niepoprawny albo wygasł. Wpisz kod z nowego obrazka.`,
  duplicate: $localize`:@@inquiry.error.duplicate:To zapytanie zostało już wysłane. Odpowiemy wkrótce.`,
  unavailable: $localize`:@@inquiry.error.unavailable:Ta oferta nie jest już dostępna. Napisz do nas, a zaproponujemy podobne.`,
  invalid_credentials: $localize`:@@error.invalidCredentials:Nieprawidłowe hasło.`,
  unauthorized: $localize`:@@error.sessionExpired:Sesja wygasła. Zaloguj się ponownie.`,
  admin_disabled: $localize`:@@error.adminDisabled:Panel administracyjny jest wyłączony na serwerze.`,
  version_conflict: $localize`:@@error.versionConflict:Ktoś w międzyczasie zapisał tu zmiany. Odśwież stronę i wprowadź zmiany ponownie.`,
  slug_taken: $localize`:@@error.slugTaken:Ten adres (slug) jest już zajęty. Wpisz inny.`,
  unknown_city: $localize`:@@error.unknownCity:Wybrane miasto nie istnieje.`,
  not_found: $localize`:@@error.notFound:Nie znaleziono danych. Mogły zostać usunięte.`,
  mail_disabled: $localize`:@@error.mailDisabled:Poczta nie jest jeszcze podłączona na serwerze.`,
  mail_unavailable: $localize`:@@error.mailUnavailable:Nie udało się połączyć ze skrzynką. Spróbuj ponownie za chwilę.`,
  mail_not_synced: $localize`:@@error.mailNotSynced:Tej wiadomości nie da się jeszcze odpowiedzieć, bo nie ma jej kopii w skrzynce.`,
  mail_template_missing: $localize`:@@error.mailTemplateMissing:Wybrany szablon już nie istnieje.`,
  mail_template_type: $localize`:@@error.mailTemplateType:Szablon musi być plikiem PDF, PNG, JPG albo WebP, do 5 MB.`,
  mail_template_exists: $localize`:@@error.mailTemplateExists:Szablon o tej nazwie już jest.`,
  mail_template_limit: $localize`:@@error.mailTemplateLimit:Można zapisać najwyżej 20 szablonów.`,
};

function describeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const code = (error.error as { error?: unknown } | null)?.error;
    if (typeof code === 'string' && ERROR_CODES[code]) {
      return ERROR_CODES[code];
    }
    switch (error.status) {
      case 0:
        return $localize`:@@inquiry.error.network:Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.`;
      case 400:
        return $localize`:@@inquiry.error.validation:Sprawdź poprawność danych w formularzu.`;
      case 429:
        return $localize`:@@inquiry.error.rateLimit:Wysłano zbyt wiele zapytań. Spróbuj ponownie za kilka minut.`;
    }
  }
  if (error instanceof Error && error.name === 'TimeoutError') {
    return $localize`:@@inquiry.error.timeout:Serwer nie odpowiada. Spróbuj ponownie za chwilę.`;
  }
  return '';
}
