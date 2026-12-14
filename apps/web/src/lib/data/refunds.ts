import 'server-only';
import { randomUUID } from 'node:crypto';
import {
  availabilitySlots,
  bookings,
  getDb,
  ledgerEntries,
  notifications,
  payments,
  refunds,
  suppliers,
} from '@talago/db';
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { loadPaymentProvider } from '@/lib/payments';

export type RefundRequestError =
  'not_found' | 'not_allowed' | 'already_requested' | 'no_payment' | 'refund_failed';

/** المبلغ القابل للاسترداد حسب سياسة الإلغاء المحفوظة على الحجز. */
export function refundableMinor(booking: {
  totalMinor: number;
  cancellationPolicy: { freeUntil: string | null; penaltyPercentAfter: number } | null;
}): number {
  const policy = booking.cancellationPolicy;
  if (!policy) return booking.totalMinor;
  if (policy.freeUntil && new Date() <= new Date(policy.freeUntil)) return booking.totalMinor;
  const penalty = Math.min(100, Math.max(0, policy.penaltyPercentAfter));
  return Math.max(0, Math.round((booking.totalMinor * (100 - penalty)) / 100));
}

/** طلب إلغاء من العميل: يسجّل استردادًا بحالة requested دون تغيير حالة الحجز. */
export async function requestCancellation(input: {
  reference: string;
  customerId?: string | null;
  email?: string | null;
  reason: string;
}): Promise<
  | { ok: true; refundableMinor: number; freeWindow: boolean }
  | { ok: false; error: RefundRequestError }
> {
  const db = getDb();
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.reference, input.reference.toUpperCase()))
    .limit(1);
  if (!booking) return { ok: false, error: 'not_found' };

  const owns =
    (input.customerId && booking.customerId === input.customerId) ||
    (input.email && booking.customerEmail.toLowerCase() === input.email.toLowerCase());
  if (!owns) return { ok: false, error: 'not_allowed' };

  if (booking.status !== 'confirmed' && booking.status !== 'pending') {
    return { ok: false, error: 'not_allowed' };
  }

  const paymentOwner = booking.checkoutGroupId
    ? or(eq(payments.bookingId, booking.id), eq(payments.checkoutGroupId, booking.checkoutGroupId))
    : eq(payments.bookingId, booking.id);
  const [payment] = await db
    .select({ id: payments.id, status: payments.status })
    .from(payments)
    .where(and(paymentOwner, eq(payments.status, 'captured')))
    .orderBy(desc(payments.createdAt))
    .limit(1);
  if (!payment) return { ok: false, error: 'no_payment' };

  const [existing] = await db
    .select({ id: refunds.id })
    .from(refunds)
    .where(
      and(
        eq(refunds.paymentId, payment.id),
        inArray(refunds.status, ['requested', 'processing', 'succeeded']),
      ),
    )
    .limit(1);
  if (existing) return { ok: false, error: 'already_requested' };

  const amountMinor = refundableMinor(booking);
  const policy = booking.cancellationPolicy;
  const freeWindow = Boolean(policy?.freeUntil && new Date() <= new Date(policy.freeUntil));

  await db.insert(refunds).values({
    paymentId: payment.id,
    bookingId: booking.id,
    amountMinor,
    reason: input.reason.slice(0, 500),
    status: 'requested',
  });

  await db
    .update(bookings)
    .set({
      cancellationReason: `Cancellation requested: ${input.reason.slice(0, 300)}`,
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, booking.id));

  return { ok: true, refundableMinor: amountMinor, freeWindow };
}

export type AdminRefundRow = {
  id: string;
  amountMinor: number;
  currency: string;
  status: 'requested' | 'processing' | 'succeeded' | 'failed';
  reason: string | null;
  providerRef: string | null;
  createdAt: Date;
  completedAt: Date | null;
  bookingReference: string;
  productTitle: string;
  serviceDate: string;
  customerName: string;
  customerEmail: string;
  bookingStatus: string;
  bookingId: string;
  paymentProvider: string;
  paymentProviderRef: string | null;
  maxRefundMinor: number;
};

