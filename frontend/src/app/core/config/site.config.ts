export const SITE_CONFIG = {
  name: 'Apartamenty Tajlandia',
  email: 'kontakt@apartamenty-tajlandia.pl',
  whatsappNumber: '48600000000',
  whatsappDisplay: '+48 600 000 000',
  supportedLocales: ['pl', 'en'] as const,
};

export function whatsappLink(text?: string): string {
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${SITE_CONFIG.whatsappNumber}${query}`;
}
