'use server';

import { aiProviders, getDb, locales } from '@talago/db';
import { asc, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { encryptSecret, isEncryptionConfigured } from '@/lib/crypto';

export type ActionState = { error?: string; ok?: string };

export async function toggleLocaleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole('admin');
  const code = String(formData.get('code') ?? '');
  if (!code) return { error: 'كود اللغة مفقود.' };

  const db = getDb();
  const [row] = await db.select().from(locales).where(eq(locales.code, code)).limit(1);
  if (!row) return { error: 'اللغة غير موجودة.' };
  if (row.isDefault && row.isActive) {
    return { error: 'لا يمكن تعطيل اللغة الافتراضية. عيّن لغة افتراضية أخرى أولًا.' };
  }

  await db.update(locales).set({ isActive: !row.isActive }).where(eq(locales.code, code));
  revalidatePath('/admin/languages');
  return { ok: `${row.englishName} ${row.isActive ? 'disabled' : 'enabled'}.` };
}

export async function setDefaultLocaleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole('admin');
  const code = String(formData.get('code') ?? '');
  if (!code) return { error: 'كود اللغة مفقود.' };

  const db = getDb();
  const all = await db.select({ code: locales.code }).from(locales).orderBy(asc(locales.code));
  if (!all.some((l) => l.code === code)) return { error: 'اللغة غير موجودة.' };

  for (const locale of all) {
    await db
      .update(locales)
      .set({ isDefault: locale.code === code, isActive: locale.code === code ? true : undefined })
      .where(eq(locales.code, locale.code));
  }
  revalidatePath('/admin/languages');
  return { ok: `Default locale set to ${code}.` };
}

export async function addAiProviderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole('admin');

  const key = String(formData.get('key') ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '');
  const label = String(formData.get('label') ?? '').trim();
  const apiKey = String(formData.get('apiKey') ?? '').trim();
  const defaultModel = String(formData.get('defaultModel') ?? '').trim() || null;
  const baseUrl = String(formData.get('baseUrl') ?? '').trim() || null;
  const budget = Number(formData.get('monthlyBudgetUsd') ?? 20);

  if (!key || !label) return { error: 'اسم المزوّد ومفتاحه المختصر مطلوبان.' };
  if (!isEncryptionConfigured()) {
    return {
      error:
        'APP_SECRET غير مضبوط. أضف APP_SECRET (32 حرفًا على الأقل) في متغيرات البيئة قبل حفظ مفاتيح الـ AI.',
    };
  }

  const db = getDb();
  const [existing] = await db
    .select({ id: aiProviders.id })
    .from(aiProviders)
    .where(eq(aiProviders.key, key))
    .limit(1);

  const values = {
    label,
    defaultModel,
    baseUrl,
    monthlyBudgetUsd: Number.isFinite(budget) ? Math.max(0, Math.round(budget)) : 20,
    updatedAt: new Date(),
    ...(apiKey
      ? {
          apiKeyEncrypted: encryptSecret(apiKey),
          keyLast4: apiKey.slice(-4),
        }
      : {}),
  };

  if (existing) {
    await db.update(aiProviders).set(values).where(eq(aiProviders.key, key));
    revalidatePath('/admin/languages');
    return { ok: `${label} updated.` };
  }

  await db.insert(aiProviders).values({
    key,
    ...values,
    purposes: ['translation', 'content', 'seo'],
    isActive: true,
    priority: 100,
  });
  revalidatePath('/admin/languages');
  return { ok: `${label} added.` };
}

export async function toggleAiProviderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole('admin');
  const id = String(formData.get('id') ?? '');
  if (!id) return { error: 'معرّف المزوّد مفقود.' };

  const db = getDb();
  const [row] = await db.select().from(aiProviders).where(eq(aiProviders.id, id)).limit(1);
  if (!row) return { error: 'المزوّد غير موجود.' };

  await db
    .update(aiProviders)
    .set({ isActive: !row.isActive, updatedAt: new Date() })
    .where(eq(aiProviders.id, id));
  revalidatePath('/admin/languages');
  return { ok: `${row.label} ${row.isActive ? 'disabled' : 'enabled'}.` };
}
