import { BedDouble, CalendarDays, CheckCircle2, Clock3, Ticket, XCircle } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { getCheckoutGroupByReference } from '@/lib/data/cart';
import { formatMoney } from '@/lib/format';

function formatDate(value: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00Z`));
}

export default async function GroupBookingPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const [locale, t, tCart] = await Promise.all([
    getLocale(),
    getTranslations('Booking'),
    getTranslations('Cart'),
  ]);
  const group = await getCheckoutGroupByReference(reference.toUpperCase());
  if (!group) notFound();

  const confirmed = group.status === 'paid';
  const cancelled = group.status === 'cancelled' || group.status === 'failed';
  const pending = !confirmed && !cancelled;

  return (
    <main id="main" className="flex min-h-screen flex-col bg-[#f7f8f8]">
      <SimpleHeader />
      <div className="container max-w-4xl flex-1 py-8 sm:py-10 lg:py-16">
        <div className="rounded-[1.5rem] border border-[var(--line)] bg-white p-5 shadow-soft sm:p-8 lg:p-10">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            {confirmed ? (
              <CheckCircle2 size={54} className="text-emerald-600" />
            ) : cancelled ? (
              <XCircle size={54} className="text-red-500" />
            ) : (
              <Ticket size={54} className="text-[var(--coral)]" />
            )}
            <div>
              <h1 className="display text-[clamp(1.9rem,5.5vw,2.6rem)] font-bold leading-[1.1]">
                {confirmed
                  ? t('confirmedTitle')
                  : cancelled
                    ? t('status_cancelled')
                    : t('pendingTitle')}
              </h1>
              <p className="mt-2 text-sm text-[var(--muted)]">
                {confirmed
                  ? tCart('groupConfirmedText', { count: group.bookings.length })
                  : cancelled
                    ? tCart('groupCancelledText')
                    : tCart('groupPendingText')}
              </p>
            </div>
          </div>

          {pending && group.paymentRedirectUrl ? (
            <a
              href={group.paymentRedirectUrl}
              className="mt-7 inline-flex rounded-full bg-[var(--coral)] px-6 py-3 text-sm font-bold text-white"
            >
              {t('completePayment')}
            </a>
          ) : null}

          <div className="mt-8 grid gap-4 rounded-2xl bg-[#f7f8f8] p-5 sm:grid-cols-3">
            <div>
              <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
                {tCart('groupReference')}
              </div>
              <div className="mt-1 font-bold">{group.reference}</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
                {tCart('items', { count: group.bookings.length })}
              </div>
              <div className="mt-1 font-bold">
                {formatMoney(group.totalMinor, group.currency, locale)}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
                {t('status')}
              </div>
              <div className="mt-1 font-bold">
                {confirmed
                  ? t('status_confirmed')
                  : cancelled
                    ? t('status_cancelled')
                    : t('status_pending')}
              </div>
            </div>
          </div>

          {group.discountMinor > 0 ? (
            <p className="mt-4 rounded-xl bg-[#eef7f1] px-4 py-3 text-sm font-semibold text-emerald-800">
              {t('discount')}
              {group.couponCode ? ` · ${group.couponCode}` : ''} · −
              {formatMoney(group.discountMinor, group.currency, locale)}
            </p>
          ) : null}

          <div className="mt-8 space-y-4">
            {group.bookings.map((booking) => (
              <div
                key={booking.id}
                className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] p-4 sm:flex-row sm:items-center"
              >
                {booking.image ? (
                  <img
                    src={booking.image}
                    alt={booking.productTitle}
                    className="h-40 w-full rounded-xl object-cover sm:h-24 sm:w-32 sm:shrink-0"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
                    {booking.type === 'stay' ? (
                      <>
                        <BedDouble size={13} /> {tCart('staysTitle')}
                      </>
                    ) : (
                      <>
                        <Ticket size={13} /> {tCart('experiencesTitle')}
                      </>
                    )}
                  </div>
                  <h2 className="mt-1 font-bold leading-snug">{booking.productTitle}</h2>
                  <p className="text-xs text-[var(--muted)]">{booking.optionName}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays size={12} />
                      {formatDate(booking.serviceDate, locale)}
                      {booking.serviceEndDate
                        ? ` → ${formatDate(booking.serviceEndDate, locale)}`
                        : ''}
                    </span>
                    {booking.startTime ? (
                      <span className="flex items-center gap-1.5">
                        <Clock3 size={12} /> {booking.startTime.slice(0, 5)}
                      </span>
                    ) : null}
                    {booking.nights ? (
                      <span>{tCart('nightsCount', { nights: booking.nights })}</span>
                    ) : null}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-mono font-bold text-[var(--deep)]">
                      {booking.reference}
                    </span>
                    {booking.voucherCode ? (
                      <span className="rounded-full bg-[#f0f7f5] px-2 py-0.5 font-semibold text-[var(--deep)]">
                        {booking.voucherCode}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="text-sm font-bold">
                  {formatMoney(booking.totalMinor, booking.currency, locale)}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/experiences" className="btn btn-dark w-full sm:w-auto">
              {tCart('browse')}
            </Link>
            <Link href="/account" className="btn btn-outline w-full sm:w-auto">
              {tCart('myBookings')}
            </Link>
          </div>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
