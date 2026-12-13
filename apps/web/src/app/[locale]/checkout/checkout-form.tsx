'use client';

import { ArrowRight, LockKeyhole } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useActionState, useEffect, useState } from 'react';
import { type CheckoutState, submitBookingAction } from '@/lib/actions/booking';
import { formatMoney } from '@/lib/format';

export function CheckoutForm({
  locale,
  productId,
  optionId,
  slotId,
  adults,
  childCount,
}: {
  locale: string;
  productId: string;
  optionId: string;
  slotId: string;
  adults: number;
  childCount: number;
}) {
  const t = useTranslations('Checkout');
  const [state, formAction, pending] = useActionState<CheckoutState, FormData>(
    submitBookingAction,
    {},
  );
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [sessionId] = useState(() => crypto.randomUUID());

  useEffect(() => {
    if (state.redirectTo) window.location.assign(state.redirectTo);
  }, [state.redirectTo]);

  const errorText = state.error
    ? (() => {
        const key = `error_${state.error}`;
        return t.has(key) ? t(key) : t('error_generic');
      })()
    : null;

  return (
    <form action={formAction} className="mt-8 grid gap-5">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="optionId" value={optionId} />
      <input type="hidden" name="slotId" value={slotId} />
      <input type="hidden" name="adults" value={adults} />
      <input type="hidden" name="children" value={childCount} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="sessionId" value={sessionId} />

      <h2 className="text-xl font-bold">{t('traveller')}</h2>
      <label className="grid gap-2 text-sm font-semibold">
        {t('name')}
        <input
          name="customerName"
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
          className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal outline-none focus:border-[var(--deep)]"
        />
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold">
          {t('email')}
          <input
            name="customerEmail"
            type="email"
            required
            autoComplete="email"
            className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal outline-none focus:border-[var(--deep)]"
          />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          {t('phone')}
          <input
            name="customerPhone"
            type="tel"
            autoComplete="tel"
            dir="ltr"
            className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal outline-none focus:border-[var(--deep)]"
          />
        </label>
      </div>
      <label className="grid gap-2 text-sm font-semibold">
        {t('requests')}
        <textarea
          name="specialRequests"
          rows={3}
          maxLength={1000}
          className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal outline-none focus:border-[var(--deep)]"
        />
      </label>

      {errorText ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorText}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="flex items-center justify-center gap-2 rounded-xl bg-[var(--coral)] py-4 font-bold text-white transition hover:bg-[#d85e40] disabled:cursor-wait disabled:opacity-60"
      >
        <LockKeyhole size={17} />
        {pending ? t('paying') : t('pay')}
        {!pending ? <ArrowRight size={17} /> : null}
      </button>
      <p className="text-center text-xs leading-5 text-[var(--muted)]">{t('secure')}</p>
    </form>
  );
}

export function CheckoutTotal({
  totalMinor,
  currency,
  locale,
  adults,
  childCount,
  adultMinor,
  childMinor,
}: {
  totalMinor: number;
  currency: string;
  locale: string;
  adults: number;
  childCount: number;
  adultMinor: number;
  childMinor: number | null;
}) {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex justify-between text-[var(--muted)]">
        <span>
          {adults} × {formatMoney(adultMinor, currency, locale)}
        </span>
        <span>{formatMoney(adults * adultMinor, currency, locale)}</span>
      </div>
      {childCount > 0 ? (
        <div className="flex justify-between text-[var(--muted)]">
          <span>
            {childCount} × {formatMoney(childMinor ?? adultMinor, currency, locale)}
          </span>
          <span>{formatMoney(childCount * (childMinor ?? adultMinor), currency, locale)}</span>
        </div>
      ) : null}
      <div className="flex justify-between border-t border-[var(--line)] pt-4 text-base font-bold">
        <span>Total</span>
        <span>{formatMoney(totalMinor, currency, locale)}</span>
      </div>
    </div>
  );
}
