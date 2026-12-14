import {
  ArrowLeft,
  CalendarDays,
  CircleCheck,
  Clock3,
  Mail,
  MapPin,
  ShoppingBag,
  Ticket,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAdminBookingDetail } from '@/lib/data/admin';
import { AdminBar, formatMoney, relativeDate, StatusBadge } from '../../_ui';
import { confirmBookingAction, fulfilBookingAction } from '../actions';
import { CancelBookingForm } from './cancel-form';

export const dynamic = 'force-dynamic';

export default async function AdminBookingDetail({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const data = await getAdminBookingDetail(reference);
  if (!data) notFound();
  const { booking, payments, ledger } = data;

  const canConfirm = booking.status === 'pending';
  const canFulfil = booking.status === 'confirmed';
  const canCancel =
    booking.status === 'pending' ||
    booking.status === 'confirmed' ||
    booking.status === 'fulfilled';

  return (
    <div>
      <AdminBar
        title={booking.reference}
        subtitle={`${booking.productTitle} · ${booking.destinationName}`}
        action={
          <Link
            href="/admin/bookings"
            className="inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)]"
          >
            <ArrowLeft size={15} /> All bookings
          </Link>
        }
      />
      <div className="grid gap-6 p-6 lg:grid-cols-[1.4fr_.6fr] lg:p-10">
        <div className="space-y-6">
          <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <StatusBadge value={booking.status} />
                <h2 className="mt-3 text-xl font-bold">{booking.productTitle}</h2>
                <p className="mt-1 text-sm text-[var(--muted)]">{booking.optionName}</p>
              </div>
              <div className="text-end">
                <div className="text-xs text-[var(--muted)]">Traveller paid</div>
                <div className="text-2xl font-bold">
                  {formatMoney(booking.totalMinor, booking.currency)}
                </div>
              </div>
            </div>

            <dl className="mt-6 grid gap-5 sm:grid-cols-2">
              <Item icon={<CalendarDays size={16} />} label="Service date">
                {booking.serviceDate}
                {booking.startTime ? ` · ${booking.startTime.slice(0, 5)}` : ''}
                {booking.serviceEndDate
                  ? ` → ${booking.serviceEndDate}${booking.nights ? ` (${booking.nights} nights)` : ''}`
                  : ''}
              </Item>
              <Item icon={<Users size={16} />} label="Guests">
                {booking.participants
                  .map((p) => `${p.quantity} ${p.audience}${p.quantity > 1 ? 's' : ''}`)
                  .join(' · ')}
              </Item>
              <Item icon={<MapPin size={16} />} label="Destination">
                {booking.destinationName} · {booking.supplierName}
              </Item>
              <Item icon={<Ticket size={16} />} label="Voucher">
                {booking.voucherCode ?? 'Issued after confirmation'}
              </Item>
              {booking.checkoutGroupReference ? (
                <Item icon={<ShoppingBag size={16} />} label="Basket">
                  {booking.checkoutGroupReference}
                </Item>
              ) : null}
              <Item icon={<Mail size={16} />} label="Traveller">
                {booking.customerName}
                <span className="block text-xs text-[var(--muted)]">{booking.customerEmail}</span>
              </Item>
              <Item icon={<Clock3 size={16} />} label="Booked">
                {relativeDate(booking.createdAt)} · {booking.locale.toUpperCase()}
              </Item>
            </dl>

            {booking.cancellationReason ? (
              <div className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                <b>Cancellation:</b> {booking.cancellationReason}
                {booking.cancelledAt ? (
                  <span className="block text-xs text-red-600/80">
                    {relativeDate(booking.cancelledAt)}
                  </span>
                ) : null}
              </div>
            ) : null}
          </section>

          <section className="rounded-2xl border border-[var(--line)] bg-white">
            <div className="border-b border-[var(--line)] px-5 py-4">
              <h2 className="font-bold">Money</h2>
            </div>
            <dl className="grid gap-4 px-5 py-4 text-sm sm:grid-cols-3">
              {booking.discountMinor > 0 ? (
                <div>
                  <dt className="text-xs text-[var(--muted)]">
                    Discount{booking.couponCode ? ` · ${booking.couponCode}` : ''}
                  </dt>
                  <dd className="mt-1 font-bold text-emerald-700">
                    −{formatMoney(booking.discountMinor, booking.currency)}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs text-[var(--muted)]">Commission</dt>
                <dd className="mt-1 font-bold">
                  {formatMoney(booking.commissionMinor, booking.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--muted)]">Supplier amount</dt>
                <dd className="mt-1 font-bold">
                  {formatMoney(booking.supplierAmountMinor, booking.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--muted)]">Free cancellation</dt>
                <dd className="mt-1 font-bold">
                  {booking.cancellationPolicy?.freeUntil
                    ? `Until ${booking.cancellationPolicy.freeUntil}`
                    : '—'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-[var(--line)] bg-white">
            <div className="border-b border-[var(--line)] px-5 py-4">
              <h2 className="font-bold">Payments & ledger</h2>
            </div>
            {payments.length === 0 ? (
              <p className="px-5 py-6 text-sm text-[var(--muted)]">No payment attempts yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {payments.map((payment) => (
                  <li key={payment.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <StatusBadge value={payment.status} />
                    <span className="text-sm font-semibold capitalize">{payment.provider}</span>
                    <span className="text-xs text-[var(--muted)]">
                      {payment.providerRef ?? 'No provider ref'}
                    </span>
                    <span className="ms-auto text-sm font-bold">
                      {formatMoney(payment.amountMinor, payment.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {ledger.length > 0 ? (
              <ul className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
                {ledger.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-3 px-5 py-2.5 text-xs">
                    <span className="w-32 font-mono text-[11px] text-[var(--muted)]">
                      {entry.account}
                    </span>
                    <span className="flex-1 text-[var(--muted)]">{entry.description}</span>
                    <span
                      className={`font-bold ${entry.amountMinor < 0 ? 'text-red-600' : 'text-emerald-700'}`}
                    >
                      {formatMoney(entry.amountMinor, entry.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </div>

        <aside className="space-y-4">
          {canConfirm ? (
            <form
              action={confirmBookingAction}
              className="rounded-2xl border border-[var(--line)] bg-white p-5"
            >
              <input type="hidden" name="reference" value={booking.reference} />
              <h2 className="flex items-center gap-2 font-bold">
                <CircleCheck size={17} className="text-emerald-600" /> Confirm booking
              </h2>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                Use this when payment arrived outside the gateway. The voucher is issued and the
                slot is reserved.
              </p>
              <button
                type="submit"
                className="mt-4 w-full rounded-xl bg-[var(--deep)] py-3 text-sm font-bold text-white"
              >
                Confirm & issue voucher
              </button>
            </form>
          ) : null}

          {canFulfil ? (
            <form
              action={fulfilBookingAction}
              className="rounded-2xl border border-[var(--line)] bg-white p-5"
            >
              <input type="hidden" name="reference" value={booking.reference} />
              <h2 className="font-bold">Mark as completed</h2>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
                Closes the trip, triggers the review request, and moves the supplier amount towards
                payout.
              </p>
              <button
                type="submit"
                className="mt-4 w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white"
              >
                Mark completed
              </button>
            </form>
          ) : null}

          {canCancel ? <CancelBookingForm reference={booking.reference} /> : null}

          {!canConfirm && !canFulfil && !canCancel ? (
            <div className="rounded-2xl border border-[var(--line)] bg-white p-5 text-sm text-[var(--muted)]">
              This booking is closed. No further actions are available.
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function Item({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
        {icon} {label}
      </dt>
      <dd className="mt-1 text-sm font-semibold">{children}</dd>
    </div>
  );
}
