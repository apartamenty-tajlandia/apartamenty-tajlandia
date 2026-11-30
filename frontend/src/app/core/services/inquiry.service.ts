import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { InquiryRequest, InquiryResponse } from '../models/inquiry.model';
import { withRequestDialog } from './request-dialog.service';

@Injectable({ providedIn: 'root' })
export class InquiryService {
  private readonly http = inject(HttpClient);

  send(inquiry: InquiryRequest): Observable<InquiryResponse> {
    return this.http.post<InquiryResponse>(
      `${environment.apiUrl}/api/inquiries`,
      inquiry,
      withRequestDialog({
        loadingTitle: $localize`:@@dialog.loadingTitle:Wysyłamy zapytanie…`,
        successTitle: $localize`:@@dialog.successTitle:Dziękujemy!`,
        successText: $localize`:@@dialog.successText:Zapytanie dotarło. Odpowiemy w ciągu 24 godzin na podany e-mail lub WhatsApp.`,
        errorTitle: $localize`:@@dialog.errorTitle:Nie udało się wysłać`,
      }),
    );
  }
}
