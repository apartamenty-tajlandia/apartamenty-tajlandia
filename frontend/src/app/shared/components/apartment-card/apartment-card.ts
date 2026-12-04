import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { PROPERTY_TYPE_LABELS, STATUS_LABELS } from '../../../core/i18n/listing-labels';
import { ApartmentSummary } from '../../../core/models/apartment.model';
import { AdminAuthService } from '../../../core/services/admin-auth.service';
import { VisitService } from '../../../core/services/visit.service';
import { mediaPath } from '../../../core/utils/media-url';

@Component({
  selector: 'app-apartment-card',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './apartment-card.html',
})
export class ApartmentCardComponent {
  private readonly auth = inject(AdminAuthService);
  private readonly visits = inject(VisitService);

  readonly apartment = input.required<ApartmentSummary>();

  /** Offer entries in the card's corner. Null hides the counter from guests. */
  protected readonly visitCount = computed(() => {
    if (!this.auth.loggedIn()) return null;
    const counts = this.visits.counts();
    if (!counts) return null;
    return counts.apartments[this.apartment().slug] ?? 0;
  });

  protected readonly typeLabels = PROPERTY_TYPE_LABELS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly photo = mediaPath;
}
