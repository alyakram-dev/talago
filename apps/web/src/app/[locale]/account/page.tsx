import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import { redirect } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { getSession } from '@/lib/auth';
import { listCustomerBookings } from '@/lib/data/booking';
import { listCustomerBaskets } from '@/lib/data/cart';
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

  const [t, tb, tr, bookings, reviewable, baskets] = await Promise.all([
    getTranslations('Account'),
    getTranslations('Booking'),
    getTranslations('Reviews'),
    listCustomerBookings({ customerId: session.id, email: session.email }),
    listReviewableBookings({ customerId: session.id, email: session.email }),
    listCustomerBaskets({ customerId: session.id, email: session.email }),
  ]);

  return (
    <main id="main" className="flex min-h-screen flex-col bg-[#faf9f6]">
      <SimpleHeader />
      <div className="container max-w-5xl flex-1 py-8 sm:py-12 lg:py-16">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="eyebrow">{t('eyebrow')}</p>
            <h1 className="display mt-2 text-[clamp(2rem,6vw,2.8rem)] font-bold break-words">{session.fullName || t('title')}</h1>
            <p className="mt-2 break-all text-sm text-[var(--muted)]">{session.email}</p>
          </div>
          <Link href="/experiences" className="btn btn-dark w-full sm:w-auto">
            {t('browse')}
          </Link>
        </div>

        {reviewable.length > 0 ? (
          <section className="mt-10">
            <h2 className="text-xl font-bold">{tr('leaveTitle')}</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{tr('leaveHint')}</p>
            <div className="mt-4 space-y-4">
              {reviewable.map((trip) => (
                <div key={trip.id} className="card p-5">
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

        {baskets.length > 0 ? (
          <section className="mt-10">
            <h2 className="text-xl font-bold">{t('basketsTitle')}</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{t('basketsHint')}</p>
            <div className="mt-4 space-y-4">
              {baskets.map((basket) => (
                <Link
                  key={basket.reference}
                  href={`/booking/group/${basket.reference}`}
                  className="lift card block p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--coral)]">
                        {basket.reference}
                      </span>
                      <span className="rounded-full bg-[#eef4f6] px-2 py-0.5 text-[11px] font-semibold capitalize text-[var(--deep)]">
                        {basket.status}
                      </span>
                      <span className="text-xs text-[var(--muted)]">
                        {t('basketItems', { count: basket.items.length })}
                      </span>
                    </div>
                    <div className="text-end">
                      {basket.discountMinor > 0 ? (
                        <div className="text-xs text-emerald-700">
                          {t('basketDiscount')} −
                          {formatMoney(basket.discountMinor, basket.currency, locale)}
                        </div>
                      ) : null}
                      <div className="text-lg font-bold">
                        {formatMoney(basket.totalMinor, basket.currency, locale)}
                      </div>
                    </div>
                  </div>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {basket.items.map((item) => (
                      <li key={item.reference} className="flex items-center gap-3">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt=""
                            className="h-12 w-16 shrink-0 rounded-lg object-cover"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{item.title}</div>
                          <div className="text-xs text-[var(--muted)]">
                            {item.serviceDate}
                            {item.nights ? ` · ${item.nights} nights` : ''}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 text-xs font-bold text-[var(--deep)]">
                    {t('viewBasket')} →
                  </div>
                </Link>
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
            <Link href="/experiences" className="btn btn-primary mt-5">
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
                  className="lift card flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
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
      <SiteFooter />
    </main>
  );
}
