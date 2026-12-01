import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { EMPTY, catchError, finalize } from 'rxjs';
import { ARTICLE_CATEGORY_LABELS } from '../../../core/i18n/article-labels';
import { APP_LOCALES, AppLocale, LocalizedText } from '../../../core/models/apartment.model';
import { ARTICLE_CATEGORIES, ArticleCategory } from '../../../core/models/article.model';
import { todayIso } from '../../../core/utils/date.utils';
import { SLUG_PATTERN, slugify } from '../../../core/utils/slugify';
import { AdminApiService } from '../admin-api.service';
import { AdminArticle, ArticleInput } from '../admin.model';
import { REQUIRED_LOCALES } from '../locale-tabs/admin-locale-tabs';

/** Same rules as the backend article validator. */
const COVER_PATTERN =
  /^(?:https:\/\/\S+|\/media\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|jpe?g|png))$/;
const LIMITS = { title: 160, excerpt: 400, body: 20_000 };

type TextField = keyof typeof LIMITS;
type ArticleTexts = FormGroup<Record<TextField, FormControl<string>>>;

@Component({
  selector: 'app-admin-article-form',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-article-form.html',
})
export class AdminArticleFormComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Route param; missing for `/admin/blog/nowy`. */
  readonly id = input<string>();

  protected readonly locales = APP_LOCALES;
  protected readonly categories = ARTICLE_CATEGORIES;
  protected readonly categoryLabels = ARTICLE_CATEGORY_LABELS;
  protected readonly limits = LIMITS;
  protected readonly loaded = signal<AdminArticle | null>(null);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly activeLocale = signal<AppLocale>('pl');

  protected readonly form = this.fb.group({
    slug: ['', [Validators.required, Validators.pattern(SLUG_PATTERN)]],
    category: ['phuket' as ArticleCategory, Validators.required],
    publishedAt: [todayIso(), Validators.required],
    coverImage: ['', [Validators.required, Validators.pattern(COVER_PATTERN)]],
    published: [true],
    texts: this.fb.group(
      Object.fromEntries(
        APP_LOCALES.map((locale) => [locale, this.localeTexts(REQUIRED_LOCALES.includes(locale))]),
      ) as Record<AppLocale, ArticleTexts>,
    ),
  });

  ngOnInit(): void {
    const id = this.id();
    if (!id) {
      this.form.controls.texts.controls.pl.controls.title.valueChanges
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((title) => {
          if (!this.form.controls.slug.dirty) {
            this.form.controls.slug.setValue(slugify(title));
          }
        });
      return;
    }
    this.api
      .getArticle(id)
      .pipe(
        catchError(() => EMPTY),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((article) => this.fill(article));
  }

  protected showError(control: 'slug' | 'publishedAt' | 'coverImage'): boolean {
    const ctrl = this.form.controls[control];
    return ctrl.invalid && (ctrl.touched || this.submitted());
  }

  protected localeInvalid(locale: AppLocale): boolean {
    return this.form.controls.texts.controls[locale].invalid && this.submitted();
  }

  protected invalidLocales(): AppLocale[] {
    return APP_LOCALES.filter((locale) => this.localeInvalid(locale));
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      const invalidLocale = APP_LOCALES.find((locale) => this.localeInvalid(locale));
      if (invalidLocale) this.activeLocale.set(invalidLocale);
      return;
    }
    const existing = this.loaded();
    const input = this.toInput();
    const request = existing
      ? this.api.updateArticle(existing.id, input, existing.version)
      : this.api.createArticle(input);
    this.saving.set(true);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.router.navigate(['/admin/blog']),
        error: () => undefined,
      });
  }

  private localeTexts(required: boolean): ArticleTexts {
    const rules = (max: number) => [
      ...(required ? [Validators.required] : []),
      Validators.maxLength(max),
    ];
    return this.fb.group({
      title: ['', rules(LIMITS.title)],
      excerpt: ['', rules(LIMITS.excerpt)],
      body: ['', rules(LIMITS.body)],
    });
  }

  private fill(article: AdminArticle): void {
    this.loaded.set(article);
    this.form.patchValue({
      slug: article.slug,
      category: article.category,
      publishedAt: article.publishedAt,
      coverImage: article.coverImage,
      published: article.published,
      texts: Object.fromEntries(
        APP_LOCALES.map((locale) => [
          locale,
          {
            title: article.title[locale],
            excerpt: article.excerpt[locale],
            body: article.body[locale],
          },
        ]),
      ),
    });
    this.form.markAsPristine();
  }

  private toInput(): ArticleInput {
    const value = this.form.getRawValue();
    const localized = (field: TextField): LocalizedText =>
      Object.fromEntries(
        APP_LOCALES.map((locale) => [locale, value.texts[locale][field].trim()]),
      ) as LocalizedText;
    return {
      slug: value.slug,
      category: value.category,
      publishedAt: value.publishedAt,
      coverImage: value.coverImage.trim(),
      published: value.published,
      title: localized('title'),
      excerpt: localized('excerpt'),
      body: localized('body'),
    };
  }
}
