'use server';

import { randomUUID } from 'node:crypto';
import {
  availabilitySlots,
  bookings,
  getDb,
  ledgerEntries,
  notifications,
  payments,
} from '@talago/db';
import { and, eq, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { confirmBooking } from '@/lib/data/booking';

export type BookingActionState = { error?: string };

async function loadBooking(reference: string) {
  const db = getDb();
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.reference, reference))
    .limit(1);
  return booking ?? null;
}

export async function confirmBookingAction(formData: FormData): Promise<void> {
  await requireRole('admin');
  const reference = String(formData.get('reference') ?? '');
  const booking = await loadBooking(reference);
  if (!booking) throw new Error('Booking not found');
  if (booking.status !== 'pending') redirect(`/admin/bookings/${reference}`);

  const db = getDb();
  const [payment] = await db
    .select({ id: payments.id })
    .from(payments)
    .where(and(eq(payments.bookingId, booking.id), eq(payments.status, 'captured')))
    .limit(1);

  if (payment) {
    await confirmBooking(booking.id, payment.id);
  } else {
    await db.transaction(async (tx) => {
      await tx
        .update(bookings)
        .set({
          status: 'confirmed',
          confirmedAt: new Date(),
          voucherCode: `V-${booking.reference}`,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, booking.id));

      if (booking.slotId) {
        const seats = booking.participants.reduce((sum, p) => sum + p.quantity, 0);
        await tx
          .update(availabilitySlots)
          .set({ booked: sql`${availabilitySlots.booked} + ${seats}`, updatedAt: new Date() })
          .where(eq(availabilitySlots.id, booking.slotId));
      }

      await tx.insert(notifications).values({
        bookingId: booking.id,
        channel: 'email',
        template: 'booking_confirmed_customer',
        recipient: booking.customerEmail,
        locale: booking.locale,
        payload: {
          reference: booking.reference,
          voucherCode: `V-${booking.reference}`,
          productTitle: booking.productTitleSnapshot,
          serviceDate: booking.serviceDate,
          startTime: booking.startTime,
        },
      });
    });
  }

  revalidatePath('/admin/bookings');
  revalidatePath(`/admin/bookings/${reference}`);
  redirect(`/admin/bookings/${reference}`);
}

export async function fulfilBookingAction(formData: FormData): Promise<void> {
  await requireRole('admin');
  const reference = String(formData.get('reference') ?? '');
  const booking = await loadBooking(reference);
  if (!booking) throw new Error('Booking not found');
  if (booking.status !== 'confirmed') redirect(`/admin/bookings/${reference}`);

  const db = getDb();
  await db.transaction(async (tx) => {
    await tx
      .update(bookings)
      .set({ status: 'fulfilled', fulfilledAt: new Date(), updatedAt: new Date() })
      .where(eq(bookings.id, booking.id));
    await tx.insert(notifications).values({
      bookingId: booking.id,
      channel: 'email',
      template: 'booking_review_request',
      recipient: booking.customerEmail,
      locale: booking.locale,
      payload: {
        reference: booking.reference,
        productTitle: booking.productTitleSnapshot,
      },
    });
  });

  revalidatePath('/admin/bookings');
  revalidatePath(`/admin/bookings/${reference}`);
  redirect(`/admin/bookings/${reference}`);
}

export async function cancelBookingAction(
  _prev: BookingActionState,
  formData: FormData,
): Promise<BookingActionState> {
  await requireRole('admin');
  const reference = String(formData.get('reference') ?? '');
  const reason = String(formData.get('reason') ?? '').trim();
  const booking = await loadBooking(reference);
  if (!booking) return { error: 'Booking not found.' };
  if (
    !booking.status.startsWith('confirmed') &&
    booking.status !== 'pending' &&
    booking.status !== 'fulfilled'
  ) {
    return { error: 'This booking cannot be cancelled.' };
  }
  if (reason.length < 3) return { error: 'Add a short cancellation reason.' };

  const db = getDb();
  const seats = booking.participants.reduce((sum, p) => sum + p.quantity, 0);
  const wasCounted = booking.status === 'confirmed' || booking.status === 'fulfilled';

  await db.transaction(async (tx) => {
    await tx
      .update(bookings)
      .set({
        status: 'cancelled_by_supplier',
        cancelledAt: new Date(),
        cancellationReason: reason,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, booking.id));

    if (booking.slotId && wasCounted) {
      await tx
        .update(availabilitySlots)
        .set({
          booked: sql`greatest(${availabilitySlots.booked} - ${seats}, 0)`,
          updatedAt: new Date(),
        })
        .where(eq(availabilitySlots.id, booking.slotId));
    }

    const [captured] = await tx
      .select({ id: payments.id })
      .from(payments)
      .where(and(eq(payments.bookingId, booking.id), eq(payments.status, 'captured')))
      .limit(1);

    if (captured) {
      const transactionId = randomUUID();
      await tx.insert(ledgerEntries).values([
        {
          bookingId: booking.id,
          paymentId: captured.id,
          transactionId,
          account: 'gateway_clearing',
          amountMinor: -booking.totalMinor,
          currency: booking.currency,
          description: `Refund pending · ${booking.reference}`,
        },
        {
          bookingId: booking.id,
          paymentId: captured.id,
          transactionId,
          account: 'platform_revenue',
          amountMinor: booking.commissionMinor,
          currency: booking.currency,
          description: `Commission reversal · ${booking.reference}`,
        },
        {
          bookingId: booking.id,
          paymentId: captured.id,
          transactionId,
          account: 'supplier_payable',
          amountMinor: booking.supplierAmountMinor,
          currency: booking.currency,
          description: `Supplier payable reversal · ${booking.reference}`,
        },
      ]);
    }

    await tx.insert(notifications).values({
      bookingId: booking.id,
      channel: 'email',
      template: 'booking_cancelled_customer',
      recipient: booking.customerEmail,
      locale: booking.locale,
      payload: {
        reference: booking.reference,
        productTitle: booking.productTitleSnapshot,
        reason,
      },
    });
  });

  revalidatePath('/admin/bookings');
  revalidatePath(`/admin/bookings/${reference}`);
  return {};
}
