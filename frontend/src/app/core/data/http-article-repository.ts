import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Page } from '../models/apartment.model';
import { Article, ArticleCategory, ArticleSummary } from '../models/article.model';
import { ArticleRepository } from './article-repository';
import { getOrComplete, getOrNotFound } from './http-read';

export const ARTICLE_PAGE_SIZE = 9;

@Injectable()
export class HttpArticleRepository extends ArticleRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/articles`;

  list(category: ArticleCategory | undefined, page: number): Observable<Page<ArticleSummary>> {
    let params = new HttpParams().set('page', page).set('limit', ARTICLE_PAGE_SIZE);
    if (category) params = params.set('category', category);
    return getOrComplete<Page<ArticleSummary>>(this.http, this.baseUrl, params);
  }

  getBySlug(slug: string): Observable<Article | undefined> {
    return getOrNotFound<Article>(this.http, `${this.baseUrl}/${encodeURIComponent(slug)}`);
  }
}
