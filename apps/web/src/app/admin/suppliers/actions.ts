'use server';

import { randomUUID } from 'node:crypto';
import { getDb, suppliers } from '@talago/db';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';

export type SupplierFormState = { error?: string; ok?: boolean };

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);
}

export async function createSupplierAction(
  _prev: SupplierFormState,
  formData: FormData,
): Promise<SupplierFormState> {
  await requireRole('admin');

  const name = String(formData.get('name') ?? '').trim();
  if (!name) return { error: 'اسم المورّد مطلوب.' };

  const email = String(formData.get('email') ?? '').trim() || null;
  if (email && !email.includes('@')) return { error: 'البريد الإلكتروني غير صالح.' };

  const type = String(formData.get('type') ?? 'direct');
  const allowedTypes = new Set(['own', 'direct', 'api_feed']);
  const commissionPercent = Number(formData.get('commissionPercent') ?? 15);
  const payoutDelay = Number(formData.get('payoutDelayDays') ?? 7);

  const db = getDb();
  const baseSlug = slugify(name) || `supplier-${randomUUID().slice(0, 8)}`;
  let slug = baseSlug;
  for (let i = 1; i < 50; i++) {
    const [exists] = await db
      .select({ id: suppliers.id })
      .from(suppliers)
      .where(eq(suppliers.slug, slug))
      .limit(1);
    if (!exists) break;
    slug = `${baseSlug}-${i + 1}`;
  }

  await db.insert(suppliers).values({
    name,
    slug,
    type: allowedTypes.has(type) ? (type as 'own' | 'direct' | 'api_feed') : 'direct',
    status: 'pending',
    email,
    phone: String(formData.get('phone') ?? '').trim() || null,
    countryCode: String(formData.get('countryCode') ?? 'EG')
      .slice(0, 2)
      .toUpperCase(),
    currency: String(formData.get('currency') ?? 'EUR')
      .slice(0, 3)
      .toUpperCase(),
    commissionBps: Math.min(6000, Math.max(0, Math.round(commissionPercent * 100))),
    payoutDelayDays: Math.min(90, Math.max(0, Math.round(payoutDelay))),
  });

  revalidatePath('/admin/suppliers');
  return { ok: true };
}
