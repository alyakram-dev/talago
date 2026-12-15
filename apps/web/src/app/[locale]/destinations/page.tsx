import { ArrowUpRight, MapPin } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { listDestinations } from '@/lib/data/catalog';
import { languageAlternates } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const FALLBACK_IMAGES: Record<string, string> = {
  hurghada:
    'https://images.unsplash.com/photo-1539650116574-75c0c6d73f6e?auto=format&fit=crop&w=1200&q=85',
  'sharm-el-sheikh':
    'https://images.unsplash.com/photo-1544551763-77ef2d0cfc6c?auto=format&fit=crop&w=1200&q=85',
  'marsa-alam':
    'https://images.unsplash.com/photo-1583212292454-1fe6229603b7?auto=format&fit=crop&w=1200&q=85',
};

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Destinations')]);
  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: languageAlternates('/destinations', locale),
  };
}

export default async function DestinationsPage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Destinations')]);
  const destinations = await listDestinations(locale);

  return (
    <main id="main" className="flex min-h-screen flex-col">
      <SimpleHeader />
      <section className="border-b border-[var(--line)] bg-[var(--sand)]">
        <div className="container py-14 lg:py-20">
          <p className="eyebrow">{t('eyebrow')}</p>
          <h1 className="display mt-4 max-w-3xl text-4xl sm:text-5xl">{t('title')}</h1>
          <p className="mt-4 max-w-xl text-[var(--muted)]">{t('subtitle')}</p>
        </div>
      </section>
      <section className="container flex-1 py-12 lg:py-16">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {destinations.map((destination) => (
            <Link
              key={destination.slug}
              href={`/destinations/${destination.slug}`}
              className="group relative overflow-hidden rounded-[var(--radius-lg)] bg-[var(--deep)] shadow-[var(--shadow-sm)]"
            >
              <div className="media aspect-[4/5] sm:aspect-[4/3]">
                <img
                  src={
                    destination.heroImage ??
                    FALLBACK_IMAGES[destination.slug] ??
                    FALLBACK_IMAGES.hurghada
                  }
                  alt={destination.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[rgba(4,28,42,0.9)] via-[rgba(4,28,42,0.05)] to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.18em] text-white/70">
                  <MapPin size={13} /> {destination.countryCode}
                </p>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <div>
                    <h2 className="display text-3xl">{destination.name}</h2>
                    <p className="mt-1 text-sm text-white/75">
                      {t('experiencesCount', { count: destination.productCount })}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 backdrop-blur transition group-hover:bg-[var(--coral)]">
                    <ArrowUpRight size={18} />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
