'use client';

import { CalendarDays, Check, Minus, Plus, ShoppingBag, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { addDays, addToCart, nightsBetween } from '@/lib/cart';
import { formatMoney } from '@/lib/format';

export function StayBookingPanel({
  productSlug,
  productTitle,
  destinationName,
  image,
  locale,
  option,
  maxParticipants,
  freeCancellationHours,
  checkInDefault,
}: {
  productSlug: string;
  productTitle: string;
  destinationName: string;
  image: string | null;
  locale: string;
  option: { id: string; name: string; adultMinor: number; currency: string };
  maxParticipants: number;
  freeCancellationHours: number;
  checkInDefault: string;
}) {
  const router = useRouter();
  const t = useTranslations('Stays');
  const tCart = useTranslations('Cart');

  const [checkIn, setCheckIn] = useState(checkInDefault);
  const [checkOut, setCheckOut] = useState(addDays(checkInDefault, 2));
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [added, setAdded] = useState(false);

  const nights = useMemo(() => nightsBetween(checkIn, checkOut), [checkIn, checkOut]);
  const totalMinor = option.adultMinor * Math.max(1, nights);
  const valid = nights > 0 && nights <= 60 && checkIn >= checkInDefault;

  function changeCheckIn(value: string) {
    setCheckIn(value);
    if (checkOut <= value) setCheckOut(addDays(value, 2));
  }

  function addStay() {
    if (!valid) return;
    addToCart({
      type: 'stay',
      productSlug,
      optionId: option.id,
      slotId: null,
      date: null,
      checkIn,
      checkOut,
      startTime: null,
      adults,
      children,
      title: productTitle,
      optionName: option.name,
      destinationName,
      image,
      unitMinor: option.adultMinor,
      childMinor: null,
      per: 'night',
      currency: option.currency,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2500);
  }

  function bookStay() {
    if (!valid) return;
    addStay();
    router.push('/checkout/cart');
  }

  return (
    <aside className="h-fit rounded-2xl border border-[var(--line)] bg-white p-5 shadow-soft sm:p-7 lg:sticky lg:top-8">
      <div className="text-sm text-[var(--muted)]">{t('from')}</div>
      <div className="mt-1 text-2xl font-bold sm:text-3xl">
        {formatMoney(option.adultMinor, option.currency, locale)}{' '}
        <span className="text-sm font-normal text-[var(--muted)]">/ {t('night')}</span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-bold text-[var(--muted)]">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={13} className="text-[var(--coral)]" /> {t('checkInDate')}
          </span>
          <input
            type="date"
            value={checkIn}
            min={checkInDefault}
            onChange={(e) => changeCheckIn(e.target.value)}
            className="field mt-1.5 text-sm font-normal text-[var(--ink)]"
          />
        </label>
        <label className="block text-xs font-bold text-[var(--muted)]">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={13} className="text-[var(--coral)]" /> {t('checkOutDate')}
          </span>
          <input
            type="date"
            value={checkOut}
            min={addDays(checkIn, 1)}
            onChange={(e) => setCheckOut(e.target.value)}
            className="field mt-1.5 text-sm font-normal text-[var(--ink)]"
          />
        </label>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-bold">
          <Users size={15} className="text-[var(--coral)]" /> {t('guests')}
        </div>
        <div className="space-y-2">
          <Quantity
            label={t('adults')}
            value={adults}
            min={1}
            max={maxParticipants}
            onChange={setAdults}
          />
          <Quantity
            label={t('children')}
            value={children}
            min={0}
            max={Math.max(0, maxParticipants - adults)}
            onChange={setChildren}
          />
        </div>
      </div>

      <div className="mt-5 rounded-xl bg-[#f7f8f8] px-4 py-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-[var(--muted)]">
            {nights > 0 ? t('nights', { count: nights }) : t('selectDates')}
          </span>
          <b className="text-lg">{formatMoney(totalMinor, option.currency, locale)}</b>
        </div>
        <div className="mt-1 text-[11px] text-[var(--muted)]">{t('rateNote')}</div>
      </div>

      <button
        type="button"
        onClick={bookStay}
        disabled={!valid}
        className="btn btn-primary btn-lg mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t('bookStay')}
      </button>
      <button
        type="button"
        onClick={addStay}
        disabled={!valid}
        className="btn btn-outline mt-2 w-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ShoppingBag size={16} />
        {added ? tCart('added') : tCart('addToCart')}
      </button>
      <p className="mt-4 flex gap-2 text-xs leading-5 text-[var(--muted)]">
        <Check size={15} className="mt-0.5 shrink-0 text-[var(--coral)]" />
        {t('cancelNote', { hours: freeCancellationHours })}
      </p>
    </aside>
  );
}

function Quantity({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] px-4 py-3 text-sm">
      <span className="min-w-0">{label}</span>
      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] transition hover:border-[var(--deep)] disabled:opacity-40"
        >
          <Minus size={14} />
        </button>
        <span className="w-5 text-center font-bold tabular-nums">{value}</span>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] transition hover:border-[var(--deep)] disabled:opacity-40"
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
}
