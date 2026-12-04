import { Apartment, ApartmentSummary } from '../../core/models/apartment.model';
import { Article, ArticleSummary } from '../../core/models/article.model';
import { InquiryRequest } from '../../core/models/inquiry.model';

export interface AdminApartment extends Apartment {
  published: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export type ApartmentInput = Omit<
  AdminApartment,
  'id' | 'cityName' | 'pricePerM2' | 'version' | 'createdAt' | 'updatedAt'
>;

export interface AdminApartmentRow extends ApartmentSummary {
  published: boolean;
  version: number;
  updatedAt: string;
}

export interface AdminArticle extends Article {
  published: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

/** `readMinutes` is computed by the server from the Polish body. */
export type ArticleInput = Omit<
  AdminArticle,
  'id' | 'readMinutes' | 'version' | 'createdAt' | 'updatedAt'
>;

export interface AdminArticleRow extends ArticleSummary {
  published: boolean;
  version: number;
  updatedAt: string;
}

export const INQUIRY_STATUSES = ['new', 'answered', 'archived'] as const;

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export interface InquiryRecord extends Omit<InquiryRequest, 'website'> {
  id: string;
  status: InquiryStatus;
  createdAt: string;
}

export type MailPlaceAction = 'trash' | 'archive' | 'important' | 'unimportant';

export interface MailFolder {
  id: string;
  folderId: string;
  folderName: string;
  folderType: string;
}

export interface MailMessageRow {
  id: string;
  folderType: string;
  folderName: string;
  direction: 'in' | 'out';
  from: string;
  to: string;
  subject: string;
  snippet: string;
  unread: boolean;
  important?: boolean;
  hasAttachment: boolean;
  occurredAt: string;
  bodyStored: boolean;
}

export interface MailMessage extends MailMessageRow {
  cc: string;
  text: string;
  html: string;
  attachmentNames?: string[];
}

export interface MailLayout {
  brand: string;
  logoUrl: string;
  footer: string;
}

export interface MailTemplate {
  id: string;
  name: string;
  fileName: string;
  contentType: string;
  size: number;
}
