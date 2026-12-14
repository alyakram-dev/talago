import 'server-only';
import { bookings, getDb, supplierPayouts, suppliers } from '@talago/db';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';

export type SupplierPayoutRow = {
  supplierId: string;
  name: string;
  currency: string;
  payoutDelayDays: number;
  earnedMinor: number;
  dueMinor: number;
  paidOutMinor: number;
  balanceMinor: number;
};

/**
 * ملخص المستحقات لكل مورّد:
 * - earned: كل حجز مكتمل (fulfilled).
 * - due: المكتمل الذي انتهت مدة الصرف الخاصة بالمورّد.
 * - paidOut: الدفعات المسجلة (pending/in_transit/paid).
 * - balance: earned − paidOut.
 */
export async function payoutSummary(): Promise<SupplierPayoutRow[]> {
  const db = getDb();

  const supplierRows = await db
    .select({
      id: suppliers.id,
      name: suppliers.name,
      currency: suppliers.currency,
      payoutDelayDays: suppliers.payoutDelayDays,
    })
    .from(suppliers)
    .orderBy(suppliers.name);

  const earnedRows = await db
    .select({
      supplierId: bookings.supplierId,
      currency: bookings.currency,
      earned: sql<number>`coalesce(sum(${bookings.supplierAmountMinor}), 0)`,
      due: sql<number>`coalesce(sum(${bookings.supplierAmountMinor}) filter (
        where ${bookings.fulfilledAt} is not null
          and ${bookings.fulfilledAt} <= now() - (${suppliers.payoutDelayDays} * interval '1 day')
      ), 0)`,
    })
    .from(bookings)
    .innerJoin(suppliers, eq(suppliers.id, bookings.supplierId))
    .where(and(eq(bookings.status, 'fulfilled'), eq(suppliers.status, 'active')))
    .groupBy(bookings.supplierId, bookings.currency, suppliers.payoutDelayDays);

  const payoutRows = await db
    .select({
      supplierId: supplierPayouts.supplierId,
      currency: supplierPayouts.currency,
      paid: sql<number>`coalesce(sum(${supplierPayouts.amountMinor}), 0)`,
    })
    .from(supplierPayouts)
    .where(inArray(supplierPayouts.status, ['pending', 'in_transit', 'paid']))
    .groupBy(supplierPayouts.supplierId, supplierPayouts.currency);

  const rows = new Map<string, SupplierPayoutRow>();

  for (const supplier of supplierRows) {
    for (const earned of earnedRows.filter((row) => row.supplierId === supplier.id)) {
      const key = `${supplier.id}:${earned.currency}`;
      rows.set(key, {
        supplierId: supplier.id,
        name: supplier.name,
        currency: earned.currency,
        payoutDelayDays: supplier.payoutDelayDays,
        earnedMinor: Number(earned.earned ?? 0),
        dueMinor: Number(earned.due ?? 0),
        paidOutMinor: 0,
        balanceMinor: Number(earned.earned ?? 0),
      });
    }
  }

  for (const paid of payoutRows) {
    const supplier = supplierRows.find((row) => row.id === paid.supplierId);
    if (!supplier) continue;
    const key = `${paid.supplierId}:${paid.currency}`;
    const existing = rows.get(key);
    const paidOutMinor = Number(paid.paid ?? 0);
    if (existing) {
      existing.paidOutMinor = paidOutMinor;
      existing.balanceMinor = existing.earnedMinor - paidOutMinor;
    } else {
      rows.set(key, {
        supplierId: supplier.id,
        name: supplier.name,
        currency: paid.currency,
        payoutDelayDays: supplier.payoutDelayDays,
        earnedMinor: 0,
        dueMinor: 0,
        paidOutMinor,
        balanceMinor: -paidOutMinor,
      });
    }
  }

  return [...rows.values()]
    .filter((row) => row.earnedMinor > 0 || row.paidOutMinor > 0)
    .sort((a, b) => b.balanceMinor - a.balanceMinor);
}

export type PayoutRecord = {
  id: string;
  supplierName: string;
  amountMinor: number;
  currency: string;
  status: 'pending' | 'in_transit' | 'paid' | 'failed';
  periodStart: string | null;
  periodEnd: string | null;
  paidAt: Date | null;
  createdAt: Date;
};

export async function recentPayouts(): Promise<PayoutRecord[]> {
  const db = getDb();
  return db
    .select({
      id: supplierPayouts.id,
      supplierName: suppliers.name,
      amountMinor: supplierPayouts.amountMinor,
      currency: supplierPayouts.currency,
      status: supplierPayouts.status,
      periodStart: supplierPayouts.periodStart,
      periodEnd: supplierPayouts.periodEnd,
      paidAt: supplierPayouts.paidAt,
      createdAt: supplierPayouts.createdAt,
    })
    .from(supplierPayouts)
    .innerJoin(suppliers, eq(suppliers.id, supplierPayouts.supplierId))
    .orderBy(desc(supplierPayouts.createdAt))
    .limit(20);
}
