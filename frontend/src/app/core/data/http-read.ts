import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { EMPTY, Observable, catchError, of } from 'rxjs';
import { withRequestDialog } from '../services/request-dialog.service';

/**
 * Errors are reported by the shared request dialog; streams then complete without a value
 * so components keep their initial state instead of crashing.
 */
export function getOrComplete<T>(http: HttpClient, url: string, params?: HttpParams): Observable<T> {
  return http.get<T>(url, { params }).pipe(catchError(() => EMPTY));
}

/** Emits `undefined` on 404, which pages show in place instead of as an error dialog. */
export function getOrNotFound<T>(http: HttpClient, url: string): Observable<T | undefined> {
  return http
    .get<T>(url, withRequestDialog({ expectedStatuses: [404] }))
    .pipe(
      catchError((error: unknown) =>
        error instanceof HttpErrorResponse && error.status === 404 ? of(undefined) : EMPTY,
      ),
    );
}
