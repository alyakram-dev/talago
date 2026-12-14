'use client';

import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  MapPin,
  ShoppingBag,
  Ticket,
  Trash2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Link, useRouter } from '@/i18n/navigation';
import {
  type CartItem,
  cartItemTotalMinor,
  cartTotalMinor,
  nightsBetween,
  readCart,
  removeCartItem,
} from '@/lib/cart';
import { formatMoney } from '@/lib/format';

function formatDate(value: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00Z`));
}

export function CartView({ locale }: { locale: string }) {
  const t = useTranslations('Cart');
  const router = useRouter();
  const [items, setItems] = useState<CartItem[] | null>(null);

  useEffect(() => {
    setItems(readCart());
    const sync = () => setItems(readCart());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  if (items === null) {
    return <div className="mt-10 h-40 animate-pulse rounded-2xl bg-white" />;
  }

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-2xl border border-[var(--line)] bg-white p-10 text-center shadow-soft">
        <ShoppingBag size={40} className="mx-auto text-[var(--coral)]" />
        <h2 className="display mt-4 text-2xl font-bold">{t('emptyTitle')}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
          {t('emptyText')}
        </p>
        <Link
          href="/experiences"
          className="mt-6 inline-flex rounded-full bg-[var(--coral)] px-6 py-3 text-sm font-bold text-white"
        >
          {t('browse')}
        </Link>
      </div>
    );
  }

  const experiences = items.filter((item) => item.type === 'experience');
  const stays = items.filter((item) => item.type === 'stay');
  const totalMinor = cartTotalMinor(items);
  const currency = items[0]?.currency ?? 'EUR';

  function remove(key: string) {
    setItems(removeCartItem(key));
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_.75fr]">
      <div className="space-y-8">
        {experiences.length > 0 ? (
          <CartGroup
            title={t('experiencesTitle')}
            note={t('experiencesNote')}
            icon={<Ticket size={18} className="text-[var(--coral)]" />}
          >
            {experiences.map((item) => (
              <CartRow key={item.key} item={item} locale={locale} onRemove={remove} />
            ))}
          </CartGroup>
        ) : null}

        {stays.length > 0 ? (
          <CartGroup
            title={t('staysTitle')}
            note={t('staysNote')}
            icon={<BedDouble size={18} className="text-[var(--coral)]" />}
          >
            {stays.map((item) => (
              <CartRow key={item.key} item={item} locale={locale} onRemove={remove} />
            ))}
          </CartGroup>
        ) : null}
      </div>

      <aside className="h-fit rounded-2xl border border-[var(--line)] bg-white p-6 shadow-soft lg:sticky lg:top-6">
        <h2 className="text-lg font-bold">{t('summary')}</h2>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[var(--muted)]">{t('items', { count: items.length })}</dt>
            <dd className="font-medium">{formatMoney(totalMinor, currency, locale)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[var(--muted)]">{t('taxes')}</dt>
            <dd className="font-medium">{t('included')}</dd>
          </div>
        </dl>
        <div className="my-5 border-t border-[var(--line)]" />
        <div className="flex items-center justify-between">
          <span className="font-bold">{t('total')}</span>
          <span className="text-2xl font-bold">{formatMoney(totalMinor, currency, locale)}</span>
        </div>
        <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{t('priceNote')}</p>
        <button
          type="button"
          onClick={() => router.push('/checkout/cart')}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--coral)] py-4 font-bold text-white transition hover:bg-[#d85e40]"
        >
          {t('checkout')} <ArrowRight size={16} />
        </button>
        <Link
          href="/experiences"
          className="mt-3 block text-center text-xs font-semibold text-[var(--muted)] underline-offset-4 hover:underline"
        >
          {t('keepShopping')}
        </Link>
      </aside>
    </div>
  );
}

function CartGroup({
  title,
  note,
  icon,
  children,
}: {
  title: string;
  note: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-soft sm:p-6">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f7f8f8]">
          {icon}
        </div>
        <div>
          <h2 className="font-bold">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{note}</p>
        </div>
      </div>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function CartRow({
  item,
  locale,
  onRemove,
}: {
  item: CartItem;
  locale: string;
  onRemove: (key: string) => void;
}) {
  const t = useTranslations('Cart');
  const nights = item.type === 'stay' ? nightsBetween(item.checkIn ?? '', item.checkOut ?? '') : 0;

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[var(--line)] p-4 sm:flex-row">
      {item.image ? (
        <img
          src={item.image}
          alt={item.title}
          className="h-28 w-full shrink-0 rounded-lg object-cover sm:w-36"
        />
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold leading-snug">{item.title}</h3>
            <p className="mt-0.5 text-xs text-[var(--muted)]">{item.optionName}</p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(item.key)}
            aria-label={t('remove')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--line)] text-[var(--muted)] transition hover:border-red-300 hover:text-red-500"
          >
            <Trash2 size={14} />
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
          <span className="flex items-center gap-1.5">
            <MapPin size={12} /> {item.destinationName}
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarDays size={12} />
            {item.type === 'stay'
              ? `${formatDate(item.checkIn ?? '', locale)} → ${formatDate(item.checkOut ?? '', locale)}`
              : formatDate(item.date ?? '', locale)}
          </span>
        </div>
        {item.type === 'stay' ? (
          <p className="mt-1 text-xs text-[var(--muted)]">
            {t('nightsGuests', { nights, guests: item.adults + item.children })}
          </p>
        ) : (
          <p className="mt-1 text-xs text-[var(--muted)]">
            {item.startTime
              ? t('timeGuests', {
                  time: item.startTime.slice(0, 5),
                  guests: item.adults + item.children,
                })
              : t('guests', { count: item.adults + item.children })}
          </p>
        )}
        <div className="mt-3 flex items-end justify-between gap-3">
          <span className="text-[11px] text-[var(--muted)]">
            {item.type === 'stay'
              ? t('perNight', { price: formatMoney(item.unitMinor, item.currency, locale) })
              : t('perPerson', { price: formatMoney(item.unitMinor, item.currency, locale) })}
          </span>
          <b>{formatMoney(cartItemTotalMinor(item), item.currency, locale)}</b>
        </div>
      </div>
    </div>
  );
}
