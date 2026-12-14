import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { profiles } from './auth.js';
import { bookings, checkoutGroups } from './booking.js';
import { couponScopeEnum, couponTypeEnum } from './enums.js';

/**
 * أكواد الخصم.
 * النوع percent = نسبة من المجموع، fixed = مبلغ ثابت بالعملة المحددة.
 * تُطبَّق على السلة كاملة (checkout group) ويُوزَّع الخصم على الحجوزات بالتناسب.
 */
export const coupons = pgTable(
  'coupons',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull(),
    description: text('description'),
    type: couponTypeEnum('type').notNull().default('percent'),
    /** percent: 0..100 — fixed: بالأصغر وحدة */
    value: integer('value').notNull(),
    currency: text('currency').notNull().default('EUR'),
    scope: couponScopeEnum('scope').notNull().default('all'),
    minSubtotalMinor: integer('min_subtotal_minor').notNull().default(0),
    maxRedemptions: integer('max_redemptions'),
    redemptionsCount: integer('redemptions_count').notNull().default(0),
    validFrom: timestamp('valid_from', { withTimezone: true }),
    validUntil: timestamp('valid_until', { withTimezone: true }),
    isActive: boolean('is_active').notNull().default(true),
    createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('coupons_code_uq').on(t.code), index('coupons_active_idx').on(t.isActive)],
);

/** سجل استخدام الأكواد — لمنع الاستغلال وتقارير الخصومات */
export const couponRedemptions = pgTable(
  'coupon_redemptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    couponId: uuid('coupon_id')
      .notNull()
      .references(() => coupons.id, { onDelete: 'cascade' }),
    checkoutGroupId: uuid('checkout_group_id').references(() => checkoutGroups.id, {
      onDelete: 'set null',
    }),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
    codeSnapshot: text('code_snapshot').notNull(),
    customerEmail: text('customer_email').notNull(),
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('coupon_redemptions_coupon_idx').on(t.couponId),
    index('coupon_redemptions_email_idx').on(t.customerEmail),
  ],
);

export const couponsRelations = relations(coupons, ({ many }) => ({
  redemptions: many(couponRedemptions),
}));

export const couponRedemptionsRelations = relations(couponRedemptions, ({ one }) => ({
  coupon: one(coupons, {
    fields: [couponRedemptions.couponId],
    references: [coupons.id],
  }),
}));
