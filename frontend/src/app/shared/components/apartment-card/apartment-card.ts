import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PROPERTY_TYPE_LABELS, STATUS_LABELS } from '../../../core/i18n/listing-labels';
import { ApartmentSummary } from '../../../core/models/apartment.model';
import { mediaPath } from '../../../core/utils/media-url';

@Component({
  selector: 'app-apartment-card',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './apartment-card.html',
})
export class ApartmentCardComponent {
  readonly apartment = input.required<ApartmentSummary>();

  protected readonly typeLabels = PROPERTY_TYPE_LABELS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly photo = mediaPath;
}
