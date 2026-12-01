import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Subject, distinctUntilChanged, map, switchMap } from 'rxjs';
import { ArticleRepository } from '../../../core/data/article-repository';
import { ARTICLE_CATEGORY_LABELS } from '../../../core/i18n/article-labels';
import { ARTICLE_CATEGORIES, ArticleCategory } from '../../../core/models/article.model';
import { accumulatePages } from '../../../core/utils/load-more';

@Component({
  selector: 'app-blog-list',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './blog-list.html',
})
export class BlogListComponent {
  private readonly repository = inject(ArticleRepository);

  protected readonly categories = ARTICLE_CATEGORIES;
  protected readonly categoryLabels = ARTICLE_CATEGORY_LABELS;

  private readonly category$ = inject(ActivatedRoute).queryParamMap.pipe(
    map((params) => ARTICLE_CATEGORIES.find((category) => category === params.get('kategoria'))),
    distinctUntilChanged(),
  );
  protected readonly category = toSignal(this.category$);

  private readonly loadMore$ = new Subject<void>();
  protected readonly loadingMore = signal(false);

  /** Changing the category restarts from page 1. */
  protected readonly results = toSignal(
    this.category$.pipe(
      switchMap((category) =>
        accumulatePages(
          (page) => this.repository.list(category, page),
          this.loadMore$,
          this.loadingMore,
        ),
      ),
    ),
  );
  protected readonly hasMore = computed(() => {
    const results = this.results();
    return Boolean(results && results.items.length < results.total);
  });

  protected showMore(): void {
    this.loadMore$.next();
  }

  protected chipClass(category: ArticleCategory | undefined): string {
    return this.category() === category
      ? 'bg-bronze-500 text-white'
      : 'bg-sand-100 hover:bg-sand-200';
  }
}
