'use server';

import { getDb, supplierPayouts } from '@talago/db';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';

export type PayoutFormState = { error?: string; ok?: boolean };

const STATUSES = new Set(['pending', 'in_transit', 'paid', 'failed']);

export async function recordPayoutAction(
  _prev: PayoutFormState,
  formData: FormData,
): Promise<PayoutFormState> {
  await requireRole('admin');

  const supplierId = String(formData.get('supplierId') ?? '').trim();
  if (!supplierId) return { error: 'اختر المورّد.' };

  const amount = Number(formData.get('amount') ?? 0);
  if (!Number.isFinite(amount) || amount <= 0) return { error: 'المبلغ غير صالح.' };

  const statusRaw = String(formData.get('status') ?? 'paid');
  const status = STATUSES.has(statusRaw)
    ? (statusRaw as 'pending' | 'in_transit' | 'paid' | 'failed')
    : 'paid';
  const currency =
    String(formData.get('currency') ?? 'EUR')
      .slice(0, 3)
      .toUpperCase() || 'EUR';
  const periodStart = String(formData.get('periodStart') ?? '').trim() || null;
  const periodEnd = String(formData.get('periodEnd') ?? '').trim() || null;

  const db = getDb();
  await db.insert(supplierPayouts).values({
    supplierId,
    amountMinor: Math.round(amount * 100),
    currency,
    status,
    periodStart,
    periodEnd,
    paidAt: status === 'paid' ? new Date() : null,
  });

  revalidatePath('/admin/payouts');
  return { ok: true };
}
