'use client';

import { CircleCheck, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useActionState, useState } from 'react';
import { type CancelRequestState, requestCancellationAction } from '@/lib/actions/cancel';
import { formatMoney } from '@/lib/format';

export function CancelRequestForm({
  reference,
  locale,
  refundableMinor,
  currency,
  freeWindow,
}: {
  reference: string;
  locale: string;
  refundableMinor: number;
  currency: string;
  freeWindow: boolean;
}) {
  const t = useTranslations('Cancel');
  const [state, action, pending] = useActionState<CancelRequestState, FormData>(
    requestCancellationAction,
    {},
  );
  const [open, setOpen] = useState(false);

  if (state.ok) {
    return (
      <div className="mt-6 rounded-xl bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
        <p className="flex items-center gap-2 font-semibold">
          <CircleCheck size={16} /> {t('success')}
        </p>
        <p className="mt-1">
          {t('refundable')}: {formatMoney(state.refundableMinor ?? 0, currency, locale)}
        </p>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-6 inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] px-4 py-2 text-sm font-semibold text-[var(--deep)] transition hover:border-[var(--deep)]"
      >
        <Undo2 size={15} /> {t('open')}
      </button>
    );
  }

  const errorText = state.error
    ? t.has(`error_${state.error}`)
      ? t(`error_${state.error}`)
      : t('error_generic')
    : null;

  return (
    <form action={action} className="mt-6 rounded-xl border border-[var(--line)] bg-[#faf9f6] p-4">
      <input type="hidden" name="reference" value={reference} />
      <input type="hidden" name="locale" value={locale} />
      <h3 className="flex items-center gap-2 text-sm font-bold">
        <Undo2 size={15} className="text-[var(--coral)]" /> {t('title')}
      </h3>
      <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
        {freeWindow ? t('freeWindow') : t('outsideWindow')}
      </p>
      <p className="mt-2 text-sm font-semibold">
        {refundableMinor > 0
          ? `${t('refundable')}: ${formatMoney(refundableMinor, currency, locale)}`
          : t('nonRefundable')}
      </p>
      <label className="mt-3 block text-xs font-semibold text-[var(--muted)]">
        {t('reason')}
        <textarea
          name="reason"
          rows={3}
          required
          minLength={5}
          maxLength={500}
          placeholder={t('reasonPlaceholder')}
          className="field mt-1.5 text-sm font-normal"
        />
      </label>
      {errorText ? (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{errorText}</p>
      ) : null}
      <div className="mt-3 flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-dark disabled:opacity-60">
          {pending ? t('submitting') : t('submit')}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs font-semibold text-[var(--muted)]"
        >
          {t('cancel')}
        </button>
      </div>
    </form>
  );
}
