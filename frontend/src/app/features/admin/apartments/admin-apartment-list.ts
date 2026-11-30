import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, debounceTime, switchMap } from 'rxjs';
import { PROPERTY_TYPE_LABELS } from '../../../core/i18n/listing-labels';
import { ADMIN_PAGE_SIZE, AdminApiService } from '../admin-api.service';
import { AdminApartmentRow } from '../admin.model';

@Component({
  selector: 'app-admin-apartment-list',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-apartment-list.html',
})
export class AdminApartmentListComponent {
  private readonly api = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly limit = ADMIN_PAGE_SIZE;
  protected readonly typeLabels = PROPERTY_TYPE_LABELS;
  private readonly query = signal({ q: '', page: 1 });
  protected readonly deleting = signal<string | null>(null);

  /** Typing in the search box waits 300 ms, so one request goes out per pause, not per key. */
  protected readonly result = toSignal(
    toObservable(this.query).pipe(
      debounceTime(300),
      switchMap(({ q, page }) => this.api.listApartments(q, page).pipe(catchError(() => EMPTY))),
    ),
  );

  protected get page(): number {
    return this.query().page;
  }

  protected search(q: string): void {
    this.query.set({ q, page: 1 });
  }

  protected goTo(page: number): void {
    this.query.update((query) => ({ ...query, page }));
  }

  protected remove(apartment: AdminApartmentRow): void {
    const question = $localize`:@@admin.confirmDelete:Usunąć ofertę „${apartment.title}:title:”? Tej operacji nie można cofnąć.`;
    if (this.deleting() || !confirm(question)) return;
    this.deleting.set(apartment.id);
    this.api
      .deleteApartment(apartment.id)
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
