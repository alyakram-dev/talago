'use server';

import { headers } from 'next/headers';
import { routing } from '@/i18n/routing';
import { getSession } from '@/lib/auth';
import type { CartQuoteInput } from '@/lib/data/cart';
import { createCartCheckout } from '@/lib/data/cart';
import { evaluateCoupon } from '@/lib/data/coupons';

export type CartCheckoutState = {
  error?: string;
  redirectTo?: string;
  coupon?: { code: string; discountMinor: number; description: string | null };
};

function field(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '').trim();
}

function parseItems(raw: string): CartQuoteInput[] | null {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 10) return null;
    return parsed
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({
        type: item.type === 'stay' ? ('stay' as const) : ('experience' as const),
        productSlug: String(item.productSlug ?? ''),
        optionId: String(item.optionId ?? ''),
        slotId: item.slotId ? String(item.slotId) : null,
        checkIn: item.checkIn ? String(item.checkIn) : null,
        checkOut: item.checkOut ? String(item.checkOut) : null,
        adults: Math.max(1, Math.min(50, Number(item.adults) || 1)),
        children: Math.max(0, Math.min(50, Number(item.children) || 0)),
      }));
  } catch {
    return null;
  }
}

/**
 * إتمام سلة كاملة في دفعة واحدة.
 * الأسعار تُحسب على السيرفر، والمتصفح يرسل فقط اختيارات العميل.
 */
export async function submitCartCheckoutAction(
  _prev: CartCheckoutState,
  formData: FormData,
): Promise<CartCheckoutState> {
  const items = parseItems(field(formData, 'items'));
  if (!items) return { error: 'empty_cart' };

  const intent = field(formData, 'intent');
  if (intent === 'coupon') {
    const subtotalMinor = Number(field(formData, 'subtotalMinor'));
    const evaluation = await evaluateCoupon({
      code: field(formData, 'couponInput') || field(formData, 'couponCode'),
      subtotalMinor: Number.isFinite(subtotalMinor) ? subtotalMinor : 0,
      currency: field(formData, 'currency') || 'EUR',
      hasExperience: items.some((item) => item.type === 'experience'),
      hasStay: items.some((item) => item.type === 'stay'),
    });
    if (!evaluation.ok) return { error: `coupon_${evaluation.error}` };
    return {
      coupon: {
        code: evaluation.code,
        discountMinor: evaluation.discountMinor,
        description: evaluation.description,
      },
    };
  }

  const localeRaw = field(formData, 'locale');
  const locale = (routing.locales as readonly string[]).includes(localeRaw) ? localeRaw : 'en';
  const idempotencyKey = field(formData, 'idempotencyKey');
  const expectedTotal = Number(field(formData, 'expectedTotalMinor'));

  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || `${proto}://${host}`;

  const session = await getSession();

  const result = await createCartCheckout(
    {
      locale,
      customerName: field(formData, 'customerName') || session?.fullName || '',
      customerEmail: field(formData, 'customerEmail') || session?.email || '',
      customerPhone: field(formData, 'customerPhone') || undefined,
      specialRequests: field(formData, 'specialRequests') || undefined,
      idempotencyKey,
      expectedTotalMinor: Number.isFinite(expectedTotal) ? expectedTotal : undefined,
      couponCode: field(formData, 'couponCode') || undefined,
      items,
    },
    {
      siteUrl,
      sessionId: field(formData, 'sessionId') || idempotencyKey,
      customerId: session?.id,
    },
  );

  if (!result.ok) return { error: result.error };
  if (result.redirectUrl) return { redirectTo: result.redirectUrl };
  return { redirectTo: `/${locale}/booking/group/${result.reference}` };
}
