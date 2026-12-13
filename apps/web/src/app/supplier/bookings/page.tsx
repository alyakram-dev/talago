import { requireSupplier, supplierBookings } from '@/lib/data/supplier';
import { AdminBar, EmptyState, formatMoney, StatusBadge } from '../../admin/_ui';

export const dynamic = 'force-dynamic';

export default async function SupplierBookingsPage() {
  const { supplierId } = await requireSupplier();
  const items = await supplierBookings(supplierId);

  return (
    <>
      <AdminBar title="Bookings" subtitle="Every reservation for your products, newest first." />
      <div className="p-6 lg:p-10">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-[var(--line)] bg-white">
            <EmptyState
              title="No bookings yet"
              hint="Share your TALAGO product links to start receiving reservations."
            />
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
            <table className="w-full min-w-[840px] text-sm">
              <thead className="bg-[#f7f8f8] text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Reference</th>
                  <th className="px-5 py-3 font-semibold">Trip</th>
                  <th className="px-5 py-3 font-semibold">Traveller</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Guests</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-end font-semibold">Your amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {items.map((booking) => (
                  <tr key={booking.id}>
                    <td className="px-5 py-4 font-bold">{booking.reference}</td>
                    <td className="px-5 py-4">
                      <div className="max-w-[240px] truncate font-medium">
                        {booking.productTitle}
                      </div>
                      <div className="text-xs text-[var(--muted)]">{booking.optionName}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div>{booking.customerName}</div>
                      <div className="text-xs text-[var(--muted)]">{booking.customerEmail}</div>
                    </td>
                    <td className="px-5 py-4 text-[var(--muted)]">
                      {booking.serviceDate}
                      {booking.startTime ? (
                        <span className="block text-xs">{booking.startTime.slice(0, 5)}</span>
                      ) : null}
                    </td>
                    <td className="px-5 py-4">
                      {booking.participants.reduce((sum, p) => sum + p.quantity, 0)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge value={booking.status} />
                    </td>
                    <td className="px-5 py-4 text-end font-bold">
                      {formatMoney(booking.supplierAmountMinor, booking.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
