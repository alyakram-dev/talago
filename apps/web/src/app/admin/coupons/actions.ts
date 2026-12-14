'use server';

import { coupons, getDb } from '@talago/db';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { normalizeCouponCode } from '@/lib/data/coupons';

export type CouponFormState = { error?: string; ok?: boolean };

function parseDate(value: string): Date | null {
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function createCouponAction(
  _prev: CouponFormState,
  formData: FormData,
): Promise<CouponFormState> {
  await requireRole('admin');

  const code = normalizeCouponCode(String(formData.get('code') ?? ''));
  if (code.length < 3) return { error: 'الكود لازم يكون 3 حروف على الأقل.' };

  const type = String(formData.get('type') ?? 'percent') === 'fixed' ? 'fixed' : 'percent';
  const scopeRaw = String(formData.get('scope') ?? 'all');
  const scope = scopeRaw === 'experiences' || scopeRaw === 'stays' ? scopeRaw : 'all';
  const rawValue = Number(formData.get('value') ?? 0);
  if (!Number.isFinite(rawValue) || rawValue <= 0) return { error: 'قيمة الخصم غير صالحة.' };

  const value =
    type === 'percent' ? Math.min(100, Math.round(rawValue)) : Math.round(rawValue * 100);
  const minSubtotalMinor = Math.max(0, Math.round(Number(formData.get('minSubtotal') ?? 0) * 100));
  const maxRaw = Number(formData.get('maxRedemptions') ?? 0);
  const maxRedemptions = Number.isFinite(maxRaw) && maxRaw > 0 ? Math.round(maxRaw) : null;
  const currency =
    String(formData.get('currency') ?? 'EUR')
      .slice(0, 3)
      .toUpperCase() || 'EUR';

  const db = getDb();
  const [existing] = await db
    .select({ id: coupons.id })
    .from(coupons)
    .where(eq(coupons.code, code))
    .limit(1);
  if (existing) return { error: 'الكود مستخدم بالفعل.' };

  await db.insert(coupons).values({
    code,
    description: String(formData.get('description') ?? '').trim() || null,
    type,
    value,
    currency,
    scope,
    minSubtotalMinor,
    maxRedemptions,
    validFrom: parseDate(String(formData.get('validFrom') ?? '')),
    validUntil: parseDate(String(formData.get('validUntil') ?? '')),
    isActive: true,
  });

  revalidatePath('/admin/coupons');
  return { ok: true };
}

export async function toggleCouponAction(formData: FormData): Promise<void> {
  await requireRole('admin');
  const id = String(formData.get('id') ?? '');
  const next = String(formData.get('next') ?? '') === 'on';
  if (!id) return;
  const db = getDb();
  await db.update(coupons).set({ isActive: next, updatedAt: new Date() }).where(eq(coupons.id, id));
  revalidatePath('/admin/coupons');
}
