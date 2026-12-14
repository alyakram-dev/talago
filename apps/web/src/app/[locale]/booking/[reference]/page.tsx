import { CalendarDays, CheckCircle2, Clock3, Mail, MapPin, Ticket, XCircle } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { CancelRequestForm } from '@/components/cancel-request-form';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { getBookingByReference } from '@/lib/data/booking';
import { bookingRefundState, refundableMinor } from '@/lib/data/refunds';
import { formatMoney } from '@/lib/format';

function formatDate(value: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00Z`));
}

export default async function BookingPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const [locale, t, tb] = await Promise.all([
    getLocale(),
    getTranslations('Booking'),
    getTranslations('Checkout'),
  ]);
  const booking = await getBookingByReference(reference.toUpperCase());
  if (!booking) notFound();
  const refundState = await bookingRefundState(booking.id);

  const confirmed = booking.status === 'confirmed' || booking.status === 'fulfilled';
  const cancelled = booking.status.startsWith('cancelled');
  const pending = booking.status === 'pending';

  const statusLabel = cancelled
    ? t('status_cancelled')
    : booking.status === 'fulfilled'
      ? t('status_fulfilled')
      : confirmed
        ? t('status_confirmed')
        : t('status_pending');

  return (
    <main id="main" className="flex min-h-screen flex-col bg-[#faf9f6]">
      <SimpleHeader />
      <div className="container max-w-4xl py-8 sm:py-10 lg:py-16">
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
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
                {confirmed ? t('confirmedText') : cancelled ? t('nonRefundable') : t('pendingText')}
              </p>
            </div>
          </div>

          {pending && booking.paymentRedirectUrl ? (
            <a
              href={booking.paymentRedirectUrl}
              className="mt-7 inline-flex rounded-full bg-[var(--coral)] px-6 py-3 text-sm font-bold text-white"
            >
              {t('completePayment')}
            </a>
          ) : null}

          <div className="mt-8 grid gap-4 rounded-2xl bg-[#f7f8f8] p-5 sm:grid-cols-3">
            <div>
              <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
                {t('reference')}
              </div>
              <div className="mt-1 font-bold">{booking.reference}</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
                {t('status')}
              </div>
              <div className="mt-1 font-bold">{statusLabel}</div>
            </div>
            {booking.voucherCode ? (
              <div>
                <div className="text-xs uppercase tracking-wide text-[var(--muted)]">
                  {t('voucher')}
                </div>
                <div className="mt-1 font-bold">{booking.voucherCode}</div>
              </div>
            ) : null}
          </div>

          <div className="mt-8 flex flex-col gap-5 sm:flex-row">
            {booking.image ? (
              <img
                src={booking.image}
                alt={booking.productTitle}
                className="h-40 w-full rounded-xl object-cover sm:w-56"
              />
            ) : null}
            <div>
              <h2 className="text-xl font-bold">{booking.productTitle}</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">{booking.optionName}</p>
              <div className="mt-4 space-y-2 text-sm">
                <p className="flex items-center gap-2">
                  <MapPin size={15} className="text-[var(--coral)]" /> {booking.destinationName}
                </p>
                <p className="flex items-center gap-2">
                  <CalendarDays size={15} className="text-[var(--coral)]" />{' '}
                  {formatDate(booking.serviceDate, locale)}
                </p>
                {booking.startTime ? (
                  <p className="flex items-center gap-2">
                    <Clock3 size={15} className="text-[var(--coral)]" />{' '}
                    {booking.startTime.slice(0, 5)}
                  </p>
                ) : null}
                <p className="flex items-center gap-2">
                  <Mail size={15} className="text-[var(--coral)]" /> {booking.customerEmail}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-8 border-t border-[var(--line)] pt-6 text-sm sm:grid-cols-2 sm:gap-6">
            <div>
              <h3 className="font-bold">{tb('summary')}</h3>
              <ul className="mt-3 space-y-2 text-[var(--muted)]">
                {booking.participants.map((p) => (
                  <li key={p.audience} className="flex justify-between gap-4">
                    <span className="capitalize">{p.audience}</span>
                    <span>
                      {p.quantity} × {formatMoney(p.unitPriceMinor, booking.currency, locale)}
                    </span>
                  </li>
                ))}
                {booking.discountMinor > 0 ? (
                  <li className="flex justify-between gap-4 text-emerald-700">
                    <span>
                      {t('discount')}
                      {booking.couponCode ? ` · ${booking.couponCode}` : ''}
                    </span>
                    <span>−{formatMoney(booking.discountMinor, booking.currency, locale)}</span>
                  </li>
                ) : null}
                <li className="flex justify-between gap-4 border-t border-[var(--line)] pt-2 text-base font-bold text-[var(--ink)]">
                  <span>{t('total')}</span>
                  <span>{formatMoney(booking.totalMinor, booking.currency, locale)}</span>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold">{t('cancellation')}</h3>
              <p className="mt-3 leading-6 text-[var(--muted)]">
                {booking.cancellationPolicy?.freeUntil
                  ? t('freeUntil', {
                      date: new Intl.DateTimeFormat(locale, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date(booking.cancellationPolicy.freeUntil)),
                    })
                  : t('nonRefundable')}
              </p>
              <p className="mt-3 text-[var(--muted)]">{t('support')}</p>

              {booking.status === 'confirmed' && refundState.canRequest ? (
                <CancelRequestForm
                  reference={booking.reference}
                  locale={locale}
                  refundableMinor={refundableMinor(booking)}
                  currency={booking.currency}
                  freeWindow={Boolean(
                    booking.cancellationPolicy?.freeUntil &&
                      new Date() <= new Date(booking.cancellationPolicy.freeUntil),
                  )}
                />
              ) : refundState.status === 'requested' || refundState.status === 'processing' ? (
                <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Cancellation requested — our team is reviewing it.
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-8 border-t border-[var(--line)] pt-6">
            <Link href="/" className="text-sm font-bold text-[var(--deep)] underline">
              {t('backHome')}
            </Link>
          </div>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
