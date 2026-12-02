import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { OWNERSHIP_HINTS, OWNERSHIP_LABELS } from '../../../core/i18n/listing-labels';
import { OwnershipType } from '../../../core/models/apartment.model';
import { IconName } from '../icon/icon';

const ICONS: Record<OwnershipType, IconName> = {
  'foreign-freehold': 'key',
  leasehold: 'shield',
  'thai-company': 'building',
};

/** Explains how a foreigner can own the listing; freehold is always shown with leasehold next to it. */
@Component({
  selector: 'app-ownership-cards',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(16rem,1fr))]' },
  templateUrl: './ownership-cards.html',
})
export class OwnershipCardsComponent {
  readonly ownership = input.required<OwnershipType>();

  protected readonly cards = computed(() => {
    const types: OwnershipType[] =
      this.ownership() === 'foreign-freehold' ? ['foreign-freehold', 'leasehold'] : [this.ownership()];
    return types.map((type) => ({
      type,
      icon: ICONS[type],
      label: OWNERSHIP_LABELS[type],
      hint: OWNERSHIP_HINTS[type],
    }));
  });
}
