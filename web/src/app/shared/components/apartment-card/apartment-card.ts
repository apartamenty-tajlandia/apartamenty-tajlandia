import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Apartment } from '../../../core/models/apartment.model';

@Component({
  selector: 'app-apartment-card',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './apartment-card.html',
})
export class ApartmentCardComponent {
  readonly apartment = input.required<Apartment>();
  /** Query params (e.g. selected dates) carried over to the detail page. */
  readonly linkParams = input<Record<string, string | number>>({});
}
