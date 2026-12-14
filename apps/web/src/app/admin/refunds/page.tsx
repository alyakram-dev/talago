import { CircleCheck, CircleSlash, Clock3, RotateCcw, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { listRefunds, refundStats } from '@/lib/data/refunds';
import { AdminBar, EmptyState, formatMoney, relativeDate, StatCard, StatusBadge } from '../_ui';
import { approveRefundAction, rejectRefundAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function AdminRefunds() {
  const [rows, stats] = await Promise.all([listRefunds(), refundStats()]);

  return (
    <div>
      <AdminBar
        title="Cancellations & refunds"
        subtitle="Customer requests, policy amounts and processed refunds."
      />
      <div className="space-y-8 p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Requests" value={String(stats.total)} icon={Undo2} />
          <StatCard
            label="Awaiting review"
            value={String(stats.requested)}
            tone={stats.requested > 0 ? 'warn' : 'default'}
            icon={Clock3}
          />
          <StatCard label="Refunded" value={String(stats.succeeded)} icon={CircleCheck} />
          <StatCard label="Rejected / failed" value={String(stats.failed)} icon={CircleSlash} />
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={RotateCcw}
            title="No cancellation requests"
            hint="When a traveller asks to cancel a confirmed booking, it appears here with the policy amount."
          />
        ) : (
          <div className="space-y-4">
            {rows.map((row) => {
              const pending = row.status === 'requested' || row.status === 'processing';
              return (
                <section key={row.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/bookings/${row.bookingReference}`}
                          className="font-mono text-xs font-bold text-[var(--deep)] hover:text-[var(--coral)]"
                        >
                          {row.bookingReference}
                        </Link>
                        <StatusBadge value={row.status} />
                        <span className="text-xs text-[var(--muted)]">
                          requested {relativeDate(row.createdAt)}
                        </span>
                      </div>
                      <div className="mt-1 font-semibold">{row.productTitle}</div>
                      <div className="text-xs text-[var(--muted)]">
                        {row.customerName} · {row.customerEmail} · service {row.serviceDate}
                      </div>
                      {row.reason ? (
                        <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">“{row.reason}”</p>
                      ) : null}
                    </div>
                    <div className="text-end">
                      <div className="text-xs text-[var(--muted)]">Refund amount</div>
                      <div className="text-xl font-bold">
                        {formatMoney(row.amountMinor, row.currency)}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        of {formatMoney(row.maxRefundMinor, row.currency)} paid
                      </div>
                    </div>
                  </div>

                  {pending ? (
                    <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-[var(--line)] pt-4">
                      <form
                        action={approveRefundAction}
                        className="flex flex-1 flex-wrap items-end gap-2"
                      >
                        <input type="hidden" name="id" value={row.id} />
                        <label className="min-w-[220px] flex-1 text-xs font-semibold text-[var(--muted)]">
                          Note (optional)
                          <input
                            name="note"
                            placeholder="Approved — outside free window, goodwill refund"
                            className="field mt-1 text-sm font-normal"
                          />
                        </label>
                        <button type="submit" className="btn btn-primary">
                          Approve &amp; refund
                        </button>
                      </form>
                      <form action={rejectRefundAction} className="flex items-end gap-2">
                        <input type="hidden" name="id" value={row.id} />
                        <input type="hidden" name="note" value="Rejected by admin" />
                        <button type="submit" className="btn btn-outline">
                          Reject
                        </button>
                      </form>
                    </div>
                  ) : row.status === 'succeeded' ? (
                    <p className="mt-3 text-xs text-emerald-700">
                      Refunded {row.completedAt ? relativeDate(row.completedAt) : ''}
                      {row.providerRef ? ` · ${row.providerRef}` : ''}
                    </p>
                  ) : (
                    <p className="mt-3 text-xs text-[var(--muted)]">
                      Closed{row.completedAt ? ` ${relativeDate(row.completedAt)}` : ''}.
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
