import { pgEnum } from 'drizzle-orm/pg-core';

/** من يملك الحساب */
export const userRoleEnum = pgEnum('user_role', ['customer', 'supplier', 'admin']);

/** مصدر المخزون: منتج خاص بنا، مورّد متعاقد، أو تغذية API */
export const supplierTypeEnum = pgEnum('supplier_type', ['own', 'direct', 'api_feed']);

export const supplierStatusEnum = pgEnum('supplier_status', [
  'pending',
  'active',
  'suspended',
  'archived',
]);

/** نوع المنتج — البداية: تجارب وإقامة */
export const productTypeEnum = pgEnum('product_type', ['experience', 'stay', 'transfer']);

export const productStatusEnum = pgEnum('product_status', [
  'draft',
  'pending_review',
  'published',
  'archived',
]);

export const destinationStatusEnum = pgEnum('destination_status', ['active', 'hidden']);

/** حالة الترجمة: آلية / مراجَعة / منشورة */
export const translationStateEnum = pgEnum('translation_state', [
  'missing',
  'machine',
  'reviewed',
  'published',
]);

export const bookingStatusEnum = pgEnum('booking_status', [
  'pending',
  'confirmed',
  'fulfilled',
  'cancelled_by_customer',
  'cancelled_by_supplier',
  'expired',
  'no_show',
]);

export const checkoutStatusEnum = pgEnum('checkout_status', [
  'pending',
  'requires_action',
  'paid',
  'failed',
  'cancelled',
]);

export const couponTypeEnum = pgEnum('coupon_type', ['percent', 'fixed']);

export const couponScopeEnum = pgEnum('coupon_scope', ['all', 'experiences', 'stays']);

export const paymentStatusEnum = pgEnum('payment_status', [
  'created',
  'requires_action',
  'authorized',
  'captured',
  'failed',
  'refunded',
  'partially_refunded',
]);

export const paymentProviderEnum = pgEnum('payment_provider', ['tap', 'paymob', 'mock']);

export const refundStatusEnum = pgEnum('refund_status', [
  'requested',
  'processing',
  'succeeded',
  'failed',
]);

export const payoutStatusEnum = pgEnum('payout_status', [
  'pending',
  'in_transit',
  'paid',
  'failed',
]);

export const reviewStatusEnum = pgEnum('review_status', ['pending', 'published', 'rejected']);

/** فئة السعر */
export const audienceEnum = pgEnum('audience', ['adult', 'child', 'infant', 'group']);

export const ledgerAccountEnum = pgEnum('ledger_account', [
  'customer_receivable',
  'gateway_clearing',
  'platform_revenue',
  'supplier_payable',
  'tax_payable',
  'refund_clearing',
  'fx_gain_loss',
]);

export const aiPurposeEnum = pgEnum('ai_purpose', [
  'translation',
  'content_generation',
  'seo',
  'image_alt',
  'support_reply',
  'other',
]);
