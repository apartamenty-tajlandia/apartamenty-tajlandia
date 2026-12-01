import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Observable } from 'rxjs';
import { PROPERTY_TYPE_LABELS } from '../../../core/i18n/listing-labels';
import { Page } from '../../../core/models/apartment.model';
import { AdminListBase } from '../admin-list';
import { AdminApartmentRow } from '../admin.model';

@Component({
  selector: 'app-admin-apartment-list',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-apartment-list.html',
})
export class AdminApartmentListComponent extends AdminListBase<AdminApartmentRow> {
  protected readonly typeLabels = PROPERTY_TYPE_LABELS;

  protected load(q: string, page: number): Observable<Page<AdminApartmentRow>> {
    return this.api.listApartments(q, page);
  }

  protected remove(apartment: AdminApartmentRow): void {
    const question = $localize`:@@admin.confirmDelete:Usunąć ofertę „${apartment.title}:title:”? Tej operacji nie można cofnąć.`;
    this.removeRow(apartment, question, () => this.api.deleteApartment(apartment.id));
  }
}
