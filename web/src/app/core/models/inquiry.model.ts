import { AppLocale } from './apartment.model';

export type InquiryType = 'booking' | 'contact';

export interface InquiryRequest {
  type: InquiryType;
  name: string;
  email: string;
  phone?: string;
  message?: string;
  apartmentSlug?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  locale: AppLocale;
  website?: string;
}

export interface InquiryResponse {
  ok: boolean;
  id?: string;
  error?: string;
}
