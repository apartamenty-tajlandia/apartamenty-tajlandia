import { APP_LOCALES, AppLocale } from '../models/apartment.model';

export const SITE_CONFIG = {
  name: 'Apartamenty Tajlandia',
  email: 'info@thaipartments.com',
  owner: {
    name: 'KUBIZNA CONSTRUCTION COMPANY LIMITED',
    nameLocal: 'บริษัท คุบิซนา คอนสตรัคชั่น จำกัด',
    registration: '0475569000409',
    address: '171 Moo 13, Ban Non Sung, Phang Khwang, Mueang Sakon Nakhon, Sakon Nakhon 47000',
  },
  whatsappNumber: '66883128162',
  whatsappDisplay: '+66 88 312 8162',
  supportedLocales: APP_LOCALES,
  currency: 'USD',
  heroImage:
    'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=2000&q=75',
};

/** Labels in the language switcher, written in their own language. */
export const LOCALE_NAMES: Record<AppLocale, string> = {
  pl: 'Polski',
  en: 'English',
  ru: 'Русский',
  de: 'Deutsch',
  zh: '中文',
};

export function whatsappLink(text?: string): string {
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${SITE_CONFIG.whatsappNumber}${query}`;
}
