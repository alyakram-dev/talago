import { Quote, Star } from 'lucide-react';
import type { ProductReview } from '@/lib/data/reviews';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function formatDate(date: Date, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function ReviewList({
  reviews,
  locale,
  empty,
  reply,
}: {
  reviews: ProductReview[];
  locale: string;
  empty: string;
  reply: string;
}) {
  if (reviews.length === 0) {
    return (
      <p className="mt-6 rounded-2xl border border-dashed border-[var(--line)] bg-white px-6 py-10 text-center text-sm text-[var(--muted)]">
        {empty}
      </p>
    );
  }

  return (
    <div className="mt-7 grid gap-5 md:grid-cols-2">
      {reviews.map((review) => (
        <article
          key={review.id}
          className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-[0_8px_30px_rgba(18,36,51,.04)] sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--sand)] text-xs font-bold text-[var(--deep)]">
                {initials(review.authorName)}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold">{review.authorName}</div>
                <div className="text-xs leading-5 text-[var(--muted)]">
                  {[review.authorCountry, formatDate(review.createdAt, locale)]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
            </div>
            <div role="img" className="flex gap-0.5 self-start" aria-label={`${review.rating} / 5`}>
              {[1, 2, 3, 4, 5].map((value) => (
                <Star
                  key={value}
                  size={13}
                  fill={value <= review.rating ? 'currentColor' : 'none'}
                  className={value <= review.rating ? 'text-[#f7aa43]' : 'text-[var(--line)]'}
                />
              ))}
            </div>
          </div>

          {review.title ? <h3 className="mt-4 font-bold leading-snug">{review.title}</h3> : null}
          {review.body ? (
            <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{review.body}</p>
          ) : null}

          {review.supplierReply ? (
            <div className="mt-4 rounded-xl bg-[var(--sand)] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--deep)]">
                <Quote size={13} /> {reply}
              </div>
              <p className="mt-1.5 text-sm text-[var(--muted)]">{review.supplierReply}</p>
            </div>
          ) : null}
        </article>
      ))}
    </div>
  );
}
