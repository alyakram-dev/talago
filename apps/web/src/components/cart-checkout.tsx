'use client';

import { BadgePercent, BedDouble, LockKeyhole, ShoppingBag, Ticket, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useActionState, useEffect, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { type CartCheckoutState, submitCartCheckoutAction } from '@/lib/actions/cart';
import {
  type CartItem,
  cartItemTotalMinor,
  cartTotalMinor,
  nightsBetween,
  readCart,
} from '@/lib/cart';
import { formatMoney } from '@/lib/format';

const ERROR_KEYS = new Set([
  'empty_cart',
  'too_many_items',
  'currency_mismatch',
  'price_changed',
  'invalid_dates',
  'too_many_nights',
  'invalid_type',
  'sold_out',
  'past_date',
  'closed',
  'not_found',
  'invalid_option',
  'invalid_slot',
  'too_many_guests',
  'payment_failed',
  'invalid_input',
  'coupon_not_found',
  'coupon_inactive',
  'coupon_expired',
  'coupon_not_started',
  'coupon_min_subtotal',
  'coupon_used_up',
  'coupon_scope',
  'coupon_currency',
]);

export function CartCheckout({ locale }: { locale: string }) {
  const t = useTranslations('Cart');
  const [state, formAction, pending] = useActionState<CartCheckoutState, FormData>(
    submitCartCheckoutAction,
    {},
  );
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [sessionId] = useState(() => crypto.randomUUID());
  const [couponCleared, setCouponCleared] = useState(false);

  useEffect(() => {
    setItems(readCart());
  }, []);

  useEffect(() => {
    if (state.coupon) setCouponCleared(false);
  }, [state.coupon]);

  useEffect(() => {
    if (state.redirectTo) window.location.assign(state.redirectTo);
  }, [state.redirectTo]);

  if (items === null) {
    return <div className="mt-10 h-60 animate-pulse rounded-2xl bg-white" />;
  }

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-2xl border border-[var(--line)] bg-white p-10 text-center shadow-soft">
        <ShoppingBag size={40} className="mx-auto text-[var(--coral)]" />
        <h2 className="display mt-4 text-2xl font-bold">{t('emptyTitle')}</h2>
        <Link
          href="/experiences"
          className="mt-6 inline-flex rounded-full bg-[var(--coral)] px-6 py-3 text-sm font-bold text-white"
        >
          {t('browse')}
        </Link>
      </div>
    );
  }

  const totalMinor = cartTotalMinor(items);
  const currency = items[0]?.currency ?? 'EUR';
  const experiences = items.filter((item) => item.type === 'experience');
  const stays = items.filter((item) => item.type === 'stay');
  const appliedCoupon = !couponCleared && state.coupon ? state.coupon : null;
  const discountMinor = appliedCoupon?.discountMinor ?? 0;
  const payableMinor = Math.max(0, totalMinor - discountMinor);

  const errorText = state.error
    ? t.has(`error_${state.error}`) && ERROR_KEYS.has(state.error)
      ? t(`error_${state.error}`)
      : t('error_generic')
    : null;

  return (
    <form action={formAction} className="mt-6 grid gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,.75fr)] lg:items-start">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="expectedTotalMinor" value={String(payableMinor)} />
      <input type="hidden" name="subtotalMinor" value={String(totalMinor)} />
      <input type="hidden" name="currency" value={currency} />
      <input type="hidden" name="couponCode" value={appliedCoupon?.code ?? ''} />
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(
          items.map((item) => ({
            type: item.type,
            productSlug: item.productSlug,
            optionId: item.optionId,
            slotId: item.slotId,
            checkIn: item.checkIn,
            checkOut: item.checkOut,
            adults: item.adults,
            children: item.children,
          })),
        )}
      />

      <section className="min-w-0 space-y-6">
        <div className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-soft sm:p-8">
          <h2 className="text-lg font-bold">{t('traveller')}</h2>
          <div className="mt-5 grid gap-4">
            <label className="grid gap-2 text-sm font-semibold">
              {t('name')}
              <input
                name="customerName"
                required
                autoComplete="name"
                className="min-h-[48px] rounded-xl border border-[var(--line)] px-4 py-3 font-normal outline-none focus:border-[var(--deep)]"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-semibold">
                {t('email')}
                <input
                  type="email"
                  name="customerEmail"
                  required
                  autoComplete="email"
                  className="min-h-[48px] rounded-xl border border-[var(--line)] px-4 py-3 font-normal outline-none focus:border-[var(--deep)]"
                />
              </label>
              <label className="grid gap-2 text-sm font-semibold">
                {t('phone')}
                <input
                  name="customerPhone"
                  autoComplete="tel"
                  className="min-h-[48px] rounded-xl border border-[var(--line)] px-4 py-3 font-normal outline-none focus:border-[var(--deep)]"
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
          </div>
        </div>

        {experiences.length > 0 ? (
          <CheckoutGroup title={t('experiencesTitle')} icon={<Ticket size={16} />}>
            {experiences.map((item) => (
              <CheckoutRow key={item.key} item={item} locale={locale} />
            ))}
          </CheckoutGroup>
        ) : null}
        {stays.length > 0 ? (
          <CheckoutGroup title={t('staysTitle')} icon={<BedDouble size={16} />}>
            {stays.map((item) => (
              <CheckoutRow key={item.key} item={item} locale={locale} />
            ))}
          </CheckoutGroup>
        ) : null}
      </section>

      <aside className="h-fit min-w-0 rounded-2xl border border-[var(--line)] bg-white p-5 shadow-soft sm:p-8 lg:sticky lg:top-6">
        <h2 className="text-lg font-bold">{t('summary')}</h2>
        <ul className="mt-5 space-y-3 text-sm">
          {items.map((item) => (
            <li key={item.key} className="flex items-start justify-between gap-4">
              <span className="min-w-0 text-[var(--muted)]">
                <span className="block truncate font-medium text-[var(--ink)]">{item.title}</span>
                <span className="text-xs">
                  {item.type === 'stay'
                    ? t('nightsCount', {
                        nights: nightsBetween(item.checkIn ?? '', item.checkOut ?? ''),
                      })
                    : t('guests', { count: item.adults + item.children })}
                </span>
              </span>
              <span className="font-medium">
                {formatMoney(cartItemTotalMinor(item), item.currency, locale)}
              </span>
            </li>
          ))}
        </ul>
        <div className="my-5 border-t border-[var(--line)]" />

        {appliedCoupon ? (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-[#eef7f1] px-3 py-2.5 text-sm">
            <span className="flex items-center gap-2 font-semibold text-emerald-800">
              <BadgePercent size={15} /> {appliedCoupon.code}
            </span>
            <span className="flex items-center gap-2">
              <b className="text-emerald-800">
                −{formatMoney(appliedCoupon.discountMinor, currency, locale)}
              </b>
              <button
                type="button"
                aria-label={t('removeCoupon')}
                onClick={() => setCouponCleared(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] hover:bg-red-50 hover:text-red-500"
              >
                <X size={15} />
              </button>
            </span>
          </div>
        ) : (
          <div className="mb-4 flex flex-col gap-2 sm:flex-row">
            <input
              name="couponInput"
              placeholder={t('couponPlaceholder')}
              className="field min-w-0 text-sm uppercase"
              autoComplete="off"
            />
            <button
              type="submit"
              name="intent"
              value="coupon"
              disabled={pending}
              className="btn btn-outline w-full shrink-0 disabled:opacity-60 sm:w-auto"
            >
              {t('applyCoupon')}
            </button>
          </div>
        )}

        {discountMinor > 0 ? (
          <div className="flex items-center justify-between text-sm text-[var(--muted)]">
            <span>{t('subtotal')}</span>
            <span>{formatMoney(totalMinor, currency, locale)}</span>
          </div>
        ) : null}

        <div className="mt-1 flex items-center justify-between">
          <span className="font-bold">{t('total')}</span>
          <span className="text-xl font-bold sm:text-2xl">{formatMoney(payableMinor, currency, locale)}</span>
        </div>
        <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{t('priceNote')}</p>

        {errorText ? (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{errorText}</p>
        ) : null}

        <button
          type="submit"
          name="intent"
          value="pay"
          disabled={pending}
          className="btn btn-primary btn-lg mt-5 w-full disabled:opacity-60"
        >
          <LockKeyhole size={16} />
          {pending ? t('paying') : t('pay')}
        </button>
        <p className="mt-3 text-center text-xs leading-5 text-[var(--muted)]">{t('secure')}</p>
        <p className="mt-4 rounded-xl bg-[#f7f8f8] px-4 py-3 text-[11px] leading-5 text-[var(--muted)]">
          {t('packageNote')}
        </p>
      </aside>
    </form>
  );
}

function CheckoutGroup({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-white p-6 shadow-soft sm:p-7">
      <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[var(--muted)]">
        {icon} {title}
      </h3>
      <ul className="mt-4 space-y-4">{children}</ul>
    </div>
  );
}

function CheckoutRow({ item, locale }: { item: CartItem; locale: string }) {
  const t = useTranslations('Cart');
  return (
    <li className="flex gap-4">
      {item.image ? (
        <img
          src={item.image}
          alt={item.title}
          className="h-16 w-20 shrink-0 rounded-lg object-cover"
        />
      ) : null}
      <div className="min-w-0 flex-1 text-sm">
        <div className="truncate font-semibold">{item.title}</div>
        <div className="text-xs text-[var(--muted)]">{item.optionName}</div>
        <div className="mt-1 text-xs text-[var(--muted)]">
          {item.type === 'stay'
            ? t('nightsGuests', {
                nights: nightsBetween(item.checkIn ?? '', item.checkOut ?? ''),
                guests: item.adults + item.children,
              })
            : t('guests', { count: item.adults + item.children })}
        </div>
      </div>
      <b className="text-sm">{formatMoney(cartItemTotalMinor(item), item.currency, locale)}</b>
    </li>
  );
}
