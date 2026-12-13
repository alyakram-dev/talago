import { ArrowLeft, Check, Clock3, MapPin, Star, X } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { getExperienceDetail } from '@/lib/data/catalog';
import { formatMoney } from '@/lib/format';

export default async function StayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Stays')]);
  const stay = await getExperienceDetail(locale, slug);
  if (!stay) notFound();

  const prices = stay.options.flatMap((option) => option.prices);
  const from = prices.length
    ? prices.reduce((min, p) => (p.amountMinor < min.amountMinor ? p : min), prices[0]!)
    : null;

  return (
    <main>
      <SimpleHeader />
      <div className="container py-8">
        <Link
          href="/stays"
          className="mb-8 inline-flex items-center gap-2 text-sm text-[var(--muted)]"
        >
          <ArrowLeft size={16} /> {t('back')}
        </Link>
        <div className="grid gap-12 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <div className="aspect-[1.4] overflow-hidden rounded-[1.5rem] bg-[#dce8e8]">
              <img src={stay.image} alt={stay.title} className="h-full w-full object-cover" />
            </div>
            <h1 className="display mt-7 text-4xl font-bold sm:text-5xl">{stay.title}</h1>
            <div className="mt-4 flex flex-wrap gap-5 text-sm text-[var(--muted)]">
              <span className="flex items-center gap-2">
                <MapPin size={16} /> {stay.destinationName}
              </span>
              <span className="flex items-center gap-1 text-[var(--ink)]">
                <Star size={15} fill="currentColor" className="text-[#f7aa43]" />{' '}
                {stay.rating.toFixed(1)}
                {stay.ratingCount > 0 ? (
                  <span className="text-[var(--muted)]">({stay.ratingCount})</span>
                ) : null}
              </span>
              <span className="flex items-center gap-2">
                <Clock3 size={16} /> {t('checkIn')}
              </span>
            </div>
            <p className="mt-8 text-lg leading-8 text-[var(--muted)]">{stay.description}</p>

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

          <aside className="h-fit rounded-2xl border border-[var(--line)] bg-white p-7 shadow-soft lg:sticky lg:top-8">
            <div className="text-sm text-[var(--muted)]">{t('from')}</div>
            <div className="mt-1 text-3xl font-bold">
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
        </div>
      </div>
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