export async function listRefunds(): Promise<AdminRefundRow[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: refunds.id,
      amountMinor: refunds.amountMinor,
      currency: payments.currency,
      status: refunds.status,
      reason: refunds.reason,
      providerRef: refunds.providerRef,
      createdAt: refunds.createdAt,
      completedAt: refunds.completedAt,
      bookingReference: bookings.reference,
      productTitle: bookings.productTitleSnapshot,
      serviceDate: bookings.serviceDate,
      customerName: bookings.customerName,
      customerEmail: bookings.customerEmail,
      bookingStatus: bookings.status,
      bookingId: bookings.id,
      totalMinor: bookings.totalMinor,
      cancellationPolicy: bookings.cancellationPolicy,
      paymentProvider: payments.provider,
      paymentProviderRef: payments.providerRef,
    })
    .from(refunds)
    .innerJoin(payments, eq(payments.id, refunds.paymentId))
    .innerJoin(bookings, eq(bookings.id, refunds.bookingId))
    .orderBy(desc(refunds.createdAt))
    .limit(100);

  return rows.map((row) => ({
    id: row.id,
    amountMinor: row.amountMinor,
    currency: row.currency,
    status: row.status,
    reason: row.reason,
    providerRef: row.providerRef,
    createdAt: row.createdAt,
    completedAt: row.completedAt,
    bookingReference: row.bookingReference,
    productTitle: row.productTitle,
    serviceDate: row.serviceDate,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    bookingStatus: row.bookingStatus,
    bookingId: row.bookingId,
    paymentProvider: row.paymentProvider,
    paymentProviderRef: row.paymentProviderRef,
    maxRefundMinor: row.totalMinor,
  }));
}

/** معالجة طلب استرداد: موافقة (تنفيذ فعلي) أو رفض. */
export async function processRefund(
  refundId: string,
  actorId: string,
  decision: 'approve' | 'reject',
  note?: string,
): Promise<{ ok: true; status: string } | { ok: false; error: RefundRequestError }> {
  const db = getDb();
  const [refund] = await db.select().from(refunds).where(eq(refunds.id, refundId)).limit(1);
  if (!refund) return { ok: false, error: 'not_found' };
  if (refund.status !== 'requested' && refund.status !== 'processing') {
    return { ok: false, error: 'already_requested' };
  }

  const [payment] = await db
    .select()
    .from(payments)
    .where(eq(payments.id, refund.paymentId))
    .limit(1);
  if (!payment) return { ok: false, error: 'no_payment' };

  if (decision === 'reject') {
    await db
      .update(refunds)
      .set({
        status: 'failed',
        processedBy: actorId,
        completedAt: new Date(),
        reason: [refund.reason, note ? `Rejected: ${note}` : 'Rejected by admin']
          .filter(Boolean)
          .join(' · ')
          .slice(0, 500),
      })
      .where(eq(refunds.id, refundId));
    return { ok: true, status: 'failed' };
  }

  const provider = await loadPaymentProvider();
  let result: { providerRef: string; status: 'succeeded' | 'pending' | 'failed' };
  try {
    result = await provider.refund({
      providerRef: payment.providerRef ?? '',
      amountMinor: refund.amountMinor,
      currency: payment.currency,
      reason: refund.reason ?? undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'refund failed';
    await db
      .update(refunds)
      .set({ status: 'failed', processedBy: actorId, reason: message.slice(0, 500) })
      .where(eq(refunds.id, refundId));
    return { ok: false, error: 'refund_failed' };
  }

  if (result.status === 'failed') {
    await db
      .update(refunds)
      .set({ status: 'failed', processedBy: actorId, providerRef: result.providerRef })
      .where(eq(refunds.id, refundId));
    return { ok: false, error: 'refund_failed' };
  }

  if (result.status === 'pending') {
    await db
      .update(refunds)
      .set({ status: 'processing', processedBy: actorId, providerRef: result.providerRef })
      .where(eq(refunds.id, refundId));
    return { ok: true, status: 'processing' };
  }

  const targetBookingId = refund.bookingId ?? payment.bookingId;
  const [booking] = targetBookingId
    ? await db.select().from(bookings).where(eq(bookings.id, targetBookingId)).limit(1)
    : [];

  await db
    .update(refunds)
    .set({
      status: 'succeeded',
      providerRef: result.providerRef,
      processedBy: actorId,
      completedAt: new Date(),
    })
    .where(eq(refunds.id, refundId));

  if (booking) {
    const voucherCode = booking.voucherCode;
    await db.transaction(async (tx) => {
      const transactionId = randomUUID();
      await tx
        .update(bookings)
        .set({
          status: 'cancelled_by_customer',
          cancelledAt: new Date(),
          cancellationReason: note
            ? `Refunded: ${note}`
            : (booking.cancellationReason ?? 'Refunded to customer'),
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, booking.id));

      if (booking.slotId) {
        await tx
          .update(availabilitySlots)
          .set({
            booked: sql`greatest(0, ${availabilitySlots.booked} - ${booking.participants.reduce(
              (sum, p) => sum + p.quantity,
              0,
            )})`,
            updatedAt: new Date(),
          })
          .where(eq(availabilitySlots.id, booking.slotId));
      }

      await tx.insert(ledgerEntries).values([
        {
          bookingId: booking.id,
          paymentId: payment.id,
          transactionId,
          account: 'gateway_clearing',
          amountMinor: -refund.amountMinor,
          currency: payment.currency,
          description: `Refund paid · ${booking.reference}`,
        },
        {
          bookingId: booking.id,
          paymentId: payment.id,
          transactionId,
          account: 'platform_revenue',
          amountMinor: booking.commissionMinor,
          currency: payment.currency,
          description: `Commission reversed · ${booking.reference}`,
        },
        {
          bookingId: booking.id,
          paymentId: payment.id,
          transactionId,
          account: 'supplier_payable',
          amountMinor: booking.supplierAmountMinor,
          currency: payment.currency,
          description: `Supplier payable reversed · ${booking.reference}`,
        },
      ]);

      const [supplierContact] = await tx
        .select({ email: suppliers.email })
        .from(suppliers)
        .where(eq(suppliers.id, booking.supplierId))
        .limit(1);

      await tx.insert(notifications).values([
        {
          bookingId: booking.id,
          channel: 'email',
          template: 'booking_cancelled_customer',
          recipient: booking.customerEmail,
          locale: booking.locale,
          payload: {
            reference: booking.reference,
            productTitle: booking.productTitleSnapshot,
            serviceDate: booking.serviceDate,
            voucherCode,
            reason: note ?? booking.cancellationReason ?? 'Cancelled and refunded',
          },
        },
        {
          bookingId: booking.id,
          channel: 'email',
          template: 'booking_cancelled_supplier',
          recipient: supplierContact?.email ?? 'operations@talago.travel',
          locale: 'en',
          payload: {
            reference: booking.reference,
            productTitle: booking.productTitleSnapshot,
            serviceDate: booking.serviceDate,
            reason: 'Customer cancellation (refunded)',
          },
        },
      ]);
    });
  }

  return { ok: true, status: 'succeeded' };
}

/** حجوزات العميل القابلة لطلب الإلغاء (مؤكدة وبدون طلب قائم). */
export async function customerCancellableBookings(input: { customerId?: string; email?: string }) {
  const db = getDb();
  const ownership = input.customerId
    ? eq(bookings.customerId, input.customerId)
    : input.email
      ? eq(bookings.customerEmail, input.email.toLowerCase())
      : sql`false`;

  return db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      productTitle: bookings.productTitleSnapshot,
      serviceDate: bookings.serviceDate,
      totalMinor: bookings.totalMinor,
      currency: bookings.currency,
      cancellationPolicy: bookings.cancellationPolicy,
      image: sql<string | null>`(
        select pm.url from product_media pm
        where pm.product_id = ${bookings.productId} and pm.kind = 'image'
        order by pm.is_cover desc, pm.sort_order asc limit 1
      )`,
    })
    .from(bookings)
    .where(and(ownership, eq(bookings.status, 'confirmed')))
    .orderBy(desc(bookings.createdAt))
    .limit(20);
}

