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
  MailFolder,
  MailMessage,
  MailPlaceAction,
  MailLayout,
  MailMessageRow,
  MailTemplate,
} from './admin.model';

export const ADMIN_PAGE_SIZE = 20;

const MAIL_SEND_DIALOG = withRequestDialog({
  loadingTitle: $localize`:@@admin.mailSending:Wysyłamy wiadomość…`,
  successTitle: $localize`:@@admin.mailSent:Wysłano`,
  errorTitle: $localize`:@@admin.mailSendFailed:Nie udało się wysłać`,
});

const PLACE_DIALOG: Record<MailPlaceAction, ReturnType<typeof withRequestDialog>> = {
  trash: withRequestDialog({
    loadingTitle: $localize`:@@admin.mailTrashing:Przenosimy do kosza…`,
    successTitle: $localize`:@@admin.mailTrashed:W koszu`,
    errorTitle: $localize`:@@admin.mailTrashFailed:Nie udało się przenieść do kosza`,
  }),
  archive: withRequestDialog({
    loadingTitle: $localize`:@@admin.mailArchiving:Archiwizujemy…`,
    successTitle: $localize`:@@admin.mailArchived:W archiwum`,
    errorTitle: $localize`:@@admin.mailArchiveFailed:Nie udało się zarchiwizować`,
  }),
  important: withRequestDialog({
    loadingTitle: $localize`:@@admin.mailMarking:Oznaczamy wiadomość…`,
    successTitle: $localize`:@@admin.mailMarked:Oznaczono jako ważne`,
    errorTitle: $localize`:@@admin.mailMarkFailed:Nie udało się oznaczyć`,
  }),
  unimportant: withRequestDialog({
    loadingTitle: $localize`:@@admin.mailMarking:Oznaczamy wiadomość…`,
    successTitle: $localize`:@@admin.mailUnmarked:Usunięto oznaczenie`,
    errorTitle: $localize`:@@admin.mailMarkFailed:Nie udało się oznaczyć`,
  }),
};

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

  syncMail(announce: boolean): Observable<{ imported: number }> {
    return this.http.post<{ imported: number }>(
      `${this.baseUrl}/mail/sync`,
      {},
      withRequestDialog({
        loadingTitle: $localize`:@@admin.mailSyncing:Pobieramy pocztę…`,
        successTitle: announce ? $localize`:@@admin.mailSynced:Poczta zapisana w bazie` : undefined,
        errorTitle: $localize`:@@admin.mailSyncFailed:Nie udało się pobrać poczty`,
      }),
    );
  }

  listMailFolders(): Observable<MailFolder[]> {
    return this.http.get<MailFolder[]>(`${this.baseUrl}/mail/folders`);
  }

  listMail(folder: string, page: number): Observable<Page<MailMessageRow>> {
    let params = new HttpParams().set('page', page).set('limit', ADMIN_PAGE_SIZE);
    if (folder) params = params.set('folder', folder);
    return this.http.get<Page<MailMessageRow>>(`${this.baseUrl}/mail/messages`, { params });
  }

  getMail(id: string): Observable<MailMessage> {
    return this.http.get<MailMessage>(`${this.baseUrl}/mail/messages/${encodeURIComponent(id)}`);
  }

  sendMail(message: {
    to: string;
    cc: string;
    subject: string;
    text: string;
    templateIds: string[];
  }): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/mail/messages`, message, MAIL_SEND_DIALOG);
  }

  placeMail(id: string, action: MailPlaceAction): Observable<MailMessage> {
    return this.http.patch<MailMessage>(
      `${this.baseUrl}/mail/messages/${encodeURIComponent(id)}`,
      { action },
      PLACE_DIALOG[action],
    );
  }

  replyMail(id: string, text: string, templateIds: string[]): Observable<unknown> {
    return this.http.post(
      `${this.baseUrl}/mail/messages/${encodeURIComponent(id)}/reply`,
      { text, templateIds },
      MAIL_SEND_DIALOG,
    );
  }

  mailLayout(): Observable<MailLayout> {
    return this.http.get<MailLayout>(
      `${this.baseUrl}/mail/layout`,
      withRequestDialog({
        loadingTitle: $localize`:@@admin.mailLayoutLoading:Wczytujemy stopkę…`,
        errorTitle: $localize`:@@admin.mailLayoutFailed:Nie udało się wczytać stopki`,
      }),
    );
  }

  saveMailLayout(layout: MailLayout): Observable<MailLayout> {
    return this.http.put<MailLayout>(
      `${this.baseUrl}/mail/layout`,
      layout,
      withRequestDialog({
        loadingTitle: $localize`:@@admin.mailLayoutSaving:Zapisujemy stopkę…`,
        successTitle: $localize`:@@admin.mailLayoutSaved:Stopka zapisana`,
        errorTitle: $localize`:@@admin.mailLayoutSaveFailed:Nie udało się zapisać stopki`,
      }),
    );
  }

  listMailTemplates(): Observable<MailTemplate[]> {
    return this.http.get<MailTemplate[]>(
      `${this.baseUrl}/mail/templates`,
      withRequestDialog({
        loadingTitle: $localize`:@@admin.mailTemplatesLoading:Wczytujemy szablony…`,
        errorTitle: $localize`:@@admin.mailTemplatesFailed:Nie udało się wczytać szablonów`,
      }),
    );
  }

  saveMailTemplate(name: string, file: File): Observable<MailTemplate> {
    const params = new HttpParams().set('name', name).set('fileName', file.name);
    return this.http.post<MailTemplate>(`${this.baseUrl}/mail/templates`, file, {
      params,
      headers: { 'Content-Type': file.type },
      ...withRequestDialog({
        loadingTitle: $localize`:@@admin.mailTemplateAdding:Zapisujemy szablon…`,
        successTitle: $localize`:@@admin.mailTemplateAdded:Szablon zapisany`,
        errorTitle: $localize`:@@admin.mailTemplateAddFailed:Nie udało się zapisać szablonu`,
      }),
    });
  }

  deleteMailTemplate(id: string): Observable<unknown> {
    return this.http.delete(`${this.baseUrl}/mail/templates/${encodeURIComponent(id)}`, withRequestDialog({
      loadingTitle: $localize`:@@admin.mailTemplateDeleting:Usuwamy szablon…`,
      successTitle: $localize`:@@admin.mailTemplateDeleted:Usunięto szablon`,
      errorTitle: $localize`:@@admin.mailTemplateDeleteFailed:Nie udało się usunąć szablonu`,
    }));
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
