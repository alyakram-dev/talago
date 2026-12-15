import { ArrowRight, Compass, MapPin, Sparkles } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { ExperienceCard } from '@/components/experience-card';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { getDestination, listExperiences } from '@/lib/data/catalog';
import { languageAlternates } from '@/lib/seo';

export const dynamic = 'force-dynamic';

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
  const country = COUNTRY[destination.countryCode] ?? destination.countryCode;

  return (
    <main id="main" className="flex min-h-screen flex-col">
      <SimpleHeader />

      <section className="relative flex min-h-[420px] items-end overflow-hidden bg-[var(--deep)] text-white sm:min-h-[520px]">
        <img
          src={image}
          alt={`${destination.name}, ${country}`}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(4,30,45,0.9)_0%,rgba(7,52,77,0.58)_52%,rgba(7,52,77,0.2)_100%)]" />
        <div className="container relative pb-10 pt-24 sm:pb-14 sm:pt-28">
          <nav className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-white/65">
            <Link href="/destinations" className="hover:text-white">
              {t('title')}
            </Link>
            <span>/</span>
            <span className="truncate text-white">{destination.name}</span>
          </nav>
          <p className="mt-6 flex items-center gap-2 text-xs font-bold uppercase tracking-[.22em] text-[#ffb499]">
            <MapPin size={14} /> {country}
          </p>
          <h1 className="display mt-3 text-[clamp(2.4rem,9vw,4.5rem)] leading-[1.02]">
            {destination.name}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-white/82 sm:text-lg sm:leading-8">
            {destination.intro ?? 'Sea days, desert nights, and the kind of welcome you remember.'}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a href="#things-to-do" className="btn btn-primary w-full sm:w-auto">
              {t('thingsToDo', { name: destination.name })} <ArrowRight size={16} />
            </a>
            <Link href="/experiences" className="btn btn-ghost-light w-full sm:w-auto">
              {t('viewAll')}
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="container grid gap-5 py-7 sm:grid-cols-3 sm:gap-6 sm:py-8">
          <Fact
            icon={<Compass size={18} />}
            value={String(destination.productCount)}
            label={t('experiencesCount', { count: destination.productCount })}
          />
          <Fact
            icon={<Sparkles size={18} />}
            value={String(stays.length)}
            label={t('staysCount', { count: stays.length })}
          />
          <Fact icon={<MapPin size={18} />} value={country} label={t('eyebrow')} />
        </div>
      </section>

      <section id="things-to-do" className="section">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-xl">
              <p className="eyebrow">{t('explore')}</p>
              <h2 className="mt-4 text-4xl sm:text-5xl">
                {t('thingsToDo', { name: destination.name })}
              </h2>
            </div>
            <Link href="/experiences" className="btn btn-outline">
              {t('viewAll')} <ArrowRight size={16} />
            </Link>
          </div>

          {experiences.length === 0 ? (
            <p className="mt-10 rounded-2xl border border-dashed border-[var(--line)] bg-white p-10 text-center text-sm text-[var(--muted)]">
              {t('empty')}
            </p>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {experiences.map((experience) => (
                <ExperienceCard key={experience.slug} experience={experience} />
              ))}
            </div>
          )}
        </div>
      </section>

      {stays.length > 0 ? (
        <section className="section-tight bg-[var(--sand)]">
          <div className="container">
            <p className="eyebrow">{t('staysEyebrow')}</p>
            <h2 className="mt-4 text-4xl sm:text-5xl">{t('stays', { name: destination.name })}</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {stays.map((stay) => (
                <ExperienceCard key={stay.slug} experience={stay} basePath="/stays" />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <SiteFooter />
    </main>
  );
}

function Fact({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--sand)] text-[var(--coral)]">
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-xl font-bold text-[var(--deep)] sm:truncate">{value}</div>
        <div className="text-xs leading-5 text-[var(--muted)] sm:truncate">{label}</div>
      </div>
    </div>
  );
}