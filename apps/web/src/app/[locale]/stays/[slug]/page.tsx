import { ArrowLeft, Check, Clock3, MapPin, Star, X } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { ReviewList } from '@/components/review-list';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { StayBookingPanel } from '@/components/stay-booking-panel';
import { Link } from '@/i18n/navigation';
import { getExperienceDetail } from '@/lib/data/catalog';
import { listPublishedReviews } from '@/lib/data/reviews';
import { formatMoney } from '@/lib/format';
import { languageAlternates, productJsonLd, siteUrl } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const stay = await getExperienceDetail(locale, slug);
  if (!stay) return {};

  const description = stay.summary || stay.description.slice(0, 160);
  return {
    title: stay.title,
    description,
    alternates: languageAlternates(`/stays/${slug}`, locale),
    openGraph: { title: stay.title, description, images: [{ url: stay.image }] },
  };
}

export default async function StayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [locale, t, tr] = await Promise.all([
    getLocale(),
    getTranslations('Stays'),
    getTranslations('Reviews'),
  ]);
  const stay = await getExperienceDetail(locale, slug);
  if (!stay) notFound();
  const reviews = await listPublishedReviews(stay.id);

  const prices = stay.options.flatMap((option) => option.prices);
  const from = prices.length
    ? prices.reduce((min, p) => (p.amountMinor < min.amountMinor ? p : min), prices[0]!)
    : null;
  const bookable = stay.options
    .map((option) => {
      const adult = option.prices.find((p) => p.audience === 'adult') ?? option.prices[0];
      return adult
        ? {
            id: option.id,
            name: option.name,
            adultMinor: adult.amountMinor,
            currency: adult.currency,
          }
        : null;
    })
    .find((option): option is NonNullable<typeof option> => option !== null);
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  const jsonLd = productJsonLd({
    name: stay.title,
    description: stay.summary || stay.description.slice(0, 160),
    image: stay.image,
    url: `${siteUrl()}/${locale}/stays/${slug}`,
    priceMinor: from ? from.amountMinor : stay.price * 100,
    currency: from ? from.currency : stay.currency,
    rating: stay.rating,
    ratingCount: stay.ratingCount,
    type: 'stay',
  });

  return (
    <main id="main" className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SimpleHeader />
      <div className="container py-6 sm:py-8">
        <Link
          href="/stays"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--deep)] sm:mb-8"
        >
          <ArrowLeft size={16} /> {t('back')}
        </Link>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:items-start lg:gap-12">
          <div className="min-w-0">
            <div className="overflow-hidden rounded-[1.25rem] bg-[#dce8e8] sm:rounded-[1.5rem]">
              <img src={stay.image} alt={stay.title} className="aspect-[4/3] h-full w-full object-cover sm:aspect-[5/4] lg:aspect-[4/3]" />
            </div>
            <h1 className="display mt-6 text-[clamp(2rem,6vw,3.25rem)] font-bold leading-[1.06] sm:mt-7">{stay.title}</h1>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--muted)]">
              <span className="flex items-center gap-2">
                <MapPin size={16} className="shrink-0" /> {stay.destinationName}
              </span>
              {stay.ratingCount > 0 ? (
                <span className="flex items-center gap-1 text-[var(--ink)]">
                  <Star size={15} fill="currentColor" className="text-[#f7aa43]" />{' '}
                  {stay.rating.toFixed(1)}
                  <span className="text-[var(--muted)]">({stay.ratingCount})</span>
                </span>
              ) : null}
              <span className="flex items-center gap-2">
                <Clock3 size={16} className="shrink-0" /> {t('checkIn')}
              </span>
            </div>
            <p className="mt-6 max-w-3xl text-base leading-7 text-[var(--muted)] sm:mt-8 sm:text-lg sm:leading-8">{stay.description}</p>

            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {stay.included.length > 0 ? (
                <Info title={t('included')} items={stay.included} />
              ) : null}
              {stay.excluded.length > 0 ? (
                <Info title={t('notIncluded')} items={stay.excluded} negative />
              ) : null}
            </div>

            {stay.meetingPoint ? (
              <div className="mt-10 rounded-2xl border border-[var(--line)] bg-white p-5">
                <h2 className="flex items-center gap-2 font-bold">
                  <MapPin size={17} className="text-[var(--coral)]" /> {t('location')}
                </h2>
                <p className="mt-2 text-sm text-[var(--muted)]">{stay.meetingPoint}</p>
              </div>
            ) : null}
          </div>

          {bookable ? (
            <StayBookingPanel
              productSlug={stay.slug}
              productTitle={stay.title}
              destinationName={stay.destinationName}
              image={stay.image}
              locale={locale}
              option={bookable}
              maxParticipants={stay.maxParticipants}
              freeCancellationHours={stay.freeCancellationHours}
              checkInDefault={tomorrow}
            />
          ) : (
            <aside className="h-fit rounded-2xl border border-[var(--line)] bg-white p-5 shadow-soft sm:p-7 lg:sticky lg:top-8">
              <div className="text-sm text-[var(--muted)]">{t('from')}</div>
              <div className="mt-1 text-2xl font-bold sm:text-3xl">
                {from ? formatMoney(from.amountMinor, from.currency, locale) : '—'}{' '}
                <span className="text-sm font-normal text-[var(--muted)]">/ {t('night')}</span>
              </div>
              <p className="mt-4 text-sm leading-6 text-[var(--muted)]">{t('enquiryText')}</p>
              <a
                href="mailto:support@example.com"
                className="mt-6 block rounded-xl bg-[var(--coral)] py-4 text-center font-bold text-white transition hover:bg-[#d85e40]"
              >
                {t('enquire')}
              </a>
              <p className="mt-4 text-center text-xs leading-5 text-[var(--muted)]">
                {t('cancelNote', { hours: stay.freeCancellationHours })}
              </p>
            </aside>
          )}
        </div>

        <section className="mt-16 border-t border-[var(--line)] pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="display text-3xl font-bold">{tr('title')}</h2>
            {stay.ratingCount > 0 ? (
              <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
                <Star size={15} fill="currentColor" className="text-[#f7aa43]" />
                {tr('summary', {
                  rating: stay.rating.toFixed(1),
                  count: stay.ratingCount,
                })}
              </p>
            ) : null}
          </div>
          <ReviewList reviews={reviews} locale={locale} empty={tr('empty')} reply={tr('reply')} />
        </section>
      </div>
      <SiteFooter />
    </main>
  );
}

function Info({ title, items, negative }: { title: string; items: string[]; negative?: boolean }) {
  return (
    <div>
      <h2 className="font-bold">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm leading-6 text-[var(--muted)]">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            {negative ? (
              <X size={16} className="mt-1 shrink-0 text-[var(--muted)]" />
            ) : (
              <Check size={16} className="mt-1 shrink-0 text-[var(--coral)]" />
            )}
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
