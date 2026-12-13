import { MessageSquareText, Star } from 'lucide-react';
import { requireSupplier, supplierReviewStats, supplierReviews } from '@/lib/data/supplier';
import { AdminBar, EmptyState, relativeDate, StatCard, StatusBadge } from '../../admin/_ui';
import { supplierReplyToReviewAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function SupplierReviewsPage() {
  const { supplierId } = await requireSupplier();
  const [items, stats] = await Promise.all([
    supplierReviews(supplierId),
    supplierReviewStats(supplierId),
  ]);

  return (
    <>
      <AdminBar
        title="Traveller reviews"
        subtitle="Reply to feedback and keep an eye on how your experiences are rated."
      />
      <div className="p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Published" value={String(stats.published)} icon={MessageSquareText} />
          <StatCard
            label="Awaiting moderation"
            value={String(stats.pending)}
            hint="TALAGO reviews new feedback before it goes live"
            icon={MessageSquareText}
            tone={stats.pending > 0 ? 'warn' : 'default'}
          />
          <StatCard
            label="Average rating"
            value={stats.average == null ? '—' : stats.average.toFixed(1)}
            hint={`${stats.total} reviews in total`}
            icon={Star}
          />
        </div>

        {items.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={MessageSquareText}
              title="No reviews yet"
              hint="Reviews are collected from travellers after their trip is marked as completed."
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            {items.map((review) => (
              <article
                key={review.id}
                className="rounded-2xl border border-[var(--line)] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="flex gap-0.5" role="img" aria-label={`${review.rating} / 5`}>
                        {[1, 2, 3, 4, 5].map((value) => (
                          <Star
                            key={value}
                            size={14}
                            fill={value <= review.rating ? 'currentColor' : 'none'}
                            className={
                              value <= review.rating ? 'text-[#f7aa43]' : 'text-[var(--line)]'
                            }
                          />
                        ))}
                      </span>
                      <StatusBadge value={review.status} />
                    </div>
                    {review.title ? <h2 className="mt-2 font-bold">{review.title}</h2> : null}
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {review.authorName} · {review.locale.toUpperCase()} ·{' '}
                      {relativeDate(review.createdAt)} · {review.bookingReference}
                    </p>
                  </div>
                  <span className="max-w-[45%] truncate rounded-full bg-[#f5f7f7] px-3 py-1 text-xs font-semibold text-[var(--muted)]">
                    {review.productTitle}
                  </span>
                </div>

                {review.body ? (
                  <p className="mt-3 text-sm leading-6 text-[var(--ink)]">{review.body}</p>
                ) : null}

                {review.supplierReply ? (
                  <div className="mt-4 rounded-xl border border-[var(--line)] bg-[#fbfcfb] p-3">
                    <div className="text-xs font-bold text-[var(--deep)]">Your reply</div>
                    <p className="mt-1 text-sm text-[var(--muted)]">{review.supplierReply}</p>
                  </div>
                ) : null}

                <form
                  action={supplierReplyToReviewAction}
                  className="mt-4 flex flex-col gap-2 border-t border-[var(--line)] pt-4 sm:flex-row"
                >
                  <input type="hidden" name="id" value={review.id} />
                  <input
                    name="reply"
                    required
                    maxLength={2000}
                    defaultValue={review.supplierReply ?? ''}
                    placeholder="Public reply from your team…"
                    className="min-w-0 flex-1 rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm outline-none focus:border-[var(--deep)]"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[var(--deep)] px-4 py-2.5 text-sm font-bold text-white"
                  >
                    {review.supplierReply ? 'Update reply' : 'Save reply'}
                  </button>
                </form>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
