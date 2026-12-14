import { ArrowUpRight, MapPin } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { listDestinations } from '@/lib/data/catalog';
import { languageAlternates } from '@/lib/seo';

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
      <section className="bg-[var(--sand)] py-16">
        <div className="container">
          <p className="text-sm uppercase tracking-[.2em] text-[var(--coral)]">{t('eyebrow')}</p>
          <h1 className="display mt-3 max-w-2xl text-5xl font-bold">{t('title')}</h1>
          <p className="mt-4 max-w-xl text-[var(--muted)]">{t('subtitle')}</p>
        </div>
      </section>
      <section className="container py-14">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {destinations.map((destination) => (
            <Link
              key={destination.slug}
              href={`/destinations/${destination.slug}`}
              className="group relative overflow-hidden rounded-3xl bg-[var(--deep)]"
            >
              <img
                src={
                  destination.heroImage ??
                  FALLBACK_IMAGES[destination.slug] ??
                  FALLBACK_IMAGES.hurghada
                }
                alt={destination.name}
                className="h-80 w-full object-cover opacity-80 transition duration-700 group-hover:scale-105 group-hover:opacity-70"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#062c42] via-[#062c42]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/70">
                  <MapPin size={13} /> {destination.countryCode}
                </p>
                <div className="mt-1 flex items-end justify-between gap-3">
                  <div>
                    <h2 className="display text-3xl font-bold">{destination.name}</h2>
                    <p className="mt-1 text-sm text-white/70">
                      {destination.productCount} experiences
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 transition group-hover:bg-[var(--coral)]">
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
