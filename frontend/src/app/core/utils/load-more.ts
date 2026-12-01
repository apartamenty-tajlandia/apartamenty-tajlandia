import { WritableSignal } from '@angular/core';
import { Observable, defer, exhaustMap, finalize, map, startWith } from 'rxjs';
import { Page } from '../models/apartment.model';

export type LoadedPages<T> = Pick<Page<T>, 'items' | 'total' | 'page'>;

/**
 * Loads page 1, then appends the next page on every `more$` emission ("show more"),
 * ignoring clicks while a page is still loading.
 */
export function accumulatePages<T>(
  load: (page: number) => Observable<Page<T>>,
  more$: Observable<void>,
  loadingMore: WritableSignal<boolean>,
): Observable<LoadedPages<T>> {
  return defer(() => {
    let loaded: LoadedPages<T> | undefined;
    return more$.pipe(
      startWith(undefined),
      exhaustMap(() => {
        loadingMore.set(Boolean(loaded));
        return load((loaded?.page ?? 0) + 1).pipe(finalize(() => loadingMore.set(false)));
      }),
      map((page) => {
        loaded = {
          items: [...(loaded?.items ?? []), ...page.items],
          total: page.total,
          page: page.page,
        };
        return loaded;
      }),
    );
  });
}
