import { MapPin } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { ExperienceCard } from '@/components/experience-card';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { getDestination, listExperiences } from '@/lib/data/catalog';
import { languageAlternates } from '@/lib/seo';

const FALLBACK_IMAGES: Record<string, string> = {
  hurghada:
    'https://images.unsplash.com/photo-1539650116574-75c0c6d73f6e?auto=format&fit=crop&w=2000&q=85',
  'sharm-el-sheikh':
    'https://images.unsplash.com/photo-1544551763-77ef2d0cfc6c?auto=format&fit=crop&w=2000&q=85',
  'marsa-alam':
    'https://images.unsplash.com/photo-1583212292454-1fe6229603b7?auto=format&fit=crop&w=2000&q=85',
};

const COUNTRY: Record<string, string> = {
  EG: 'Egypt',
  TR: 'Türkiye',
  AE: 'United Arab Emirates',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Destinations')]);
  const destination = await getDestination(locale, slug);
  if (!destination) return {};

  const description =
    destination.intro ??
    `${t('title')} — ${destination.name}. ${destination.productCount} experiences and stays.`;
  return {
    title: destination.name,
    description,
    alternates: languageAlternates(`/destinations/${slug}`, locale),
    openGraph: {
      title: destination.name,
      description,
      images: destination.heroImage ? [{ url: destination.heroImage }] : undefined,
    },
  };
}

export default async function DestinationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Destinations')]);
  const destination = await getDestination(locale, slug);
  if (!destination) notFound();

  const [experiences, stays] = await Promise.all([
    listExperiences(locale, { destinationSlug: slug, type: 'experience' }),
    listExperiences(locale, { destinationSlug: slug, type: 'stay' }),
  ]);

  const image = destination.heroImage ?? FALLBACK_IMAGES[slug] ?? FALLBACK_IMAGES.hurghada;

  return (
    <main id="main" className="flex min-h-screen flex-col">
      <SimpleHeader />
      <section className="relative h-[440px] overflow-hidden text-white">
        <img
          src={image}
          alt={destination.name}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[#07344d]/55" />
        <div className="container relative flex h-full flex-col justify-end pb-12">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[.2em] text-[#ffad91]">
            <MapPin size={15} /> {COUNTRY[destination.countryCode] ?? destination.countryCode}
          </p>
          <h1 className="display mt-3 text-6xl font-bold">{destination.name}</h1>
          <p className="mt-3 max-w-xl text-white/80">
            {destination.intro ?? 'Sea days, desert nights, and the kind of welcome you remember.'}
          </p>
        </div>
      </section>

      <section className="container py-16">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="text-sm text-[var(--muted)]">{t('explore')}</p>
            <h2 className="display mt-2 text-4xl font-bold">
              {t('thingsToDo', { name: destination.name })}
            </h2>
          </div>
          <Link href="/experiences" className="text-sm font-bold text-[var(--coral)]">
            {t('viewAll')}
          </Link>
        </div>
        {experiences.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--line)] bg-white p-10 text-center text-sm text-[var(--muted)]">
            {t('empty')}
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {experiences.map((experience) => (
              <ExperienceCard key={experience.slug} experience={experience} />
            ))}
          </div>
        )}

        {stays.length > 0 ? (
          <>
            <h2 className="display mt-16 text-3xl font-bold">
              {t('stays', { name: destination.name })}
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {stays.map((stay) => (
                <ExperienceCard key={stay.slug} experience={stay} basePath="/stays" />
              ))}
            </div>
          </>
        ) : null}
      </section>
      <SiteFooter />
    </main>
  );
}
