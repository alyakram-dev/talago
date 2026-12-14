'use client';

import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useActionState } from 'react';
import { type ReviewFormState, submitReviewAction } from './actions';

const INITIAL: ReviewFormState = {};

export function ReviewForm({
  bookingId,
  reference,
  locale,
}: {
  bookingId: string;
  reference: string;
  locale: string;
}) {
  const t = useTranslations('Reviews');
  const [state, action, pending] = useActionState(submitReviewAction, INITIAL);

  if (state.ok) {
    return (
      <p className="mt-4 rounded-xl bg-[#e6f6ee] px-4 py-3 text-sm font-semibold text-emerald-700">
        {t('success')}
      </p>
    );
  }

  const errorKey =
    state.error === 'already'
      ? 'error_exists'
      : state.error === 'not_eligible' || state.error === 'not_found'
        ? 'error_not_eligible'
        : 'error_generic';

  return (
    <form action={action} className="mt-4 rounded-2xl border border-[var(--line)] bg-[#fbfcfb] p-4 sm:p-5">
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="locale" value={locale} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-sm font-bold">{t('rating')}</span>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <label
              key={value}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3 py-2 text-xs font-semibold text-[var(--muted)] transition has-[:checked]:border-[var(--coral)] has-[:checked]:bg-[var(--coral)] has-[:checked]:text-white"
            >
              <input
                type="radio"
                name="rating"
                value={value}
                required
                defaultChecked={value === 5}
                className="sr-only"
              />
              <Star size={12} fill="currentColor" className="text-[#f7aa43]" />
              {value}
              <span className="sr-only">— {reference}</span>
            </label>
          ))}
        </div>
      </div>

      <input
        name="title"
        maxLength={120}
        placeholder={t('reviewTitle')}
        className="mt-4 min-h-[48px] w-full rounded-xl border border-[var(--line)] bg-white px-4 py-2.5 text-sm outline-none focus:border-[var(--deep)]"
      />
      <textarea
        name="body"
        required
        minLength={10}
        maxLength={4000}
        rows={3}
        placeholder={t('body')}
        className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--deep)]"
      />

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-[var(--muted)]">{t('formHint')}</p>
        <button
          type="submit"
          disabled={pending}
          className="btn btn-dark w-full disabled:opacity-60 sm:w-auto"
        >
          {pending ? t('submitting') : t('submit')}
        </button>
      </div>

      {state.error ? (
        <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{t(errorKey)}</p>
      ) : null}
    </form>
  );
}
