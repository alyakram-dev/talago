import 'server-only';
import { bookings, getDb, payments, refunds } from '@talago/db';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';

export type MonthlyFinanceRow = {
  month: string;
  currency: string;
  paidBookings: number;
  grossMinor: number;
  discountMinor: number;
  commissionMinor: number;
  supplierMinor: number;
  taxMinor: number;
  refundsMinor: number;
  netPlatformMinor: number;
};

/**
 * تقرير مالي شهري:
 * - إجمالي المحصّل (gross) والحجوزات المدفوعة.
 * - الخصومات، العمولة (إيراد المنصة)، مستحقات الموردين، الضرائب.
 * - الاسترداد الناجح لكل شهر تقع فيه حجوزات الدفعة.
 * - صافي المنصة = العمولة − الاسترداد.
 */
export async function monthlyFinancials(): Promise<MonthlyFinanceRow[]> {
  const db = getDb();
  const paid = inArray(bookings.status, ['confirmed', 'fulfilled']);

  const bookingRows = await db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${bookings.createdAt}), 'YYYY-MM')`,
      currency: bookings.currency,
      paidBookings: sql<number>`count(*)`,
      gross: sql<number>`coalesce(sum(${bookings.totalMinor}), 0)`,
      discount: sql<number>`coalesce(sum(${bookings.discountMinor}), 0)`,
      commission: sql<number>`coalesce(sum(${bookings.commissionMinor}), 0)`,
      supplier: sql<number>`coalesce(sum(${bookings.supplierAmountMinor}), 0)`,
      tax: sql<number>`coalesce(sum(${bookings.taxMinor}), 0)`,
    })
    .from(bookings)
    .where(paid)
    .groupBy(sql`date_trunc('month', ${bookings.createdAt})`, bookings.currency)
    .orderBy(asc(sql`date_trunc('month', ${bookings.createdAt})`));

  const refundRows = await db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${bookings.createdAt}), 'YYYY-MM')`,
      currency: bookings.currency,
      refunded: sql<number>`coalesce(sum(${refunds.amountMinor}), 0)`,
    })
    .from(refunds)
    .innerJoin(payments, eq(payments.id, refunds.paymentId))
    .innerJoin(bookings, eq(bookings.id, payments.bookingId))
    .where(and(eq(refunds.status, 'succeeded'), paid))
    .groupBy(sql`date_trunc('month', ${bookings.createdAt})`, bookings.currency);

  return bookingRows.map((row) => {
    const refunded = refundRows.find(
      (refund) => refund.month === row.month && refund.currency === row.currency,
    );
    const commissionMinor = Number(row.commission);
    const refundsMinor = Number(refunded?.refunded ?? 0);
    return {
      month: row.month,
      currency: row.currency,
      paidBookings: Number(row.paidBookings),
      grossMinor: Number(row.gross),
      discountMinor: Number(row.discount),
      commissionMinor,
      supplierMinor: Number(row.supplier),
      taxMinor: Number(row.tax),
      refundsMinor,
      netPlatformMinor: commissionMinor - refundsMinor,
    };
  });
}
