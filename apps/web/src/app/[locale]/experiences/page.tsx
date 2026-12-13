import { Search, SlidersHorizontal } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { ExperienceCard } from '@/components/experience-card';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { listDestinations, listExperiences } from '@/lib/data/catalog';

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('Explore'), getLocale()]);
  return {
    title: t('title'),
    description:
      'Book handpicked Hurghada experiences — diving, desert safaris, boat trips and more.',
    alternates: { canonical: `/${locale}/experiences` },
  };
}

const SORTS = new Set(['price_asc', 'price_desc', 'rating']);
const PRICES = new Set(['50', '100', '200']);

export default async function ExperiencesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [t, locale, params] = await Promise.all([
    getTranslations('Explore'),
    getLocale(),
    searchParams,
  ]);

  const q = typeof params.q === 'string' ? params.q.trim() : '';
  const destination = typeof params.destination === 'string' ? params.destination : '';
  const sortRaw = typeof params.sort === 'string' ? params.sort : '';
  const sort = SORTS.has(sortRaw)
    ? (sortRaw as 'price_asc' | 'price_desc' | 'rating')
    : ('recommended' as const);
  const priceRaw = typeof params.max === 'string' ? params.max : '';
  const maxPrice = PRICES.has(priceRaw) ? Number(priceRaw) : undefined;

  const [destinations, experiences] = await Promise.all([
    listDestinations(locale),
    listExperiences(locale, {
      search: q || undefined,
      destinationSlug: destination || undefined,
      maxPrice,
      sort,
    }),
  ]);

  const hasFilters = Boolean(q || destination || maxPrice || sort !== 'recommended');

  return (
    <main>
      <SimpleHeader />
      <section className="bg-[var(--sand)] py-16">
        <div className="container">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[var(--coral)]">
            Hurghada · Sharm El Sheikh · Marsa Alam
          </p>
          <h1 className="display mt-3 text-5xl font-bold">{t('title')}</h1>
          <p className="mt-4 max-w-lg text-[var(--muted)]">
            Handpicked ways to see the Red Sea, from local hosts who know every hidden corner.
          </p>
        </div>
      </section>

      <section className="container py-10 lg:py-14">
        <form
          action=""
          method="get"
          className="mb-10 grid gap-3 rounded-2xl border border-[var(--line)] bg-white p-4 shadow-soft lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
        >
          <label className="relative block">
            <span className="sr-only">{t('searchPlaceholder')}</span>
            <Search
              size={17}
              className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              name="q"
              defaultValue={q}
              placeholder={t('searchPlaceholder')}
              className="w-full rounded-xl border border-[var(--line)] py-3 pe-4 ps-11 text-sm outline-none focus:border-[var(--deep)]"
            />
          </label>

          <label className="block">
            <span className="sr-only">{t('allDestinations')}</span>
            <select
              name="destination"
              defaultValue={destination}
              className="w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--deep)]"
            >
              <option value="">{t('allDestinations')}</option>
              {destinations.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="sr-only">{t('anyPrice')}</span>
            <select
              name="max"
              defaultValue={priceRaw}
              className="w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--deep)]"
            >
              <option value="">{t('anyPrice')}</option>
              <option value="50">{t('budget')}</option>
              <option value="100">{t('mid')}</option>
              <option value="200">{t('premium')}</option>
            </select>
          </label>

          <label className="block">
            <span className="sr-only">{t('sort')}</span>
            <select
              name="sort"
              defaultValue={sort}
              className="w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--deep)]"
            >
              <option value="recommended">{t('recommended')}</option>
              <option value="price_asc">{t('priceLow')}</option>
              <option value="price_desc">{t('priceHigh')}</option>
              <option value="rating">{t('rating')}</option>
            </select>
          </label>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--deep)] px-5 py-3 text-sm font-bold text-white"
          >
            <SlidersHorizontal size={16} /> {t('apply')}
          </button>
        </form>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--muted)]">
            {t('results', { count: experiences.length })}
          </p>
          {hasFilters ? (
            <Link href="/experiences" className="text-sm font-bold text-[var(--coral)]">
              {t('clear')}
            </Link>
          ) : null}
        </div>

        {experiences.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-6 py-16 text-center">
            <h2 className="font-bold">{t('noResults')}</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{t('noResultsHint')}</p>
            <Link
              href="/experiences"
              className="mt-5 inline-flex rounded-full bg-[var(--coral)] px-5 py-2.5 text-sm font-bold text-white"
            >
              {t('clear')}
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {experiences.map((experience) => (
              <ExperienceCard key={experience.slug} experience={experience} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
