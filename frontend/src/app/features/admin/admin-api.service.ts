import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CitySummary, Page } from '../../core/models/apartment.model';
import { AdminAuthService } from '../../core/services/admin-auth.service';
import { withRequestDialog } from '../../core/services/request-dialog.service';
import {
  AdminApartment,
  AdminApartmentRow,
  ApartmentInput,
  InquiryRecord,
  InquiryStatus,
} from './admin.model';

export const ADMIN_PAGE_SIZE = 20;

const SAVE_DIALOG = withRequestDialog({
  loadingTitle: $localize`:@@admin.saving:Zapisujemy zmiany…`,
  successTitle: $localize`:@@admin.saved:Zapisano`,
  errorTitle: $localize`:@@admin.saveFailed:Nie udało się zapisać`,
});

@Injectable()
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(AdminAuthService).apiPrefix;

  listApartments(q: string, page: number): Observable<Page<AdminApartmentRow>> {
    let params = new HttpParams().set('page', page).set('limit', ADMIN_PAGE_SIZE);
    if (q.trim()) params = params.set('q', q.trim());
    return this.http.get<Page<AdminApartmentRow>>(`${this.baseUrl}/apartments`, { params });
  }

  getApartment(id: string): Observable<AdminApartment> {
    return this.http.get<AdminApartment>(`${this.baseUrl}/apartments/${encodeURIComponent(id)}`);
  }

  createApartment(input: ApartmentInput): Observable<AdminApartment> {
    return this.http.post<AdminApartment>(`${this.baseUrl}/apartments`, input, SAVE_DIALOG);
  }

  updateApartment(id: string, input: ApartmentInput, version: number): Observable<AdminApartment> {
    return this.http.put<AdminApartment>(
      `${this.baseUrl}/apartments/${encodeURIComponent(id)}`,
      { ...input, version },
      SAVE_DIALOG,
    );
  }

  deleteApartment(id: string): Observable<unknown> {
    return this.http.delete(
      `${this.baseUrl}/apartments/${encodeURIComponent(id)}`,
      withRequestDialog({
        loadingTitle: $localize`:@@admin.deleting:Usuwamy ofertę…`,
        successTitle: $localize`:@@admin.deleted:Usunięto ofertę`,
        errorTitle: $localize`:@@admin.deleteFailed:Nie udało się usunąć`,
      }),
    );
  }

  listCities(): Observable<CitySummary[]> {
    return this.http.get<CitySummary[]>(`${this.baseUrl}/cities`);
  }

  listInquiries(status: InquiryStatus | '', page: number): Observable<Page<InquiryRecord>> {
    let params = new HttpParams().set('page', page).set('limit', ADMIN_PAGE_SIZE);
    if (status) params = params.set('status', status);
    return this.http.get<Page<InquiryRecord>>(`${this.baseUrl}/inquiries`, { params });
  }

  setInquiryStatus(id: string, status: InquiryStatus): Observable<InquiryRecord> {
    return this.http.patch<InquiryRecord>(
      `${this.baseUrl}/inquiries/${encodeURIComponent(id)}`,
      { status },
      withRequestDialog({
        loadingTitle: $localize`:@@admin.saving:Zapisujemy zmiany…`,
        errorTitle: $localize`:@@admin.saveFailed:Nie udało się zapisać`,
      }),
    );
  }
}
