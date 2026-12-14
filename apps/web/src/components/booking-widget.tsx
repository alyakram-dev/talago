'use client';

import { CalendarDays, Check, Minus, Plus, ShieldCheck, ShoppingBag, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { addToCart } from '@/lib/cart';
import { formatMoney } from '@/lib/format';

export type WidgetOption = {
  id: string;
  name: string;
  adultMinor: number;
  childMinor: number | null;
  currency: string;
  durationMinutes: number | null;
};

export type WidgetSlot = {
  id: string;
  optionId: string;
  date: string;
  startTime: string | null;
  remaining: number;
};

export function BookingWidget({
  productSlug,
  productTitle,
  destinationName,
  image,
  locale,
  options,
  slots,
  maxParticipants,
  instantConfirmation,
  freeCancellationHours,
  labels,
}: {
  productSlug: string;
  productTitle: string;
  destinationName: string;
  image: string | null;
  locale: string;
  options: WidgetOption[];
  slots: WidgetSlot[];
  maxParticipants: number;
  instantConfirmation: boolean;
  freeCancellationHours: number;
  labels: {
    book: string;
    date: string;
    guests: string;
    adults: string;
    children: string;
    soldOut: string;
    from: string;
    perPerson: string;
    option: string;
    time: string;
    left: string;
    total: string;
    instant: string;
    freeCancel: string;
  };
}) {
  const router = useRouter();
  const tCart = useTranslations('Cart');
  const [added, setAdded] = useState(false);
  const [optionId, setOptionId] = useState(options[0]?.id ?? '');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);

  const optionSlots = useMemo(
    () => slots.filter((s) => s.optionId === optionId),
    [slots, optionId],
  );
  const dates = useMemo(() => [...new Set(optionSlots.map((s) => s.date))], [optionSlots]);
  const [date, setDate] = useState(dates[0] ?? '');
  const times = useMemo(
    () => optionSlots.filter((s) => s.date === date && s.remaining > 0),
    [optionSlots, date],
  );
  const [slotId, setSlotId] = useState(times[0]?.id ?? '');

  const option = options.find((o) => o.id === optionId) ?? options[0];
  const currentSlot = times.find((s) => s.id === slotId) ?? times[0];
  const remaining = currentSlot?.remaining ?? 0;
  const totalGuests = adults + children;

  const totalMinor = option
    ? adults * option.adultMinor + children * (option.childMinor ?? option.adultMinor)
    : 0;
  const currency = option?.currency ?? 'EUR';

  function changeOption(nextId: string) {
    setOptionId(nextId);
    const nextSlots = slots.filter((s) => s.optionId === nextId);
    const nextDates = [...new Set(nextSlots.map((s) => s.date))];
    setDate(nextDates[0] ?? '');
    setSlotId(nextSlots.find((s) => s.date === (nextDates[0] ?? ''))?.id ?? '');
  }

  function changeDate(nextDate: string) {
    setDate(nextDate);
    const nextSlot = optionSlots.find((s) => s.date === nextDate && s.remaining > 0);
    setSlotId(nextSlot?.id ?? '');
  }

  const isAvailable = Boolean(currentSlot) && remaining >= totalGuests && totalGuests > 0;

  function addCurrentToCart() {
    if (!currentSlot || !option) return;
    addToCart({
      type: 'experience',
      productSlug,
      optionId: option.id,
      slotId: currentSlot.id,
      date: currentSlot.date,
      checkIn: null,
      checkOut: null,
      startTime: currentSlot.startTime,
      adults,
      children,
      title: productTitle,
      optionName: option.name,
      destinationName,
      image,
      unitMinor: option.adultMinor,
      childMinor: option.childMinor,
      per: 'person',
      currency,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2500);
  }

  function continueToCheckout() {
    if (!currentSlot || !option) return;
    const params = new URLSearchParams({
      product: productSlug,
      option: option.id,
      slot: currentSlot.id,
      adults: String(adults),
      children: String(children),
    });
    router.push(`/checkout?${params.toString()}`);
  }

  return (
    <aside className="h-fit rounded-2xl border border-[var(--line)] bg-white p-5 shadow-soft sm:p-7 lg:sticky lg:top-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-sm text-[var(--muted)]">{labels.from}</div>
          <div className="text-2xl font-bold sm:text-3xl">
            {option ? formatMoney(option.adultMinor, currency, locale) : '—'}{' '}
            <span className="text-sm font-normal text-[var(--muted)]">/ {labels.perPerson}</span>
          </div>
        </div>
      </div>

      {options.length > 1 ? (
        <label className="mt-6 block text-sm font-bold">
          {labels.option}
          <select
            value={optionId}
            onChange={(e) => changeOption(e.target.value)}
            className="field mt-2 font-normal"
          >
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} — {formatMoney(o.adultMinor, o.currency, locale)}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <label className="mt-5 flex items-center gap-2 text-sm font-bold" htmlFor="bw-date">
        <CalendarDays size={15} className="text-[var(--coral)]" /> {labels.date}
      </label>
      <select
        id="bw-date"
        value={date}
        onChange={(e) => changeDate(e.target.value)}
        className="field mt-2"
      >
        {dates.length === 0 ? <option value="">{labels.soldOut}</option> : null}
        {dates.map((d) => (
          <option key={d} value={d}>
            {new Intl.DateTimeFormat(locale, {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            }).format(new Date(`${d}T12:00:00Z`))}
          </option>
        ))}
      </select>

      {times.length > 0 ? (
        <div className="mt-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--muted)]">
            {labels.time}
          </div>
          <div className="flex flex-wrap gap-2">
            {times.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlotId(s.id)}
                className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                  currentSlot?.id === s.id
                    ? 'border-[var(--deep)] bg-[var(--deep)] text-white'
                    : 'border-[var(--line)] hover:border-[var(--deep)]'
                }`}
              >
                {s.startTime?.slice(0, 5) ?? '—'}
                <span className="ms-1 text-[10px] opacity-70">{s.remaining} {labels.left}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-5">
        <div className="mb-2 flex items-center gap-2 text-sm font-bold">
          <Users size={15} className="text-[var(--coral)]" /> {labels.guests}
        </div>
        <div className="space-y-2">
          <Quantity
            label={labels.adults}
            value={adults}
            min={1}
            max={Math.min(maxParticipants, Math.max(1, remaining))}
            onChange={setAdults}
          />
          {option?.childMinor != null ? (
            <Quantity
              label={labels.children}
              value={children}
              min={0}
              max={Math.min(maxParticipants, Math.max(0, remaining - adults))}
              onChange={setChildren}
            />
          ) : null}
        </div>
        <p className="mt-2 text-xs text-[var(--muted)]">
          {totalGuests} / {Math.max(0, remaining || maxParticipants)}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-xl bg-[#f7f8f8] px-4 py-3 text-sm">
        <span className="text-[var(--muted)]">{labels.total}</span>
        <b className="text-lg">{formatMoney(totalMinor, currency, locale)}</b>
      </div>

      <button
        type="button"
        onClick={continueToCheckout}
        disabled={!isAvailable}
        className="btn btn-primary btn-lg mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isAvailable ? labels.book : labels.soldOut}
      </button>
      <button
        type="button"
        onClick={addCurrentToCart}
        disabled={!isAvailable}
        className="btn btn-outline mt-2 w-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ShoppingBag size={16} />
        {added ? tCart('added') : tCart('addToCart')}
      </button>
      <div className="mt-5 space-y-3 text-sm text-[var(--muted)]">
        {instantConfirmation ? (
          <p className="flex gap-2">
            <ShieldCheck size={17} className="shrink-0 text-[var(--coral)]" /> {labels.instant}
          </p>
        ) : null}
        <p className="flex gap-2">
          <Check size={17} className="shrink-0 text-[var(--coral)]" /> {labels.freeCancel}
        </p>
      </div>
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
