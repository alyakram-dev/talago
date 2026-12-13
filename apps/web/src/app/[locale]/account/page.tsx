import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import { redirect } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { getSession } from '@/lib/auth';
import { listCustomerBookings } from '@/lib/data/booking';
import { listReviewableBookings } from '@/lib/data/reviews';
import { formatMoney } from '@/lib/format';
import { ReviewForm } from './review-form';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const locale = await getLocale();
  const session = await getSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(`/${locale}/account`)}`);
  }

  const [t, tb, tr, bookings, reviewable] = await Promise.all([
    getTranslations('Account'),
    getTranslations('Booking'),
    getTranslations('Reviews'),
    listCustomerBookings({ customerId: session.id, email: session.email }),
    listReviewableBookings({ customerId: session.id, email: session.email }),
  ]);

  return (
    <main className="bg-[#f7f8f8]">
      <SimpleHeader />
      <div className="container max-w-5xl py-10 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[.2em] text-[var(--coral)]">{t('eyebrow')}</p>
            <h1 className="display mt-2 text-4xl font-bold">{session.fullName || t('title')}</h1>
            <p className="mt-2 text-sm text-[var(--muted)]">{session.email}</p>
          </div>
          <Link
            href="/experiences"
            className="rounded-full bg-[var(--deep)] px-5 py-2.5 text-sm font-semibold text-white"
          >
            {t('browse')}
          </Link>
        </div>

        {reviewable.length > 0 ? (
          <section className="mt-10">
            <h2 className="text-xl font-bold">{tr('leaveTitle')}</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{tr('leaveHint')}</p>
            <div className="mt-4 space-y-4">
              {reviewable.map((trip) => (
                <div key={trip.id} className="rounded-2xl border border-[var(--line)] bg-white p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    {trip.image ? (
                      <img src={trip.image} alt="" className="h-14 w-20 rounded-lg object-cover" />
                    ) : null}
                    <div>
                      <div className="text-xs font-bold text-[var(--coral)]">{trip.reference}</div>
                      <div className="font-bold">{trip.productTitle}</div>
                      <div className="text-xs text-[var(--muted)]">{trip.serviceDate}</div>
                    </div>
                  </div>
                  <ReviewForm bookingId={trip.id} reference={trip.reference} locale={locale} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <h2 className="mt-10 text-xl font-bold">{t('myBookings')}</h2>

        {bookings.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[var(--line)] bg-white px-6 py-14 text-center">
            <Ticket size={26} className="mx-auto text-[var(--muted)]" />
            <h3 className="mt-4 font-bold">{t('emptyTitle')}</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--muted)]">{t('emptyText')}</p>
            <Link
              href="/experiences"
              className="mt-5 inline-flex rounded-full bg-[var(--coral)] px-5 py-2.5 text-sm font-bold text-white"
            >
              {t('browse')}
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {bookings.map((booking) => {
              const cancelled = booking.status.startsWith('cancelled');
              const confirmed = booking.status === 'confirmed' || booking.status === 'fulfilled';
              return (
                <Link
                  key={booking.reference}
                  href={`/booking/${booking.reference}`}
                  className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-white p-4 transition hover:shadow-soft sm:flex-row sm:items-center"
                >
                  {booking.image ? (
                    <img
                      src={booking.image}
                      alt=""
                      className="h-32 w-full rounded-xl object-cover sm:h-24 sm:w-36"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[var(--coral)]">
                        {booking.reference}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          cancelled
                            ? 'bg-red-50 text-red-700'
                            : confirmed
                              ? 'bg-[#e6f6ee] text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {cancelled
                          ? tb('status_cancelled')
                          : confirmed
                            ? tb(
                                booking.status === 'fulfilled'
                                  ? 'status_fulfilled'
                                  : 'status_confirmed',
                              )
                            : tb('status_pending')}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate font-bold">{booking.productTitle}</h3>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-[var(--muted)]">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={13} /> {booking.serviceDate}
                        {booking.startTime ? ` · ${booking.startTime.slice(0, 5)}` : ''}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin size={13} /> {booking.destinationName}
                      </span>
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="text-xs text-[var(--muted)]">{t('total')}</div>
                    <div className="text-lg font-bold">
                      {formatMoney(booking.totalMinor, booking.currency, locale)}
                    </div>
                    {booking.voucherCode ? (
                      <div className="mt-1 text-[11px] text-[var(--muted)]">
                        {booking.voucherCode}
                      </div>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
