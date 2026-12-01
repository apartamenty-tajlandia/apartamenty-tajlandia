import { LocalizedText } from './apartment.model';

export const ARTICLE_CATEGORIES = ['phuket', 'thailand', 'buying', 'living'] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

/** List/card view: the API sends everything except the body. */
export interface ArticleSummary {
  id: string;
  slug: string;
  category: ArticleCategory;
  title: LocalizedText;
  excerpt: LocalizedText;
  /** Absolute https URL or a site path under `/media/`. */
  coverImage: string;
  /** `yyyy-mm-dd`. */
  publishedAt: string;
  readMinutes: number;
}

export interface Article extends ArticleSummary {
  /** Plain text: blank lines separate paragraphs, `## ` starts a subheading, `- ` a list item. */
  body: LocalizedText;
}

export type ArticleBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: string[] };
