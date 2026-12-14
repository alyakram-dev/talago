import 'server-only';
import { couponRedemptions, coupons, getDb } from '@talago/db';
import { desc, eq, sql } from 'drizzle-orm';

export type CouponErrorCode =
  | 'not_found'
  | 'inactive'
  | 'expired'
  | 'not_started'
  | 'min_subtotal'
  | 'used_up'
  | 'scope'
  | 'currency';

export type CouponEvaluation =
  | {
      ok: true;
      couponId: string;
      code: string;
      description: string | null;
      discountMinor: number;
    }
  | { ok: false; error: CouponErrorCode };

export function normalizeCouponCode(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, '');
}

/**
 * يقيّم كود الخصم على سلة: النطاق، الصلاحية، الحد الأدنى، وعدد مرات الاستخدام.
 * لا يعدّل أي شيء — التعديل يحدث داخل الـ transaction عند الدفع.
 */
export async function evaluateCoupon(input: {
  code: string;
  subtotalMinor: number;
  currency: string;
  hasExperience: boolean;
  hasStay: boolean;
}): Promise<CouponEvaluation> {
  const code = normalizeCouponCode(input.code);
  if (!code) return { ok: false, error: 'not_found' };

  const db = getDb();
  const [row] = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
  if (!row) return { ok: false, error: 'not_found' };
  if (!row.isActive) return { ok: false, error: 'inactive' };

  const now = new Date();
  if (row.validFrom && row.validFrom > now) return { ok: false, error: 'not_started' };
  if (row.validUntil && row.validUntil < now) return { ok: false, error: 'expired' };
  if (row.maxRedemptions !== null && row.redemptionsCount >= row.maxRedemptions) {
    return { ok: false, error: 'used_up' };
  }
  if (row.minSubtotalMinor > 0 && input.subtotalMinor < row.minSubtotalMinor) {
    return { ok: false, error: 'min_subtotal' };
  }
  if (row.scope === 'experiences' && !input.hasExperience) return { ok: false, error: 'scope' };
  if (row.scope === 'stays' && !input.hasStay) return { ok: false, error: 'scope' };
  if (row.type === 'fixed' && row.currency !== input.currency) {
    return { ok: false, error: 'currency' };
  }

  const discountMinor =
    row.type === 'percent'
      ? Math.round((input.subtotalMinor * Math.min(100, Math.max(0, row.value))) / 100)
      : Math.min(input.subtotalMinor, Math.max(0, row.value));

  return {
    ok: true,
    couponId: row.id,
    code: row.code,
    description: row.description,
    discountMinor: Math.max(0, Math.min(discountMinor, input.subtotalMinor)),
  };
}

/** يوزّع خصم السلة على الحجوزات بالتناسب، والباقي يتحمّله آخر حجز. */
export function distributeDiscount(totals: number[], discountMinor: number): number[] {
  const subtotal = totals.reduce((sum, value) => sum + value, 0);
  if (subtotal <= 0 || discountMinor <= 0) return totals.map(() => 0);
  const applied = Math.min(discountMinor, subtotal);
  const shares = totals.map((value) => Math.min(value, Math.round((applied * value) / subtotal)));
  const assigned = shares.reduce((sum, value) => sum + value, 0);
  const remainder = applied - assigned;
  if (remainder !== 0 && shares.length > 0) {
    const lastIndex = shares.length - 1;
    shares[lastIndex] = Math.min(totals[lastIndex]!, shares[lastIndex]! + remainder);
  }
  return shares;
}

export async function recordCouponRedemption(input: {
  couponId: string;
  checkoutGroupId: string;
  code: string;
  customerEmail: string;
  amountMinor: number;
  currency: string;
}): Promise<void> {
  const db = getDb();
  await db.insert(couponRedemptions).values({
    couponId: input.couponId,
    checkoutGroupId: input.checkoutGroupId,
    codeSnapshot: input.code,
    customerEmail: input.customerEmail,
    amountMinor: input.amountMinor,
    currency: input.currency,
  });
}

export type CouponRow = {
  id: string;
  code: string;
  description: string | null;
  type: 'percent' | 'fixed';
  value: number;
  currency: string;
  scope: 'all' | 'experiences' | 'stays';
  minSubtotalMinor: number;
  maxRedemptions: number | null;
  redemptionsCount: number;
  validFrom: Date | null;
  validUntil: Date | null;
  isActive: boolean;
  createdAt: Date;
  discountUsedMinor: number;
};

export async function listCoupons(): Promise<CouponRow[]> {
  const db = getDb();
  return db
    .select({
      id: coupons.id,
      code: coupons.code,
      description: coupons.description,
      type: coupons.type,
      value: coupons.value,
      currency: coupons.currency,
      scope: coupons.scope,
      minSubtotalMinor: coupons.minSubtotalMinor,
      maxRedemptions: coupons.maxRedemptions,
      redemptionsCount: coupons.redemptionsCount,
      validFrom: coupons.validFrom,
      validUntil: coupons.validUntil,
      isActive: coupons.isActive,
      createdAt: coupons.createdAt,
      discountUsedMinor: sql<number>`coalesce(sum(${couponRedemptions.amountMinor}), 0)`,
    })
    .from(coupons)
    .leftJoin(couponRedemptions, eq(couponRedemptions.couponId, coupons.id))
    .groupBy(coupons.id)
    .orderBy(desc(coupons.createdAt));
}
