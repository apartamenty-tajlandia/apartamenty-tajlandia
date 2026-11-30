import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize, tap, timeout } from 'rxjs';
import { REQUEST_DIALOG, RequestDialogService } from '../services/request-dialog.service';

// Render's free plan cold-starts in up to ~50 s, so the timeout is generous.
const REQUEST_TIMEOUT_MS = 60_000;
/** Fast reads finish before the dialog appears, so browsing does not flicker. */
const READ_DIALOG_DELAY_MS = 400;

export const requestDialogInterceptor: HttpInterceptorFn = (req, next) => {
  const options = req.context.get(REQUEST_DIALOG);
  if (options.silent) {
    return next(req).pipe(timeout(REQUEST_TIMEOUT_MS));
  }

  const dialog = inject(RequestDialogService);
  const isRead = req.method === 'GET';
  const ticket = dialog.start(options, isRead ? READ_DIALOG_DELAY_MS : 0);
  return next(req).pipe(
    timeout(REQUEST_TIMEOUT_MS),
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) dialog.succeed(options);
      },
      error: (error: unknown) => dialog.fail(options, error, isRead),
    }),
    finalize(() => dialog.finish(ticket)),
  );
};