export async function refundStats() {
  const db = getDb();
  const rows = await db
    .select({ status: refunds.status, total: sql<number>`count(*)` })
    .from(refunds)
    .groupBy(refunds.status);
  const byStatus = new Map(rows.map((row) => [row.status, Number(row.total)]));
  return {
    total: rows.reduce((sum, row) => sum + Number(row.total), 0),
    requested: byStatus.get('requested') ?? 0,
    processing: byStatus.get('processing') ?? 0,
    succeeded: byStatus.get('succeeded') ?? 0,
    failed: byStatus.get('failed') ?? 0,
  };
}

export async function bookingRefundState(bookingId: string) {
  const db = getDb();
  const [booking] = await db
    .select({ checkoutGroupId: bookings.checkoutGroupId })
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);
  if (!booking) return { canRequest: false, status: null as string | null };

  const paymentOwner = booking.checkoutGroupId
    ? or(eq(payments.bookingId, bookingId), eq(payments.checkoutGroupId, booking.checkoutGroupId))
    : eq(payments.bookingId, bookingId);
  const [payment] = await db
    .select({ id: payments.id })
    .from(payments)
    .where(and(paymentOwner, eq(payments.status, 'captured')))
    .limit(1);
  if (!payment) return { canRequest: false, status: null as string | null };
  const [refund] = await db
    .select({ status: refunds.status })
    .from(refunds)
    .where(and(eq(refunds.paymentId, payment.id), eq(refunds.bookingId, bookingId)))
    .orderBy(desc(refunds.createdAt))
    .limit(1);
  return {
    canRequest: !refund || refund.status === 'failed',
    status: refund?.status ?? null,
  };
}
