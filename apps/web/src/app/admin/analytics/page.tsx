import { BarChart3, TrendingUp, Wallet } from 'lucide-react';
import { analyticsSummary } from '@/lib/data/admin';
import { AdminBar, EmptyState, formatMoney, StatCard } from '../_ui';

export const dynamic = 'force-dynamic';

export default async function AdminAnalytics() {
  const summary = await analyticsSummary();
  const totalBookings = summary.bookingsByStatus.reduce((s, r) => s + r.total, 0);
  const cancelled = summary.bookingsByStatus.find((r) => r.status === 'cancelled')?.total ?? 0;
  const revenue = summary.monthly.reduce((s, r) => s + r.revenue, 0);
  const maxRevenue = Math.max(1, ...summary.monthly.map((m) => m.revenue));

  return (
    <div>
      <AdminBar
        title="Analytics"
        subtitle="Revenue, demand and conversion across the marketplace."
      />
      <div className="space-y-8 p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Bookings" value={String(totalBookings)} icon={BarChart3} />
          <StatCard
            label="Revenue (all time)"
            value={formatMoney(revenue, summary.currency)}
            hint="Excludes cancelled bookings"
            icon={Wallet}
          />
          <StatCard
            label="Cancellation rate"
            value={totalBookings ? `${Math.round((cancelled / totalBookings) * 100)}%` : '—'}
            hint={`${cancelled} cancelled`}
            icon={TrendingUp}
          />
        </div>

        {totalBookings === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No data yet"
            hint="Analytics start collecting as soon as the first booking is created. Try a test booking from the storefront."
          />
        ) : (
          <div className="grid gap-6 xl:grid-cols-[1.3fr_.7fr]">
            <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
              <h2 className="font-bold">Revenue by month</h2>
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
            </section>

            <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
              <h2 className="font-bold">Top products</h2>
              <div className="mt-5 space-y-3">
                {summary.topProducts.map((p) => (
                  <div key={p.title} className="rounded-xl border border-[var(--line)] px-4 py-3">
                    <div className="truncate text-sm font-semibold">{p.title}</div>
                    <div className="mt-1 flex justify-between text-xs text-[var(--muted)]">
                      <span>{p.bookings} bookings</span>
                      <span>{formatMoney(p.revenue, summary.currency)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
