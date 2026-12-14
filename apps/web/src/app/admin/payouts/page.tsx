import { Banknote, CircleDollarSign, Clock3, Wallet } from 'lucide-react';
import { payoutSummary, recentPayouts } from '@/lib/data/payouts';
import { AdminBar, EmptyState, formatMoney, relativeDate, StatCard, StatusBadge } from '../_ui';
import { PayoutForm } from './payout-form';

export const dynamic = 'force-dynamic';

export default async function AdminPayouts() {
  const [rows, payouts] = await Promise.all([payoutSummary(), recentPayouts()]);
  const byCurrency = [...new Set(rows.map((row) => row.currency))]
    .map((code) => ({
      currency: code,
      due: rows.filter((row) => row.currency === code).reduce((sum, row) => sum + row.dueMinor, 0),
      balance: rows
        .filter((row) => row.currency === code)
        .reduce((sum, row) => sum + row.balanceMinor, 0),
    }))
    .sort((a, b) => b.balance - a.balance);
  const currency = byCurrency[0]?.currency ?? 'EUR';
  const due = byCurrency[0]?.due ?? 0;
  const balance = byCurrency[0]?.balance ?? 0;
  const paid = payouts.filter((row) => row.status === 'paid').length;

  return (
    <div>
      <AdminBar
        title="Supplier payouts"
        subtitle="Completed bookings, hold-back windows and recorded settlements."
      />
      <div className="space-y-8 p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Due now"
            value={formatMoney(due, currency)}
            hint="Past each supplier's payout delay"
            icon={Clock3}
          />
          <StatCard
            label="Outstanding balance"
            value={formatMoney(balance, currency)}
            hint="Earned minus recorded payouts"
            icon={Wallet}
          />
          <StatCard label="Payouts recorded" value={String(paid)} icon={Banknote} />
        </div>

        {byCurrency.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {byCurrency.map((row) => (
              <span
                key={row.currency}
                className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--muted)]"
              >
                {row.currency}: due {formatMoney(row.due, row.currency)} · balance{' '}
                {formatMoney(row.balance, row.currency)}
              </span>
            ))}
          </div>
        ) : null}

        {rows.length === 0 ? (
          <EmptyState
            icon={CircleDollarSign}
            title="No supplier balances yet"
            hint="Balances appear once bookings are marked completed and the payout delay has passed."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
            <div className="grid grid-cols-[1.6fr_0.8fr_0.9fr_0.9fr_1fr_0.9fr] border-b border-[var(--line)] px-5 py-4 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              <span>Supplier</span>
              <span>Delay</span>
              <span>Earned</span>
              <span>Due now</span>
              <span>Paid out</span>
              <span>Balance</span>
            </div>
            {rows.map((row) => (
              <div
                key={row.supplierId}
                className="grid grid-cols-[1.6fr_0.8fr_0.9fr_0.9fr_1fr_0.9fr] items-center border-b border-[var(--line)] px-5 py-4 text-sm last:border-0"
              >
                <div className="min-w-0">
                  <div className="truncate font-bold">{row.name}</div>
                  <div className="text-xs text-[var(--muted)]">{row.currency}</div>
                </div>
                <span className="text-[var(--muted)]">{row.payoutDelayDays}d</span>
                <span>{formatMoney(row.earnedMinor, row.currency)}</span>
                <span className={row.dueMinor > 0 ? 'font-semibold text-[var(--coral)]' : ''}>
                  {formatMoney(row.dueMinor, row.currency)}
                </span>
                <span className="text-[var(--muted)]">
                  {formatMoney(row.paidOutMinor, row.currency)}
                </span>
                <span className="font-bold">{formatMoney(row.balanceMinor, row.currency)}</span>
              </div>
            ))}
          </div>
        )}

        {rows.length > 0 ? <PayoutForm suppliers={rows} /> : null}

        <section className="rounded-2xl border border-[var(--line)] bg-white">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h2 className="font-bold">Recent payouts</h2>
          </div>
          {payouts.length === 0 ? (
            <p className="px-5 py-8 text-sm text-[var(--muted)]">No payouts recorded yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {payouts.map((payout) => (
                <li key={payout.id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{payout.supplierName}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {relativeDate(payout.createdAt)}
                      {payout.periodStart || payout.periodEnd
                        ? ` · ${payout.periodStart ?? '…'} → ${payout.periodEnd ?? '…'}`
                        : ''}
                    </div>
                  </div>
                  <StatusBadge value={payout.status} />
                  <div className="text-end font-bold">
                    {formatMoney(payout.amountMinor, payout.currency)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
