'use server';

import { getDb, reviews } from '@talago/db';
import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { requireSupplier } from '@/lib/data/supplier';

export async function supplierReplyToReviewAction(formData: FormData): Promise<void> {
  const { supplierId } = await requireSupplier();
  const id = String(formData.get('id') ?? '');
  const reply = String(formData.get('reply') ?? '')
    .trim()
    .slice(0, 2000);
  if (!id || !reply) return;

  const db = getDb();
  await db
    .update(reviews)
    .set({ supplierReply: reply, supplierRepliedAt: new Date() })
    .where(and(eq(reviews.id, id), eq(reviews.supplierId, supplierId)));

  revalidatePath('/supplier/reviews');
  revalidatePath('/admin/reviews');
}
