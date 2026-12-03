import { AppLocale } from './apartment.model';

export type InquiryType = 'offer' | 'contact';

export const INQUIRY_INTERESTS = ['info', 'viewing', 'video-call'] as const;

export type InquiryInterest = (typeof INQUIRY_INTERESTS)[number];

export interface InquiryRequest {
  type: InquiryType;
  name: string;
  email: string;
  phone?: string;
  country?: string;
  message?: string;
  apartmentSlug?: string;
  interest?: InquiryInterest;
  preferredDate?: string;
  locale: AppLocale;
  website?: string;
  captchaId: string;
  captchaAnswer: string;
}

export interface CaptchaChallenge {
  id: string;
  svg: string;
}

export interface InquiryResponse {
  ok: boolean;
  id?: string;
  error?: string;
}
