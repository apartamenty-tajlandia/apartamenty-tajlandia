import { DestroyRef, Directive, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, catchError, debounceTime, switchMap } from 'rxjs';
import { Page } from '../../core/models/apartment.model';
import { ADMIN_PAGE_SIZE, AdminApiService } from './admin-api.service';

/** Search by slug, paging and deleting rows, shared by the admin lists. */
@Directive()
export abstract class AdminListBase<T extends { id: string }> {
  protected readonly api = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly limit = ADMIN_PAGE_SIZE;
  private readonly query = signal({ q: '', page: 1 });
  protected readonly deleting = signal<string | null>(null);

  /** Typing in the search box waits 300 ms, so one request goes out per pause, not per key. */
  protected readonly result = toSignal(
    toObservable(this.query).pipe(
      debounceTime(300),
      switchMap(({ q, page }) => this.load(q, page).pipe(catchError(() => EMPTY))),
    ),
  );

  protected abstract load(q: string, page: number): Observable<Page<T>>;

  protected get page(): number {
    return this.query().page;
  }

  protected search(q: string): void {
    this.query.set({ q, page: 1 });
  }

  protected goTo(page: number): void {
    this.query.update((query) => ({ ...query, page }));
  }

  /** Asks for confirmation, deletes, then reloads the current page. */
  protected removeRow(row: T, question: string, request: () => Observable<unknown>): void {
    if (this.deleting() || !confirm(question)) return;
    this.deleting.set(row.id);
    request()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deleting.set(null);
          this.query.update((query) => ({ ...query }));
        },
        error: () => this.deleting.set(null),
      });
  }
}
