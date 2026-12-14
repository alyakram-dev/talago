import { CalendarDays, CircleCheck, Clock3, Download, WalletCards } from 'lucide-react';
import Link from 'next/link';
import { bookingStats, listBookings } from '@/lib/data/admin';
import { AdminBar, EmptyState, formatMoney, StatCard, StatusBadge } from '../_ui';

export const dynamic = 'force-dynamic';

export default async function AdminBookings() {
  const [rows, stats] = await Promise.all([listBookings(), bookingStats()]);

  return (
    <div>
      <AdminBar
        title="Bookings"
        subtitle="Every reservation, payment status, and supplier reference."
        action={
          <a
            href="/api/admin/bookings/export"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-4 py-2.5 text-sm font-bold text-[var(--deep)] transition hover:border-[var(--deep)]"
          >
            <Download size={15} /> Export CSV
          </a>
        }
      />
      <div className="p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Total bookings" value={String(stats.total)} icon={WalletCards} />
          <StatCard
            label="Confirmed / completed"
            value={String(stats.confirmed)}
            icon={CircleCheck}
          />
          <StatCard
            label="Pending"
            value={String(stats.pending)}
            hint="Awaiting payment or supplier confirmation"
            icon={Clock3}
            tone={stats.pending > 0 ? 'warn' : 'default'}
          />
        </div>

        {rows.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={CalendarDays}
              title="No bookings yet"
              hint="Once customers start booking, reservations, vouchers and payment states will appear here in real time."
            />
          </div>
        ) : (
          <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
            <div className="grid grid-cols-[1fr_2fr_1fr_0.8fr_0.8fr] border-b border-[var(--line)] px-5 py-4 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              <span>Reference</span>
              <span>Product</span>
              <span>Customer</span>
              <span>Service</span>
              <span>Total</span>
            </div>
            {rows.map((row) => (
              <div
                key={row.id}
                className="grid grid-cols-[1fr_2fr_1fr_0.8fr_0.8fr] items-center border-b border-[var(--line)] px-5 py-4 text-sm last:border-0"
              >
                <div>
                  <Link
                    href={`/admin/bookings/${row.reference}`}
                    className="font-mono text-xs font-bold text-[var(--deep)] hover:text-[var(--coral)]"
                  >
                    {row.reference}
                  </Link>
                  <div className="mt-1">
                    <StatusBadge value={row.status} />
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{row.productTitle}</div>
                  <div className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {row.destinationName} · {row.supplierName}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="truncate">{row.customerName}</div>
                  <div className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {row.customerEmail}
                  </div>
                </div>
                <div className="text-xs text-[var(--muted)]">
                  {row.serviceDate}
                  {row.startTime ? ` · ${row.startTime}` : ''}
                </div>
                <div className="font-bold">{formatMoney(row.totalMinor, row.currency)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
