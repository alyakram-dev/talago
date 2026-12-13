'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';
import { createReview } from '@/lib/data/reviews';

export type ReviewFormState = { ok?: boolean; error?: string };

export async function submitReviewAction(
  _prev: ReviewFormState,
  formData: FormData,
): Promise<ReviewFormState> {
  const user = await getSession();
  if (!user) return { error: 'not_found' };

  const bookingId = String(formData.get('bookingId') ?? '');
  const locale = String(formData.get('locale') ?? user.locale ?? 'en');
  const rating = Number(formData.get('rating'));
  const title = String(formData.get('title') ?? '');
  const body = String(formData.get('body') ?? '');

  const result = await createReview({
    bookingId,
    customerId: user.id,
    customerName: user.fullName,
    customerEmail: user.email,
    locale,
    rating,
    title,
    body,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath(`/${locale}/account`);
  revalidatePath(`/${locale}/booking`);
  return { ok: true };
}
