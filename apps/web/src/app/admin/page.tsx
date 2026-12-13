import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Globe2,
  Package,
  Plus,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import {
  adminOverview,
  getPaymentSettings,
  getPlatformSettings,
  recentBookings,
} from '@/lib/data/admin';
import { formatMoney, relativeDate, StatusBadge } from './_ui';

export const dynamic = 'force-dynamic';

export default async function AdminOverview() {
  const [stats, bookings, settings, payments] = await Promise.all([
    adminOverview(),
    recentBookings(5),
    getPlatformSettings(),
    getPaymentSettings(),
  ]);

  const checklist = [
    { done: stats.products.published > 0, label: 'Publish your first experiences' },
    {
      done: Boolean(settings.legalName),
      label: 'Add company legal information',
      href: '/admin/settings',
    },
    {
      done:
        (payments.activeProvider === 'tap' && payments.tapConfigured) ||
        (payments.activeProvider === 'paymob' && payments.paymobConfigured),
      label: 'Connect a payment provider',
      href: '/admin/settings',
    },
    {
      done: stats.publishedTranslations > 0,
      label: 'Approve translated content',
      href: '/admin/languages',
    },
    {
      done: Boolean(
        process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes('localhost'),
      ),
      label: 'Publish your production domain',
    },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  const cards = [
    {
      label: 'Recent bookings',
      value: String(bookings.length),
      hint: 'Latest reservations',
      icon: CircleDollarSign,
    },
    {
      label: 'Published products',
      value: String(stats.products.published),
      hint: `${stats.products.draft} draft · ${stats.products.total} total`,
      icon: Package,
    },
    {
      label: 'Active suppliers',
      value: String(stats.suppliers.active),
      hint: `${stats.suppliers.total} total partners`,
      icon: Users,
    },
    {
      label: 'Languages',
      value: String(stats.locales.active),
      hint: `${stats.publishedTranslations} published product strings`,
      icon: Globe2,
    },
  ];

  return (
    <div>
      <header className="flex items-center justify-between border-b border-[var(--line)] bg-white px-6 py-6 lg:px-10">
        <div>
          <h1 className="text-2xl font-bold">Good morning, TALAGO</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Your travel marketplace at a glance.</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sand)] font-bold text-[var(--deep)]">
          TA
        </div>
      </header>

      <div className="p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ label, value, hint, icon: Icon }) => (
            <div key={label} className="rounded-2xl border border-[var(--line)] bg-white p-5">
              <div className="flex items-center justify-between text-[var(--muted)]">
                <span className="text-sm">{label}</span>
                <Icon size={19} className="text-[var(--coral)]" />
              </div>
              <div className="mt-4 text-3xl font-bold">{value}</div>
              <div className="mt-2 text-xs text-[var(--muted)]">{hint}</div>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-[1.3fr_.7fr]">
          <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Launch checklist</h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Complete these items before accepting live bookings.
                </p>
              </div>
              <span className="rounded-full bg-[#fff1ec] px-3 py-1 text-xs font-bold text-[var(--coral)]">
                {doneCount} / {checklist.length}
              </span>
            </div>
            <div className="mt-6 space-y-3">
              {checklist.map((item) => (
                <CheckItem key={item.label} done={item.done} label={item.label} href={item.href} />
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
            <h2 className="text-lg font-bold">Quick actions</h2>
            <div className="mt-5 grid gap-3">
              <Action href="/admin/products/new" icon={<Plus size={17} />} label="Add a product" />
              <Action
                href="/admin/suppliers/new"
                icon={<Users size={17} />}
                label="Invite a supplier"
              />
              <Action
                href="/admin/languages"
                icon={<Globe2 size={17} />}
                label="Translate content"
              />
            </div>
          </section>
        </div>

        <section className="mt-8 rounded-2xl border border-[var(--line)] bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Recent bookings</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                The five most recent reservations across the marketplace.
              </p>
            </div>
            <CalendarDays className="text-[var(--muted)]" />
          </div>
          {bookings.length === 0 ? (
            <div className="mt-8 flex min-h-28 items-center justify-center rounded-xl bg-[#f7f8f8] text-sm text-[var(--muted)]">
              <Clock3 size={16} className="mr-2" /> No bookings yet
            </div>
          ) : (
            <div className="mt-5 overflow-hidden rounded-xl border border-[var(--line)]">
              {bookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3 text-sm last:border-0"
                >
                  <div className="min-w-0">
                    <div className="font-semibold">{booking.productTitle}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {booking.reference} · {relativeDate(booking.createdAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge value={booking.status} />
                    <b>{formatMoney(booking.totalMinor, booking.currency)}</b>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function CheckItem({ done, label, href }: { done: boolean; label: string; href?: string }) {
  const content = (
    <div className="flex items-center gap-3 rounded-xl border border-[var(--line)] p-3 text-sm">
      <CheckCircle2 size={18} className={done ? 'text-emerald-500' : 'text-slate-300'} />
      <span className={done ? 'text-[var(--muted)] line-through' : ''}>{label}</span>
      {!done && href ? <ArrowUpRight size={15} className="ml-auto text-[var(--muted)]" /> : null}
    </div>
  );
  return href && !done ? <Link href={href}>{content}</Link> : content;
}

function Action({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm font-medium transition hover:bg-[#f7f8f8]"
    >
      <span className="text-[var(--coral)]">{icon}</span>
      {label}
      <ArrowUpRight size={15} className="ml-auto text-[var(--muted)]" />
    </Link>
  );
}
