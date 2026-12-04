import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, switchMap } from 'rxjs';
import { LOCALE_NAMES } from '../../../core/config/site.config';
import { BEDROOM_LABELS, INTEREST_LABELS } from '../../../core/i18n/listing-labels';
import { ADMIN_PAGE_SIZE, AdminApiService } from '../admin-api.service';
import { INQUIRY_STATUSES, InquiryRecord, InquiryStatus } from '../admin.model';

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: $localize`:@@admin.inquiryNew:Nowe`,
  answered: $localize`:@@admin.inquiryAnswered:Odpowiedziane`,
  archived: $localize`:@@admin.inquiryArchived:Archiwum`,
};

@Component({
  selector: 'app-admin-inquiry-list',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-inquiry-list.html',
})
export class AdminInquiryListComponent {
  private readonly api = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly limit = ADMIN_PAGE_SIZE;
  protected readonly statuses = INQUIRY_STATUSES;
  protected readonly statusLabels = INQUIRY_STATUS_LABELS;
  protected readonly interestLabels = INTEREST_LABELS;
  protected readonly bedroomLabels = BEDROOM_LABELS;
  protected readonly localeNames = LOCALE_NAMES;
  protected readonly query = signal<{ status: InquiryStatus | ''; page: number }>({
    status: 'new',
    page: 1,
  });
  protected readonly updating = signal<string | null>(null);

  protected readonly result = toSignal(
    toObservable(this.query).pipe(
      switchMap(({ status, page }) =>
        this.api.listInquiries(status, page).pipe(catchError(() => EMPTY)),
      ),
    ),
  );

  protected filterBy(status: InquiryStatus | ''): void {
    this.query.set({ status, page: 1 });
  }

  protected goTo(page: number): void {
    this.query.update((query) => ({ ...query, page }));
  }

  protected setStatus(inquiry: InquiryRecord, status: InquiryStatus): void {
    if (this.updating() || inquiry.status === status) return;
    this.updating.set(inquiry.id);
    this.api
      .setInquiryStatus(inquiry.id, status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.updating.set(null);
          this.query.update((query) => ({ ...query }));
        },
        error: () => this.updating.set(null),
      });
  }
}
