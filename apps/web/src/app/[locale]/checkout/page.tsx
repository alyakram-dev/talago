import { CalendarDays, Clock3, MapPin, ShieldCheck, Ticket } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { getCheckoutQuote } from '@/lib/data/booking';
import { formatDuration, formatMoney } from '@/lib/format';
import { CheckoutForm, CheckoutTotal } from './checkout-form';

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) => (typeof params[key] === 'string' ? (params[key] as string) : '');
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Checkout')]);

  const productSlug = get('product');
  if (!productSlug) notFound();

  const result = await getCheckoutQuote({
    locale,
    productSlug,
    optionId: get('option'),
    slotId: get('slot'),
    adults: Number(get('adults') || 1),
    children: Number(get('children') || 0),
  });

  if (!result.ok) {
    const key = `error_${result.error}`;
    const message = t.has(key) ? t(key) : t('error_generic');
    return (
      <main>
        <SimpleHeader />
        <div className="container flex min-h-[60vh] items-center justify-center py-16">
          <div className="max-w-md rounded-2xl border border-[var(--line)] bg-white p-8 text-center shadow-soft">
            <Ticket size={36} className="mx-auto text-[var(--coral)]" />
            <h1 className="display mt-4 text-2xl font-bold">{message}</h1>
            <Link
              href={`/experiences/${productSlug}`}
              className="mt-6 inline-flex rounded-full bg-[var(--deep)] px-6 py-3 text-sm font-semibold text-white"
            >
              {t('summary')}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const quote = result.quote;
  const dateLabel = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${quote.serviceDate}T12:00:00Z`));

  return (
    <main className="bg-[#f7f8f8]">
      <SimpleHeader />
      <div className="container py-10 lg:py-14">
        <h1 className="display text-4xl font-bold">{t('title')}</h1>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_.85fr]">
          <section className="rounded-2xl border border-[var(--line)] bg-white p-6 shadow-soft sm:p-8">
            <div className="flex items-start gap-4 rounded-xl bg-[#f7f8f8] p-4">
              {quote.image ? (
                <img
                  src={quote.image}
                  alt={quote.productTitle}
                  className="h-20 w-24 shrink-0 rounded-lg object-cover"
                />
              ) : null}
              <div>
                <h2 className="font-bold leading-snug">{quote.productTitle}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--muted)]">
                  <MapPin size={13} /> {quote.destinationName}
                  <span>·</span>
                  <Clock3 size={13} /> {formatDuration(quote.durationMinutes, 'h')}
                </p>
              </div>
            </div>
            <CheckoutForm
              locale={locale}
              productId={quote.productId}
              optionId={quote.optionId}
              slotId={quote.slotId}
              adults={quote.adults}
              childCount={quote.children}
            />
          </section>

          <aside className="h-fit rounded-2xl border border-[var(--line)] bg-white p-6 shadow-soft sm:p-8">
            <h2 className="text-lg font-bold">{t('summary')}</h2>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-4">
                <dt className="flex items-center gap-2 text-[var(--muted)]">
                  <CalendarDays size={15} /> {t('date')}
                </dt>
                <dd className="text-end font-medium">{dateLabel}</dd>
              </div>
              {quote.startTime ? (
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-2 text-[var(--muted)]">
                    <Clock3 size={15} /> {t('time')}
                  </dt>
                  <dd className="font-medium">{quote.startTime.slice(0, 5)}</dd>
                </div>
              ) : null}
              <div className="flex items-start justify-between gap-4">
                <dt className="flex items-center gap-2 text-[var(--muted)]">
                  <Ticket size={15} /> {t('option')}
                </dt>
                <dd className="text-end font-medium">{quote.optionName}</dd>
              </div>
            </dl>

            <div className="my-6 border-t border-[var(--line)]" />
            <CheckoutTotal
              totalMinor={quote.totalMinor}
              currency={quote.currency}
              locale={locale}
              adults={quote.adults}
              childCount={quote.children}
              adultMinor={quote.adultMinor}
              childMinor={quote.childMinor}
            />

            <div className="mt-6 space-y-2 rounded-xl bg-[#f7f8f8] p-4 text-xs leading-5 text-[var(--muted)]">
              {quote.instantConfirmation ? (
                <p className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-[var(--coral)]" /> {t('instant')}
                </p>
              ) : null}
              <p>
                {quote.freeCancellationHours > 0
                  ? t('freeCancel', { hours: quote.freeCancellationHours })
                  : t('nonRefundable')}
              </p>
            </div>

            <p className="mt-4 text-xs text-[var(--muted)]">
              {quote.remaining} seats left at this time.
            </p>
            <p className="mt-1 text-sm font-semibold">
              {formatMoney(quote.totalMinor, quote.currency, locale)}
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
