import { CalendarCheck2, CircleDollarSign, PackageSearch, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { requireSupplier, supplierDashboard, supplierUpcoming } from '@/lib/data/supplier';
import {
  AdminBar,
  EmptyState,
  formatMoney,
  relativeDate,
  StatCard,
  StatusBadge,
} from '../admin/_ui';

export const dynamic = 'force-dynamic';

export default async function SupplierDashboardPage() {
  const { supplierId, supplierName } = await requireSupplier();
  const [data, upcoming] = await Promise.all([
    supplierDashboard(supplierId),
    supplierUpcoming(supplierId),
  ]);

  return (
    <>
      <AdminBar
        title={`Welcome, ${supplierName}`}
        subtitle="Your products, bookings and upcoming trips in one place."
      />
      <div className="space-y-8 p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Live products"
            value={String(data.products.published)}
            hint={`${data.products.total} total · ${data.products.drafts} drafts`}
            icon={PackageSearch}
          />
          <StatCard
            label="Bookings"
            value={String(data.bookings.total)}
            hint={`${data.bookings.upcoming} upcoming`}
            icon={CalendarCheck2}
          />
          <StatCard
            label="Your revenue"
            value={formatMoney(Number(data.bookings.revenue), data.bookings.currency)}
            hint="Confirmed & completed bookings"
            icon={CircleDollarSign}
          />
          <StatCard
            label="Traveller rating"
            value={data.rating.count > 0 ? data.rating.average.toFixed(1) : '—'}
            hint={
              data.rating.count > 0
                ? `${data.rating.count} published review${data.rating.count === 1 ? '' : 's'}`
                : 'No published reviews yet'
            }
            icon={Sparkles}
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <section className="card">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <h2 className="font-bold">Recent bookings</h2>
              <Link href="/supplier/bookings" className="text-xs font-bold text-[var(--coral)]">
                View all
              </Link>
            </div>
            {data.recent.length === 0 ? (
              <EmptyState
                title="No bookings yet"
                hint="When travellers book your experiences, they will appear here in real time."
              />
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {data.recent.map((booking) => (
                  <li key={booking.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{booking.reference}</span>
                        <StatusBadge value={booking.status} />
                      </div>
                      <div className="mt-1 truncate text-sm text-[var(--muted)]">
                        {booking.productTitle}
                      </div>
                      <div className="mt-1 text-xs text-[var(--muted)]">
                        {booking.customerName} · {booking.serviceDate}
                        {booking.startTime ? ` · ${booking.startTime.slice(0, 5)}` : ''} ·{' '}
                        {relativeDate(booking.createdAt)}
                      </div>
                    </div>
                    <div className="text-end text-sm font-bold">
                      {formatMoney(booking.supplierAmountMinor, booking.currency)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="border-b border-[var(--line)] px-5 py-4">
              <h2 className="font-bold">Next departures</h2>
            </div>
            {upcoming.length === 0 ? (
              <EmptyState title="Nothing scheduled" hint="Upcoming trips will show here." />
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {upcoming.map((trip) => (
                  <li key={`${trip.reference}-${trip.serviceDate}`} className="px-5 py-4">
                    <div className="text-xs font-bold uppercase tracking-wide text-[var(--coral)]">
                      {trip.serviceDate}
                      {trip.startTime ? ` · ${trip.startTime.slice(0, 5)}` : ''}
                    </div>
                    <div className="mt-1 text-sm font-semibold">{trip.productTitle}</div>
                    <div className="mt-1 text-xs text-[var(--muted)]">
                      {trip.reference} · {trip.participants.reduce((sum, p) => sum + p.quantity, 0)}{' '}
                      guests
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
