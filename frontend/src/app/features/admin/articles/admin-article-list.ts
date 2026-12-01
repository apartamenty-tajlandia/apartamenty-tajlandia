import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Observable } from 'rxjs';
import { ARTICLE_CATEGORY_LABELS } from '../../../core/i18n/article-labels';
import { Page } from '../../../core/models/apartment.model';
import { AdminListBase } from '../admin-list';
import { AdminArticleRow } from '../admin.model';

@Component({
  selector: 'app-admin-article-list',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-article-list.html',
})
export class AdminArticleListComponent extends AdminListBase<AdminArticleRow> {
  protected readonly categoryLabels = ARTICLE_CATEGORY_LABELS;

  protected load(q: string, page: number): Observable<Page<AdminArticleRow>> {
    return this.api.listArticles(q, page);
  }

  protected remove(article: AdminArticleRow): void {
    const question = $localize`:@@admin.confirmDeleteArticle:Usunąć artykuł „${article.title.pl}:title:”? Tej operacji nie można cofnąć.`;
    this.removeRow(article, question, () => this.api.deleteArticle(article.id));
  }
}
