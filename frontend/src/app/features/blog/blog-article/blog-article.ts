import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, map, switchMap } from 'rxjs';
import { SITE_CONFIG } from '../../../core/config/site.config';
import { ArticleRepository } from '../../../core/data/article-repository';
import { ARTICLE_CATEGORY_LABELS } from '../../../core/i18n/article-labels';
import { Article, ArticleSummary } from '../../../core/models/article.model';
import { LocaleService } from '../../../core/services/locale.service';
import { parseArticleBody } from '../../../core/utils/article-body';

const RELATED_COUNT = 3;

@Component({
  selector: 'app-blog-article',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './blog-article.html',
})
export class BlogArticleComponent {
  private readonly repository = inject(ArticleRepository);
  private readonly locale = inject(LocaleService);
  private readonly title = inject(Title);

  protected readonly categoryLabels = ARTICLE_CATEGORY_LABELS;

  protected readonly article = toSignal<Article | undefined | null>(
    inject(ActivatedRoute).paramMap.pipe(
      switchMap((params) => this.repository.getBySlug(params.get('slug') ?? '')),
    ),
    { initialValue: null },
  );

  protected readonly blocks = computed(() => {
    const article = this.article();
    return article ? parseArticleBody(this.locale.translate(article.body)) : [];
  });

  /** Newest other articles, the same category first; one request for the first list page. */
  protected readonly related = toSignal(
    toObservable(this.article).pipe(
      switchMap((article) =>
        article
          ? this.repository.list(undefined, 1).pipe(map((page) => pickRelated(article, page.items)))
          : EMPTY,
      ),
    ),
    { initialValue: [] },
  );

  constructor() {
    effect(() => {
      const article = this.article();
      if (article) {
        this.title.setTitle(`${this.locale.translate(article.title)} · Blog · ${SITE_CONFIG.name}`);
      }
    });
  }
}

function pickRelated(article: Article, candidates: ArticleSummary[]): ArticleSummary[] {
  const others = candidates.filter((candidate) => candidate.id !== article.id);
  const sameCategory = others.filter((candidate) => candidate.category === article.category);
  const rest = others.filter((candidate) => candidate.category !== article.category);
  return [...sameCategory, ...rest].slice(0, RELATED_COUNT);
}
