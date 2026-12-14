'use server';

import { revalidatePath } from 'next/cache';
import { routing } from '@/i18n/routing';
import { getSession } from '@/lib/auth';
import { requestCancellation } from '@/lib/data/refunds';

export type CancelRequestState = {
  ok?: boolean;
  refundableMinor?: number;
  freeWindow?: boolean;
  error?: string;
};

export async function requestCancellationAction(
  _prev: CancelRequestState,
  formData: FormData,
): Promise<CancelRequestState> {
  const session = await getSession();
  if (!session) return { error: 'not_allowed' };

  const reference = String(formData.get('reference') ?? '').trim();
  const reason = String(formData.get('reason') ?? '').trim();
  const localeRaw = String(formData.get('locale') ?? 'en');
  const locale = (routing.locales as readonly string[]).includes(localeRaw) ? localeRaw : 'en';

  if (!reference || reason.length < 5) return { error: 'invalid_input' };

  const result = await requestCancellation({
    reference,
    customerId: session.id,
    email: session.email,
    reason,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath(`/${locale}/booking/${reference.toUpperCase()}`);
  revalidatePath(`/${locale}/account`);
  revalidatePath('/admin/refunds');
  return { ok: true, refundableMinor: result.refundableMinor, freeWindow: result.freeWindow };
}
