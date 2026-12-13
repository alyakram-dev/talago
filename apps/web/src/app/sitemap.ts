import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { listDestinations, publishedProducts } from '@/lib/data/catalog';

export const dynamic = 'force-dynamic';

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

function alternates(path: string) {
  return {
    languages: Object.fromEntries(
      routing.locales.map((locale) => [locale, `${siteUrl}/${locale}${path}`]),
    ),
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [destinations, products] = await Promise.all([listDestinations('en'), publishedProducts()]);

  const staticPaths = ['', '/experiences', '/stays', '/destinations'];
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of routing.locales) {
    for (const path of staticPaths) {
      entries.push({
        url: `${siteUrl}/${locale}${path}`,
        lastModified: now,
        changeFrequency: path === '' ? 'daily' : 'weekly',
        priority: path === '' ? 1 : 0.8,
        alternates: alternates(path),
      });
    }
    for (const destination of destinations) {
      entries.push({
        url: `${siteUrl}/${locale}/destinations/${destination.slug}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.7,
        alternates: alternates(`/destinations/${destination.slug}`),
      });
    }
    for (const product of products) {
      if (product.type === 'experience') {
        entries.push({
          url: `${siteUrl}/${locale}/experiences/${product.slug}`,
          lastModified: now,
          changeFrequency: 'weekly',
          priority: 0.9,
          alternates: alternates(`/experiences/${product.slug}`),
        });
      } else if (product.type === 'stay') {
        entries.push({
          url: `${siteUrl}/${locale}/stays/${product.slug}`,
          lastModified: now,
          changeFrequency: 'weekly',
          priority: 0.9,
          alternates: alternates(`/stays/${product.slug}`),
        });
      }
    }
  }

  return entries;
}
