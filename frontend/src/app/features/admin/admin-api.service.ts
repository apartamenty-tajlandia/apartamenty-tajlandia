import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CitySummary, Page } from '../../core/models/apartment.model';
import { AdminAuthService } from '../../core/services/admin-auth.service';
import { withRequestDialog } from '../../core/services/request-dialog.service';
import {
  AdminApartment,
  AdminApartmentRow,
  AdminArticle,
  AdminArticleRow,
  ApartmentInput,
  ArticleInput,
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
    return this.http.get<Page<AdminApartmentRow>>(`${this.baseUrl}/apartments`, {
      params: searchParams(q, page),
    });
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

  listArticles(q: string, page: number): Observable<Page<AdminArticleRow>> {
    return this.http.get<Page<AdminArticleRow>>(`${this.baseUrl}/articles`, {
      params: searchParams(q, page),
    });
  }

  getArticle(id: string): Observable<AdminArticle> {
    return this.http.get<AdminArticle>(`${this.baseUrl}/articles/${encodeURIComponent(id)}`);
  }

  createArticle(input: ArticleInput): Observable<AdminArticle> {
    return this.http.post<AdminArticle>(`${this.baseUrl}/articles`, input, SAVE_DIALOG);
  }

  updateArticle(id: string, input: ArticleInput, version: number): Observable<AdminArticle> {
    return this.http.put<AdminArticle>(
      `${this.baseUrl}/articles/${encodeURIComponent(id)}`,
      { ...input, version },
      SAVE_DIALOG,
    );
  }

  deleteArticle(id: string): Observable<unknown> {
    return this.http.delete(
      `${this.baseUrl}/articles/${encodeURIComponent(id)}`,
      withRequestDialog({
        loadingTitle: $localize`:@@admin.deletingArticle:Usuwamy artykuł…`,
        successTitle: $localize`:@@admin.deletedArticle:Usunięto artykuł`,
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

/** Admin lists search by slug prefix. */
function searchParams(q: string, page: number): HttpParams {
  const params = new HttpParams().set('page', page).set('limit', ADMIN_PAGE_SIZE);
  return q.trim() ? params.set('q', q.trim()) : params;
}
