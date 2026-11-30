import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { InquiryRequest, InquiryResponse } from '../models/inquiry.model';

@Injectable({ providedIn: 'root' })
export class InquiryService {
  private readonly http = inject(HttpClient);

  // Render's free plan cold-starts in up to ~50 s, so the timeout is generous.
  send(inquiry: InquiryRequest): Observable<InquiryResponse> {
    return this.http
      .post<InquiryResponse>(`${environment.apiUrl}/api/inquiries`, inquiry)
      .pipe(timeout(60_000));
  }
}
