import { Mail, RefreshCw, Send, TriangleAlert } from 'lucide-react';
import { listNotifications, notificationStats } from '@/lib/data/admin';
import { AdminBar, EmptyState, relativeDate, StatCard, StatusBadge } from '../_ui';
import { retryNotificationsAction, runNotificationQueueAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function AdminNotificationsPage() {
  const [rows, stats] = await Promise.all([listNotifications(50), notificationStats()]);

  return (
    <div>
      <AdminBar
        title="Email outbox"
        subtitle="Booking confirmations, cancellations and review requests queued for delivery."
        action={
          <div className="flex gap-2">
            <form action={retryNotificationsAction}>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-4 py-2.5 text-sm font-semibold"
              >
                <RefreshCw size={15} /> Retry failed
              </button>
            </form>
            <form action={runNotificationQueueAction}>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-[var(--deep)] px-4 py-2.5 text-sm font-bold text-white"
              >
                <Send size={15} /> Send queued now
              </button>
            </form>
          </div>
        }
      />

      <div className="p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Queued"
            value={String(stats.pending)}
            hint="Will be sent by the worker"
            icon={Mail}
            tone={stats.pending > 0 ? 'warn' : 'default'}
          />
          <StatCard label="Sent" value={String(stats.sent)} icon={Send} />
          <StatCard
            label="Failed"
            value={String(stats.failed)}
            hint="After 5 attempts — check the reason and retry"
            icon={TriangleAlert}
            tone={stats.failed > 0 ? 'warn' : 'default'}
          />
        </div>

        {rows.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={Mail}
              title="Outbox is empty"
              hint="Emails appear here when a booking is confirmed, cancelled, or completed."
            />
          </div>
        ) : (
          <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
            <div className="grid grid-cols-[1.4fr_1.4fr_1fr_.6fr_.8fr] border-b border-[var(--line)] px-5 py-4 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              <span>Template</span>
              <span>Recipient</span>
              <span>Booking</span>
              <span>Attempts</span>
              <span>Status</span>
            </div>
            {rows.map((row) => {
              const status = row.sentAt ? 'sent' : row.attempts >= 5 ? 'failed' : 'queued';
              return (
                <div
                  key={row.id}
                  className="grid grid-cols-[1.4fr_1.4fr_1fr_.6fr_.8fr] items-center gap-3 border-b border-[var(--line)] px-5 py-4 text-sm last:border-0"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{row.template}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {row.channel} · {row.locale.toUpperCase()} · {relativeDate(row.createdAt)}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="truncate">{row.recipient}</div>
                    {row.failedReason ? (
                      <div className="truncate text-xs text-red-600" title={row.failedReason}>
                        {row.failedReason}
                      </div>
                    ) : null}
                  </div>
                  <div className="font-mono text-xs text-[var(--muted)]">
                    {row.bookingReference ?? '—'}
                  </div>
                  <div className="text-xs text-[var(--muted)]">{row.attempts} / 5</div>
                  <div>
                    <StatusBadge value={status} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
