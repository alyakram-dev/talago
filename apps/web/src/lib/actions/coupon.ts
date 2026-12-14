'use server';

import { evaluateCoupon } from '@/lib/data/coupons';

export type CouponPreviewState = {
  ok?: boolean;
  code?: string;
  discountMinor?: number;
  description?: string | null;
  error?: string;
};

/** معاينة كود الخصم قبل الدفع — الحساب النهائي يحدث على السيرفر عند إنشاء الحجز. */
export async function validateCouponAction(
  _prev: CouponPreviewState,
  formData: FormData,
): Promise<CouponPreviewState> {
  const code = String(formData.get('couponCode') ?? '').trim();
  if (!code) return { error: 'coupon_not_found' };

  const subtotalMinor = Number(formData.get('subtotalMinor') ?? 0);
  const currency = String(formData.get('currency') ?? 'EUR');
  const hasExperience = String(formData.get('hasExperience') ?? '') === '1';
  const hasStay = String(formData.get('hasStay') ?? '') === '1';

  const result = await evaluateCoupon({
    code,
    subtotalMinor: Number.isFinite(subtotalMinor) ? subtotalMinor : 0,
    currency,
    hasExperience,
    hasStay,
  });

  if (!result.ok) return { error: `coupon_${result.error}` };
  return {
    ok: true,
    code: result.code,
    discountMinor: result.discountMinor,
    description: result.description,
  };
}
