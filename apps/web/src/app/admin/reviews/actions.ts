'use server';

import { getDb, reviews } from '@talago/db';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { recomputeProductRating } from '@/lib/data/reviews';

type ModerationStatus = 'published' | 'rejected' | 'pending';

async function loadReview(id: string) {
  const db = getDb();
  const [review] = await db
    .select({ id: reviews.id, productId: reviews.productId, bookingId: reviews.bookingId })
    .from(reviews)
    .where(eq(reviews.id, id))
    .limit(1);
  return review ?? null;
}

async function setStatus(id: string, status: ModerationStatus) {
  await requireRole('admin');
  const review = await loadReview(id);
  if (!review) return;

  const db = getDb();
  await db.update(reviews).set({ status }).where(eq(reviews.id, review.id));
  await recomputeProductRating(review.productId);
  revalidatePath('/admin/reviews');
  revalidatePath('/admin');
}

export async function publishReviewAction(formData: FormData): Promise<void> {
  await setStatus(String(formData.get('id') ?? ''), 'published');
}

export async function rejectReviewAction(formData: FormData): Promise<void> {
  await setStatus(String(formData.get('id') ?? ''), 'rejected');
}

export async function replyToReviewAction(formData: FormData): Promise<void> {
  await requireRole('admin');
  const id = String(formData.get('id') ?? '');
  const reply = String(formData.get('reply') ?? '')
    .trim()
    .slice(0, 2000);
  if (!id || !reply) return;

  const db = getDb();
  await db
    .update(reviews)
    .set({ supplierReply: reply, supplierRepliedAt: new Date() })
    .where(eq(reviews.id, id));

  revalidatePath('/admin/reviews');
}
