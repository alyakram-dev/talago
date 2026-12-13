'use server';

import { headers } from 'next/headers';
import { routing } from '@/i18n/routing';
import { getSession } from '@/lib/auth';
import { createBooking } from '@/lib/data/booking';

export type CheckoutState = { error?: string; redirectTo?: string };

function field(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '').trim();
}

/**
 * إنشاء الحجز من صفحة الدفع.
 * يرجّع redirectTo (داخلي أو بوابة دفع خارجية) ليتولى العميل الانتقال.
 */
export async function submitBookingAction(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const productId = field(formData, 'productId');
  const optionId = field(formData, 'optionId');
  const slotId = field(formData, 'slotId');
  const localeRaw = field(formData, 'locale');
  const locale = (routing.locales as readonly string[]).includes(localeRaw) ? localeRaw : 'en';

  if (!productId || !optionId || !slotId) {
    return { error: 'invalid_option' };
  }

  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || `${proto}://${host}`;
  const session = await getSession();

  const result = await createBooking(
    {
      productId,
      optionId,
      slotId,
      adults: Number(field(formData, 'adults') || 1),
      children: Number(field(formData, 'children') || 0),
      customerName: field(formData, 'customerName'),
      customerEmail: field(formData, 'customerEmail'),
      customerPhone: field(formData, 'customerPhone') || undefined,
      specialRequests: field(formData, 'specialRequests') || undefined,
      locale,
      idempotencyKey: field(formData, 'idempotencyKey') || crypto.randomUUID(),
    },
    {
      siteUrl,
      sessionId: field(formData, 'sessionId') || undefined,
      customerId: session?.role === 'customer' ? session.id : undefined,
    },
  );

  if (!result.ok) return { error: result.error };

  return { redirectTo: result.redirectUrl ?? `/${locale}/booking/${result.reference}` };
}
