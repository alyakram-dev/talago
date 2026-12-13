import { MessageSquareText, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { listReviews, reviewStats } from '@/lib/data/admin';
import { AdminBar, EmptyState, relativeDate, StatCard, StatusBadge } from '../_ui';
import { publishReviewAction, rejectReviewAction, replyToReviewAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function AdminReviewsPage() {
  const [rows, stats] = await Promise.all([listReviews(), reviewStats()]);

  return (
    <div>
      <AdminBar
        title="Reviews"
        subtitle="Moderate traveller reviews and reply as the local team."
      />
      <div className="p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Total reviews" value={String(stats.total)} icon={MessageSquareText} />
          <StatCard
            label="Awaiting moderation"
            value={String(stats.pending)}
            icon={ThumbsUp}
            tone={stats.pending > 0 ? 'warn' : 'default'}
            hint="Publish genuine reviews to build trust"
          />
          <StatCard label="Published" value={String(stats.published)} icon={Star} />
        </div>

        {rows.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={MessageSquareText}
              title="No reviews yet"
              hint="Once travellers complete a trip, they can leave a review from their account page. New reviews appear here for moderation."
            />
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {rows.map((review) => (
              <article
                key={review.id}
                className="rounded-2xl border border-[var(--line)] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div role="img" className="flex gap-0.5" aria-label={`${review.rating} / 5`}>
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
                      </div>
                      <StatusBadge value={review.status} />
                      <span className="text-xs text-[var(--muted)]">
                        {review.locale.toUpperCase()} · {relativeDate(review.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-2 font-bold">{review.title || review.productTitle}</h3>
                    <div className="text-xs text-[var(--muted)]">
                      {review.authorName} · {review.productTitle} ·{' '}
                      <span className="font-mono">{review.bookingReference}</span> ·{' '}
                      {review.supplierName}
                    </div>
                    {review.body ? (
                      <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">
                        {review.body}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex gap-2">
                    {review.status !== 'published' ? (
                      <form action={publishReviewAction}>
                        <input type="hidden" name="id" value={review.id} />
                        <button
                          type="submit"
                          className="flex items-center gap-1.5 rounded-full bg-[#e6f6ee] px-4 py-2 text-xs font-bold text-emerald-700"
                        >
                          <ThumbsUp size={14} /> Publish
                        </button>
                      </form>
                    ) : null}
                    {review.status !== 'rejected' ? (
                      <form action={rejectReviewAction}>
                        <input type="hidden" name="id" value={review.id} />
                        <button
                          type="submit"
                          className="flex items-center gap-1.5 rounded-full bg-red-50 px-4 py-2 text-xs font-bold text-red-700"
                        >
                          <ThumbsDown size={14} /> Reject
                        </button>
                      </form>
                    ) : null}
                  </div>
                </div>

                <form
                  action={replyToReviewAction}
                  className="mt-4 flex flex-col gap-2 border-t border-[var(--line)] pt-4 sm:flex-row"
                >
                  <input type="hidden" name="id" value={review.id} />
                  <input
                    name="reply"
                    defaultValue={review.supplierReply ?? ''}
                    placeholder="Public reply from the local team…"
                    className="min-w-0 flex-1 rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm outline-none focus:border-[var(--deep)]"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[var(--deep)] px-4 py-2.5 text-sm font-bold text-white"
                  >
                    Save reply
                  </button>
                </form>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
