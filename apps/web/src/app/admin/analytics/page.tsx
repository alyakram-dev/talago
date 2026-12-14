import { BadgePercent, BarChart3, MapPin, Store, TrendingUp, Wallet } from 'lucide-react';
import Link from 'next/link';
import { analyticsSummary } from '@/lib/data/admin';
import { AdminBar, EmptyState, formatMoney, StatCard } from '../_ui';

export const dynamic = 'force-dynamic';

const RANGES = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
  { value: 'all', label: 'All time' },
];

export default async function AdminAnalytics({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const { range } = await searchParams;
  const rangeValue = range === '7' || range === '30' || range === '90' ? range : 'all';
  const summary = await analyticsSummary(rangeValue === 'all' ? 0 : Number(rangeValue));
  const totalBookings = summary.bookingsByStatus.reduce((s, r) => s + r.total, 0);
  const cancelled = summary.bookingsByStatus.find((r) => r.status === 'cancelled')?.total ?? 0;
  const primary = summary.revenueByCurrency[0];
  const revenue = primary?.revenue ?? 0;
  const paidBookings = primary?.bookings ?? 0;
  const averageOrder = paidBookings > 0 ? Math.round(revenue / paidBookings) : 0;
  const maxRevenue = Math.max(1, ...summary.monthly.map((m) => m.revenue));

  return (
    <div>
      <AdminBar
        title="Analytics"
        subtitle="Revenue, demand and conversion across the marketplace."
      />
      <div className="space-y-8 p-6 lg:p-10">
        <div className="flex flex-wrap items-center gap-2">
          {RANGES.map((item) => (
            <Link
              key={item.value}
              href={`/admin/analytics?range=${item.value}`}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                rangeValue === item.value
                  ? 'bg-[var(--deep)] text-white'
                  : 'border border-[var(--line)] bg-white text-[var(--muted)] hover:border-[var(--deep)]'
              }`}
            >
              {item.label}
            </Link>
          ))}
          <span className="ms-auto text-xs text-[var(--muted)]">
            {rangeValue === 'all' ? 'All time' : `Last ${rangeValue} days`}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Bookings" value={String(totalBookings)} icon={BarChart3} />
          <StatCard
            label={`Revenue (${summary.currency})`}
            value={formatMoney(revenue, summary.currency)}
            hint="Confirmed and completed only"
            icon={Wallet}
          />
          <StatCard
            label="Average order"
            value={paidBookings > 0 ? formatMoney(averageOrder, summary.currency) : '—'}
            hint={`${paidBookings} paid bookings`}
            icon={TrendingUp}
          />
          <StatCard
            label="Cancellation rate"
            value={totalBookings ? `${Math.round((cancelled / totalBookings) * 100)}%` : '—'}
            hint={`${cancelled} cancelled`}
            icon={TrendingUp}
          />
          <StatCard
            label="Discounts given"
            value={
              summary.discountGiven > 0 ? formatMoney(summary.discountGiven, summary.currency) : '—'
            }
            hint={`${summary.topCoupons.reduce((sum, row) => sum + row.redemptions, 0)} redemptions`}
            icon={BadgePercent}
          />
        </div>

        {summary.revenueByCurrency.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {summary.revenueByCurrency.map((row) => (
              <span
                key={row.currency}
                className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--muted)]"
              >
                {row.currency}: {formatMoney(row.revenue, row.currency)} · {row.bookings} paid
              </span>
            ))}
          </div>
        ) : null}

        {summary.topCoupons.length > 0 ? (
          <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
            <h2 className="flex items-center gap-2 font-bold">
              <BadgePercent size={16} /> Discount codes
            </h2>
            <div className="mt-5 space-y-3">
              {summary.topCoupons.map((row) => (
                <div key={row.code} className="flex items-center justify-between text-sm">
                  <span className="font-mono font-bold">{row.code}</span>
                  <span className="text-xs text-[var(--muted)]">
                    {row.redemptions} used ·{' '}
                    <b className="text-[var(--ink)]">
                      {formatMoney(row.discount, summary.currency)}
                    </b>
                  </span>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {totalBookings === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No data yet"
            hint="Analytics start collecting as soon as the first booking is created. Try a test booking from the storefront."
          />
        ) : (
          <>
            <div className="grid gap-6 xl:grid-cols-[1.3fr_.7fr]">
              <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
                <h2 className="font-bold">Revenue by month</h2>
                {summary.monthly.length === 0 ? (
                  <p className="mt-4 text-sm text-[var(--muted)]">
                    No paid bookings in the last 12 months.
                  </p>
                ) : (
                  <div className="mt-6 flex h-48 items-end gap-4">
                    {summary.monthly.map((m) => (
                      <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                        <div className="flex w-full flex-1 items-end">
                          <div
                            className="w-full rounded-t-lg bg-[var(--deep)]"
                            style={{ height: `${Math.max(4, (m.revenue / maxRevenue) * 100)}%` }}
                            title={`${m.month}: ${formatMoney(m.revenue, summary.currency)}`}
                          />
                        </div>
                        <span className="text-[10px] text-[var(--muted)]">{m.month}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
                <h2 className="font-bold">Top products</h2>
                <div className="mt-5 space-y-3">
                  {summary.topProducts.length === 0 ? (
                    <p className="text-sm text-[var(--muted)]">No paid bookings yet.</p>
                  ) : (
                    summary.topProducts.map((p) => (
                      <div
                        key={p.title}
                        className="rounded-xl border border-[var(--line)] px-4 py-3"
                      >
                        <div className="truncate text-sm font-semibold">{p.title}</div>
                        <div className="mt-1 flex justify-between text-xs text-[var(--muted)]">
                          <span>{p.bookings} bookings</span>
                          <span>{formatMoney(p.revenue, summary.currency)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
                <h2 className="flex items-center gap-2 font-bold">
                  <MapPin size={16} /> Destinations
                </h2>
                <div className="mt-4 space-y-3">
                  {summary.topDestinations.length === 0 ? (
                    <p className="text-sm text-[var(--muted)]">No paid bookings yet.</p>
                  ) : (
                    summary.topDestinations.map((row) => (
                      <div key={row.name} className="flex items-center justify-between text-sm">
                        <span className="font-semibold">{row.name}</span>
                        <span className="text-xs text-[var(--muted)]">
                          {row.bookings} bookings ·{' '}
                          <b className="text-[var(--ink)]">
                            {formatMoney(row.revenue, summary.currency)}
                          </b>
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
                <h2 className="flex items-center gap-2 font-bold">
                  <Store size={16} /> Suppliers
                </h2>
                <div className="mt-4 space-y-3">
                  {summary.topSuppliers.length === 0 ? (
                    <p className="text-sm text-[var(--muted)]">No paid bookings yet.</p>
                  ) : (
                    summary.topSuppliers.map((row) => (
                      <div key={row.name} className="flex items-center justify-between text-sm">
                        <span className="font-semibold">{row.name}</span>
                        <span className="text-xs text-[var(--muted)]">
                          {row.bookings} bookings ·{' '}
                          <b className="text-[var(--ink)]">
                            {formatMoney(row.revenue, summary.currency)}
                          </b>
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
