import { Observable } from 'rxjs';
import { Page } from '../models/apartment.model';
import { Article, ArticleCategory, ArticleSummary } from '../models/article.model';

/** Blog data access; filtering, sorting and paging happen on the server. */
export abstract class ArticleRepository {
  abstract list(category: ArticleCategory | undefined, page: number): Observable<Page<ArticleSummary>>;
  /** Emits `undefined` when no published article has this slug. */
  abstract getBySlug(slug: string): Observable<Article | undefined>;
}
