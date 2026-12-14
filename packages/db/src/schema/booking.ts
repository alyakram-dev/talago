import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { profiles } from './auth.js';
import { destinations, productOptions, products, suppliers } from './catalog.js';
import {
  bookingStatusEnum,
  checkoutStatusEnum,
  paymentProviderEnum,
  paymentStatusEnum,
  payoutStatusEnum,
  refundStatusEnum,
  reviewStatusEnum,
} from './enums.js';

/**
 * الحجز — قلب المشروع. كل الأسعار/السياسات تتحفظ كـ snapshot هنا،
 * عشان تغيير المورّد لسعره بكرة مايأثرش على حجز النهاردة.
 */
export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** كود بشري قصير للعميل: TAL-7K3M9Q */
    reference: text('reference').notNull(),
    /** مفتاح منع التكرار القادم من المتصفح */
    idempotencyKey: text('idempotency_key'),
    customerId: uuid('customer_id').references(() => profiles.id, { onDelete: 'set null' }),
    /** للحجز كضيف قبل إنشاء الحساب */
    customerEmail: text('customer_email').notNull(),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone'),
    locale: text('locale').notNull().default('en'),
    status: bookingStatusEnum('status').notNull().default('pending'),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'restrict' }),
    optionId: uuid('option_id')
      .notNull()
      .references(() => productOptions.id, { onDelete: 'restrict' }),
    destinationId: uuid('destination_id')
      .notNull()
      .references(() => destinations.id, { onDelete: 'restrict' }),
    supplierId: uuid('supplier_id')
      .notNull()
      .references(() => suppliers.id, { onDelete: 'restrict' }),
    /** مجموعة السلة إن حُجز أكثر من عنصر في دفعة واحدة */
    checkoutGroupId: uuid('checkout_group_id').references(() => checkoutGroups.id, {
      onDelete: 'set null',
    }),
    slotId: uuid('slot_id'), // قد تكون إقامة بدون موعد محدد
    serviceDate: text('service_date').notNull(), // YYYY-MM-DD
    /** للإقامة: تاريخ المغادرة وعدد الليالي */
    serviceEndDate: text('service_end_date'),
    nights: integer('nights'),
    startTime: text('start_time'),
    /** snapshot الأسعار والبيانات وقت الحجز */
    productTitleSnapshot: text('product_title_snapshot').notNull(),
    optionNameSnapshot: text('option_name_snapshot').notNull(),
    currency: text('currency').notNull(),
    /** إجمالي ما دفعه العميل */
    totalMinor: integer('total_minor').notNull(),
    /** عمولتنا */
    commissionMinor: integer('commission_minor').notNull().default(0),
    /** مستحقات المورّد */
    supplierAmountMinor: integer('supplier_amount_minor').notNull().default(0),
    /** الضريبة إن وُجدت */
    taxMinor: integer('tax_minor').notNull().default(0),
    /** الخصم المنسوب لهذا الحجز من كود السلة */
    discountMinor: integer('discount_minor').notNull().default(0),
    couponCode: text('coupon_code'),
    /** سعر الصرف المثبّت وقت الحجز */
    fxRateUsed: numeric('fx_rate_used', { precision: 18, scale: 8 }),
    fxBaseCurrency: text('fx_base_currency'),
    /** سياسة الإلغاء كما كانت وقت الحجز */
    cancellationPolicy: jsonb('cancellation_policy').$type<{
      freeUntil: string | null;
      penaltyPercentAfter: number;
      notes?: string;
    }>(),
    participants: jsonb('participants')
      .$type<Array<{ audience: string; quantity: number; unitPriceMinor: number }>>()
      .notNull()
      .default([]),
    specialRequests: text('special_requests'),
    supplierBookingRef: text('supplier_booking_ref'),
    supplierPayload: jsonb('supplier_payload').$type<Record<string, unknown>>(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    cancellationReason: text('cancellation_reason'),
    fulfilledAt: timestamp('fulfilled_at', { withTimezone: true }),
    voucherCode: text('voucher_code'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('bookings_reference_uq').on(t.reference),
    uniqueIndex('bookings_idempotency_uq').on(t.idempotencyKey),
    index('bookings_status_idx').on(t.status),
    index('bookings_customer_idx').on(t.customerId),
    index('bookings_supplier_idx').on(t.supplierId),
    index('bookings_created_idx').on(t.createdAt),
    index('bookings_service_date_idx').on(t.serviceDate),
  ],
);

/** مجموعة سلة: دفعة واحدة تغطي حجز أكثر من تجربة/إقامة */
export const checkoutGroups = pgTable(
  'checkout_groups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reference: text('reference').notNull(),
    customerId: uuid('customer_id').references(() => profiles.id, { onDelete: 'set null' }),
    customerEmail: text('customer_email').notNull(),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone'),
    locale: text('locale').notNull().default('en'),
    status: checkoutStatusEnum('status').notNull().default('pending'),
    currency: text('currency').notNull(),
    totalMinor: integer('total_minor').notNull(),
    /** الخصم المطبَّق على السلة كلها */
    discountMinor: integer('discount_minor').notNull().default(0),
    couponCode: text('coupon_code'),
    idempotencyKey: text('idempotency_key'),
    specialRequests: text('special_requests'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('checkout_groups_reference_uq').on(t.reference),
    uniqueIndex('checkout_groups_idempotency_uq').on(t.idempotencyKey),
    index('checkout_groups_email_idx').on(t.customerEmail),
  ],
);

