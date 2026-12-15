import { ArrowLeft, Check, Clock3, MapPin, ShieldCheck, Star, Users, X } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { BookingWidget } from '@/components/booking-widget';
import { ReviewList } from '@/components/review-list';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { getExperienceDetail } from '@/lib/data/catalog';
import { listPublishedReviews } from '@/lib/data/reviews';
import { languageAlternates, productJsonLd, siteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const experience = await getExperienceDetail(locale, slug);
  if (!experience) return {};

  return {
    title: experience.title,
    description: experience.summary || experience.description.slice(0, 160),
    alternates: languageAlternates(`/experiences/${slug}`, locale),
    openGraph: {
      title: experience.title,
      description: experience.summary || experience.description.slice(0, 160),
      images: [{ url: experience.image }],
    },
  };
}

export default async function ExperiencePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [locale, t, tr] = await Promise.all([
    getLocale(),
    getTranslations('Experience'),
    getTranslations('Reviews'),
  ]);
  const experience = await getExperienceDetail(locale, slug);
  if (!experience) notFound();
  const reviews = await listPublishedReviews(experience.id);

  const options = experience.options
    .map((option) => {
      const adult = option.prices.find((p) => p.audience === 'adult') ?? option.prices[0];
      const child = option.prices.find((p) => p.audience === 'child');
      return {
        id: option.id,
        name: option.name,
        adultMinor: adult?.amountMinor ?? 0,
        childMinor: child?.amountMinor ?? null,
        currency: adult?.currency ?? experience.currency,
        durationMinutes: option.durationMinutes,
      };
    })
    .filter((option) => option.adultMinor > 0);

  const jsonLd = productJsonLd({
    name: experience.title,
    description: experience.summary || experience.description.slice(0, 160),
    image: experience.image,
    url: `${siteUrl()}/${locale}/experiences/${slug}`,
    priceMinor: experience.price * 100,
    currency: experience.currency,
    rating: experience.rating,
    ratingCount: experience.ratingCount,
    type: 'experience',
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
          href="/experiences"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--deep)] sm:mb-8"
        >
          <ArrowLeft size={16} /> {t('backToAll')}
        </Link>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:gap-12 lg:items-start">
          <div className="min-w-0">
            <div className="overflow-hidden rounded-[1.25rem] bg-[#dce8e8] sm:rounded-[1.5rem]">
              <img
                src={experience.image}
                alt={experience.title}
                className="aspect-[4/3] h-full w-full object-cover sm:aspect-[5/4] lg:aspect-[4/3]"
              />
            </div>
            <div className="mt-6 flex flex-wrap gap-2.5 sm:mt-8 sm:gap-3">
              {experience.highlights.slice(0, 4).map((tag) => (
                <span key={tag} className="rounded-full bg-[var(--sand)] px-3.5 py-2 text-sm sm:px-4">
                  {tag}
                </span>
              ))}
            </div>
            <h1 className="display mt-5 text-[clamp(2rem,6vw,3.25rem)] font-bold leading-[1.06] sm:mt-6">{experience.title}</h1>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--muted)]">
              <span className="flex items-center gap-2">
                <MapPin size={16} className="shrink-0" /> {experience.destinationName}
              </span>
              <span className="flex items-center gap-2">
                <Clock3 size={16} className="shrink-0" /> {experience.duration} {t('hours')}
              </span>
              {experience.ratingCount > 0 ? (
                <span className="flex items-center gap-1 text-[var(--ink)]">
                  <Star size={15} fill="currentColor" className="text-[#f7aa43]" />{' '}
                  {experience.rating.toFixed(1)}
                  <span className="text-[var(--muted)]">({experience.ratingCount})</span>
                </span>
              ) : null}
            </div>
            <p className="mt-6 max-w-3xl text-base leading-7 text-[var(--muted)] sm:mt-8 sm:text-lg sm:leading-8">{experience.description}</p>

            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {experience.included.length > 0 ? (
                <Info title={t('included')} items={experience.included} />
              ) : null}
              {experience.excluded.length > 0 ? (
                <Info title={t('notIncluded')} items={experience.excluded} negative />
              ) : null}
              {experience.whatToBring.length > 0 ? (
                <Info title={t('bring')} items={experience.whatToBring} />
              ) : null}
            </div>

            <div className="mt-12">
              <h2 className="text-2xl">{t('goodToKnow')}</h2>
              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                <FactRow icon={<Clock3 size={17} />} label={t('duration')}>
                  {experience.duration} {t('hours')}
                </FactRow>
                {experience.freeCancellationHours > 0 ? (
                  <FactRow icon={<ShieldCheck size={17} />} label={t('instant')}>
                    {t('freeCancelHours', { hours: experience.freeCancellationHours })}
                  </FactRow>
                ) : null}
                <FactRow icon={<Users size={17} />} label={t('groupSize')}>
                  {t('maxGuests', { count: experience.maxParticipants })}
                </FactRow>
                {experience.meetingPoint ? (
                  <FactRow icon={<MapPin size={17} />} label={t('meeting')}>
                    {experience.meetingPoint}
                  </FactRow>
                ) : null}
              </dl>
            </div>
          </div>

          {options.length > 0 ? (
            <BookingWidget
              productSlug={experience.slug}
              productTitle={experience.title}
              destinationName={experience.destinationName}
              image={experience.image}
              locale={locale}
              options={options}
              slots={experience.slots.map((slot) => ({
                id: slot.id,
                optionId: slot.optionId,
                date: slot.date,
                startTime: slot.startTime,
                remaining: slot.remaining,
              }))}
              maxParticipants={experience.maxParticipants}
              instantConfirmation={experience.instantConfirmation}
              freeCancellationHours={experience.freeCancellationHours}
              labels={{
                book: t('book'),
                date: t('date'),
                guests: t('guests'),
                adults: t('adults'),
                children: t('children'),
                soldOut: t('soldOut'),
                from: t('from'),
                perPerson: t('perPerson'),
                option: t('option'),
                time: t('time'),
                left: t('spotsLeft'),
                total: t('total'),
                instant: t('instant'),
                freeCancel: t('freeCancelWidget', { hours: experience.freeCancellationHours }),
              }}
            />
          ) : (
            <aside className="h-fit rounded-2xl border border-[var(--line)] bg-white p-5 text-sm text-[var(--muted)] shadow-soft sm:p-7 lg:sticky lg:top-8">
              <h2 className="text-base font-bold text-[var(--ink)]">{t('notBookableTitle')}</h2>
              <p className="mt-2 leading-6">{t('notBookableText')}</p>
              <Link href="/experiences" className="btn btn-outline mt-5 w-full sm:w-auto">
                {t('backToAll')}
              </Link>
            </aside>
          )}
        </div>

        <section className="mt-16 border-t border-[var(--line)] pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="display text-3xl font-bold">{tr('title')}</h2>
            {experience.ratingCount > 0 ? (
              <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
                <Star size={15} fill="currentColor" className="text-[#f7aa43]" />
                {tr('summary', {
                  rating: experience.rating.toFixed(1),
                  count: experience.ratingCount,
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

function FactRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-[var(--line)] bg-white p-4">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--sand)] text-[var(--coral)]">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
          {label}
        </dt>
        <dd className="mt-0.5 text-sm font-semibold text-[var(--ink)]">{children}</dd>
      </div>
    </div>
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
