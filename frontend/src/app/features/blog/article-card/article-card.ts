import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ARTICLE_CATEGORY_LABELS } from '../../../core/i18n/article-labels';
import { ArticleSummary } from '../../../core/models/article.model';

@Component({
  selector: 'app-article-card',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './article-card.html',
})
export class ArticleCardComponent {
  readonly article = input.required<ArticleSummary>();
  protected readonly categoryLabels = ARTICLE_CATEGORY_LABELS;
}
