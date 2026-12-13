'use server';

import { getDb, locales } from '@talago/db';
import { and, asc, eq, ne } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { translateProduct } from '@/lib/ai';
import { requireRole } from '@/lib/auth';

export type TranslateState = { ok?: string; error?: string };

export async function translateOptions() {
  const db = getDb();
  const rows = await db
    .select({ code: locales.code, englishName: locales.englishName })
    .from(locales)
    .where(and(eq(locales.isActive, true), ne(locales.code, 'en')))
    .orderBy(asc(locales.sortOrder), asc(locales.code));
  return rows;
}

export async function translateProductAction(
  _prev: TranslateState,
  formData: FormData,
): Promise<TranslateState> {
  const user = await requireRole('admin');
  const productId = String(formData.get('productId') ?? '');
  const locale = String(formData.get('locale') ?? '');
  if (!productId || !locale) return { error: 'Choose a product and a language.' };

  try {
    const result = await translateProduct({ productId, locale, actorId: user.id });
    revalidatePath('/admin/products');
    const cost = (result.costUsdMicros / 1_000_000).toFixed(3);
    return {
      ok: `Saved ${result.locale.toUpperCase()} translation “${result.title}” (${result.state}) · ${result.model} · $${cost}`,
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Translation failed.' };
  }
}