/** محاولات الدفع — قد يكون أكثر من محاولة لحجز واحد أو لسلة كاملة */
export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'cascade' }),
    checkoutGroupId: uuid('checkout_group_id').references(() => checkoutGroups.id, {
      onDelete: 'cascade',
    }),
    provider: paymentProviderEnum('provider').notNull(),
    providerRef: text('provider_ref'),
    status: paymentStatusEnum('status').notNull().default('created'),
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull(),
    /** الرسوم التي خصمها المزوّد */
    feeMinor: integer('fee_minor'),
    method: text('method'), // card | wallet | fawry | ...
    rawPayload: jsonb('raw_payload').$type<Record<string, unknown>>(),
    capturedAt: timestamp('captured_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('payments_booking_idx').on(t.bookingId),
    uniqueIndex('payments_provider_ref_uq').on(t.provider, t.providerRef),
  ],
);

export const refunds = pgTable(
  'refunds',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payments.id, { onDelete: 'cascade' }),
    /** الحجز المعني — قد تكون الدفعة لسلة كاملة */
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
    amountMinor: integer('amount_minor').notNull(),
    reason: text('reason'),
    status: refundStatusEnum('status').notNull().default('requested'),
    providerRef: text('provider_ref'),
    processedBy: uuid('processed_by').references(() => profiles.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (t) => [index('refunds_payment_idx').on(t.paymentId)],
);

/** دفتر الأستاذ المزدوج — كل قرش له قيدان */
export const ledgerEntries = pgTable(
  'ledger_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
    paymentId: uuid('payment_id').references(() => payments.id, { onDelete: 'set null' }),
    /** رقم القيد — كل حركة لها مجموعة قيود بنفس transactionId */
    transactionId: uuid('transaction_id').notNull(),
    account: text('account').notNull(),
    /** موجب = مدين، سالب = دائن (بالأصغر وحدة) */
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull(),
    description: text('description'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('ledger_booking_idx').on(t.bookingId),
    index('ledger_tx_idx').on(t.transactionId),
    index('ledger_account_idx').on(t.account),
  ],
);

/** تحويلات المورّدين */
export const supplierPayouts = pgTable(
  'supplier_payouts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    supplierId: uuid('supplier_id')
      .notNull()
      .references(() => suppliers.id, { onDelete: 'restrict' }),
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull(),
    status: payoutStatusEnum('status').notNull().default('pending'),
    periodStart: text('period_start'),
    periodEnd: text('period_end'),
    provider: paymentProviderEnum('provider'),
    providerRef: text('provider_ref'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('payouts_supplier_idx').on(t.supplierId)],
);

/** التقييمات — مسموحة فقط لحجز مكتمل */
export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    supplierId: uuid('supplier_id')
      .notNull()
      .references(() => suppliers.id, { onDelete: 'cascade' }),
    customerId: uuid('customer_id').references(() => profiles.id, { onDelete: 'set null' }),
    authorName: text('author_name').notNull(),
    authorCountry: text('author_country'),
    rating: integer('rating').notNull(), // 1..5
    title: text('title'),
    body: text('body'),
    locale: text('locale').notNull().default('en'),
    status: reviewStatusEnum('status').notNull().default('pending'),
    /** رد المورّد */
    supplierReply: text('supplier_reply'),
    supplierRepliedAt: timestamp('supplier_replied_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('reviews_booking_uq').on(t.bookingId),
    index('reviews_product_idx').on(t.productId),
    index('reviews_status_idx').on(t.status),
  ],
);

/** إشعارات مقررة الإرسال (إيميل/واتساب) — تخرج من outbox */
export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'cascade' }),
    channel: text('channel').notNull().default('email'), // email | whatsapp | sms
    template: text('template').notNull(),
    recipient: text('recipient').notNull(),
    locale: text('locale').notNull().default('en'),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    failedReason: text('failed_reason'),
    attempts: integer('attempts').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('notifications_pending_idx').on(t.sentAt)],
);

/** سجل webhooks القادمة من بوابات الدفع — idempotent */
export const webhookEvents = pgTable(
  'webhook_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: paymentProviderEnum('provider').notNull(),
    externalId: text('external_id').notNull(),
    eventType: text('event_type').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    error: text('error'),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('webhook_events_uq').on(t.provider, t.externalId)],
);

/** إعدادات المنصة (قابلة للتعديل من الأدمن) */
export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<unknown>().notNull(),
  /** مشفّر؟ المفاتيح السرية تتحفظ مشفّرة */
  isSecret: boolean('is_secret').notNull().default(false),
  updatedBy: uuid('updated_by').references(() => profiles.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  checkoutGroup: one(checkoutGroups, {
    fields: [bookings.checkoutGroupId],
    references: [checkoutGroups.id],
  }),
  product: one(products, { fields: [bookings.productId], references: [products.id] }),
  option: one(productOptions, { fields: [bookings.optionId], references: [productOptions.id] }),
  supplier: one(suppliers, { fields: [bookings.supplierId], references: [suppliers.id] }),
  destination: one(destinations, {
    fields: [bookings.destinationId],
    references: [destinations.id],
  }),
  payments: many(payments),
  review: one(reviews, { fields: [bookings.id], references: [reviews.bookingId] }),
}));

export const paymentsRelations = relations(payments, ({ one, many }) => ({
  booking: one(bookings, { fields: [payments.bookingId], references: [bookings.id] }),
  checkoutGroup: one(checkoutGroups, {
    fields: [payments.checkoutGroupId],
    references: [checkoutGroups.id],
  }),
  refunds: many(refunds),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, { fields: [reviews.productId], references: [products.id] }),
  booking: one(bookings, { fields: [reviews.bookingId], references: [bookings.id] }),
}));
