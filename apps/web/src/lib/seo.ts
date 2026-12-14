import { routing } from '@/i18n/routing';

const FALLBACK_SITE = 'http://localhost:3000';

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || FALLBACK_SITE).replace(/\/$/, '');
}

/**
 * روابط اللغات للـ SEO (hreflang) لمسار واحد بلا بادئة اللغة.
 * مثال: languageAlternates('/experiences', 'de') → canonical + 11 لغة + x-default.
 */
export function languageAlternates(path: string, locale: string) {
  const clean = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  const languages: Record<string, string> = {};
  for (const code of routing.locales) {
    languages[code] = `${siteUrl()}/${code}${clean}`;
  }
  languages['x-default'] = `${siteUrl()}/${routing.defaultLocale}${clean}`;
  return {
    canonical: `${siteUrl()}/${locale}${clean}`,
    languages,
  };
}

export type ProductJsonLdInput = {
  name: string;
  description: string;
  image: string;
  url: string;
  priceMinor: number;
  currency: string;
  rating?: number;
  ratingCount?: number;
  type: 'experience' | 'stay' | 'transfer';
};

/** بيانات منظمة Product — تساعد جوجل على عرض السعر والتقييم في نتائج البحث. */
export function productJsonLd(input: ProductJsonLdInput) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: input.name,
    description: input.description,
    image: [input.image],
    url: input.url,
    category:
      input.type === 'stay' ? 'Accommodation' : input.type === 'transfer' ? 'Transport' : 'Tour',
    offers: {
      '@type': 'Offer',
      price: (input.priceMinor / 100).toFixed(2),
      priceCurrency: input.currency,
      availability: 'https://schema.org/InStock',
      url: input.url,
    },
    ...(input.rating && input.ratingCount
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: input.rating.toFixed(1),
            reviewCount: input.ratingCount,
          },
        }
      : {}),
  };
}
