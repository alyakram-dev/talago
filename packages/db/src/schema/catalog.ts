import { relations } from 'drizzle-orm';
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import {
  audienceEnum,
  destinationStatusEnum,
  productStatusEnum,
  productTypeEnum,
  supplierStatusEnum,
  supplierTypeEnum,
  translationStateEnum,
} from './enums.js';

/** الوجهات: بلد/مدينة، هرمية (مدينة داخل منطقة داخل بلد) */
export const destinations = pgTable(
  'destinations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    parentId: uuid('parent_id'),
    kind: text('kind').notNull().default('city'), // country | region | city | area
    countryCode: text('country_code').notNull(), // ISO-3166 alpha-2
    slug: text('slug').notNull(),
    name: text('name').notNull(), // الاسم بالإنجليزي — الأساس
    timezone: text('timezone').notNull().default('UTC'),
    currency: text('currency').notNull().default('EUR'), // عملة العرض الافتراضية
    lat: numeric('lat', { precision: 9, scale: 6 }),
    lng: numeric('lng', { precision: 9, scale: 6 }),
    status: destinationStatusEnum('status').notNull().default('active'),
    heroImage: text('hero_image'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('destinations_slug_uq').on(t.slug),
    index('destinations_country_idx').on(t.countryCode),
  ],
);

/** المورّدون: منتجنا الخاص (own) أو متعاقد أو تغذية API */
export const suppliers = pgTable(
  'suppliers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    type: supplierTypeEnum('type').notNull().default('direct'),
    status: supplierStatusEnum('status').notNull().default('pending'),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    legalName: text('legal_name'),
    taxId: text('tax_id'),
    email: text('email'),
    phone: text('phone'),
    website: text('website'),
    countryCode: text('country_code').notNull().default('EG'),
    currency: text('currency').notNull().default('EGP'),
    /** نسبة عمولتنا بالأساس من المائة (basis points): 2000 = 20% */
    commissionBps: integer('commission_bps').notNull().default(1500),
    /** مدة الدفع للمورّد بالأيام بعد إتمام الخدمة */
    payoutDelayDays: integer('payout_delay_days').notNull().default(7),
    contractSignedAt: timestamp('contract_signed_at', { withTimezone: true }),
    logoUrl: text('logo_url'),
    notes: text('notes'),
    /** إعدادات الـ adapter لمصادر الـ API */
    adapterKey: text('adapter_key'),
    adapterConfig: jsonb('adapter_config').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('suppliers_slug_uq').on(t.slug), index('suppliers_status_idx').on(t.status)],
);

/** محتوى المورّد بلغات متعددة (اسم/وصف/سياسات) */
export const supplierTranslations = pgTable(
  'supplier_translations',
  {
    supplierId: uuid('supplier_id')
      .notNull()
      .references(() => suppliers.id, { onDelete: 'cascade' }),
    locale: text('locale').notNull(),
    name: text('name'),
    description: text('description'),
    state: translationStateEnum('state').notNull().default('machine'),
    sourceHash: text('source_hash'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('supplier_translations_uq').on(t.supplierId, t.locale)],
);

/** المنتج: تجربة أو إقامة */
export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    supplierId: uuid('supplier_id')
      .notNull()
      .references(() => suppliers.id, { onDelete: 'restrict' }),
    destinationId: uuid('destination_id')
      .notNull()
      .references(() => destinations.id, { onDelete: 'restrict' }),
    type: productTypeEnum('type').notNull().default('experience'),
    status: productStatusEnum('status').notNull().default('draft'),
    /** الرابط الثابت العام (بالإنجليزي) — باقي اللغات في جدول الترجمة */
    slug: text('slug').notNull(),
    code: text('code'), // كود المورّد المرجعي
    durationMinutes: integer('duration_minutes'),
    minParticipants: integer('min_participants').notNull().default(1),
    maxParticipants: integer('max_participants').notNull().default(20),
    /** تأكيد فوري أم يحتاج موافقة المورّد */
    instantConfirmation: boolean('instant_confirmation').notNull().default(true),
    /** ساعات الإلغاء المجاني قبل بدء الخدمة */
    freeCancellationHours: integer('free_cancellation_hours').notNull().default(24),
    meetingPoint: text('meeting_point'),
    lat: numeric('lat', { precision: 9, scale: 6 }),
    lng: numeric('lng', { precision: 9, scale: 6 }),
    /** 0..5 نجوم، محسوب من التقييمات */
    ratingAvg: numeric('rating_avg', { precision: 3, scale: 2 }),
    ratingCount: integer('rating_count').notNull().default(0),
    bookingCount: integer('booking_count').notNull().default(0),
    /** ترتيب يدوي + ميزة التمييز في الصفحة الرئيسية */
    sortOrder: integer('sort_order').notNull().default(0),
    featured: boolean('featured').notNull().default(false),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('products_slug_uq').on(t.slug),
    index('products_destination_status_idx').on(t.destinationId, t.status),
    index('products_supplier_idx').on(t.supplierId),
    index('products_type_idx').on(t.type),
  ],
);

/** الترجمة الكاملة لمحتوى المنتج لكل لغة */
export const productTranslations = pgTable(
  'product_translations',
  {
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    locale: text('locale').notNull(),
    title: text('title').notNull(),
    /** الرابط المترجم؛ فاضي = استخدم slug الأساسي */
    slug: text('slug'),
    summary: text('summary'),
    description: text('description'),
    highlights: jsonb('highlights').$type<string[]>().notNull().default([]),
    included: jsonb('included').$type<string[]>().notNull().default([]),
    excluded: jsonb('excluded').$type<string[]>().notNull().default([]),
    whatToBring: jsonb('what_to_bring').$type<string[]>().notNull().default([]),
    metaTitle: text('meta_title'),
    metaDescription: text('meta_description'),
    state: translationStateEnum('state').notNull().default('machine'),
    /** بصمة النص الإنجليزي وقت الترجمة — تكشف إن المصدر اتغيّر */
    sourceHash: text('source_hash'),
    translatedBy: text('translated_by'), // ai:openai/gpt-x | human | supplier
    reviewedBy: uuid('reviewed_by'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('product_translations_uq').on(t.productId, t.locale),
    index('product_translations_state_idx').on(t.state),
  ],
);

/** نسخ المنتج: لغة الخدمة، المدة، حجم المجموعة، نوع النقل... */
export const productOptions = pgTable(
  'product_options',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    /** اسم الخيار بالإنجليزي + ترجماته في JSON بسيط (خيارات نادرة) */
    name: text('name').notNull(),
    nameTranslations: jsonb('name_translations')
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    durationMinutes: integer('duration_minutes'),
    minParticipants: integer('min_participants'),
    maxParticipants: integer('max_participants'),
    /** لغة المرشد/الخدمة إن وُجدت */
    serviceLanguage: text('service_language'),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('product_options_uq').on(t.productId, t.code)],
);

/** قواعد السعر حسب الفئة والموسم والكمية */
export const priceRules = pgTable(
  'price_rules',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    optionId: uuid('option_id')
      .notNull()
      .references(() => productOptions.id, { onDelete: 'cascade' }),
    audience: audienceEnum('audience').notNull().default('adult'),
    /** السعر بأصغر وحدة من العملة (سنت/قرش) */
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull().default('EUR'),
    minQuantity: integer('min_quantity').notNull().default(0),
    maxQuantity: integer('max_quantity'),
    validFrom: date('valid_from'),
    validTo: date('valid_to'),
    /** للسكن: سعر الليلة أم إجمالي؟ */
    per: text('per').notNull().default('person'), // person | group | night | unit
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('price_rules_option_idx').on(t.optionId)],
);

/** مواعيد التوفر — أساس الحجز اللحظي */
export const availabilitySlots = pgTable(
  'availability_slots',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    optionId: uuid('option_id')
      .notNull()
      .references(() => productOptions.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    startTime: time('start_time'),
    endTime: time('end_time'),
    /** سعة الكل، والمحجوز، والمحجوز مؤقتًا */
    capacity: integer('capacity').notNull().default(20),
    booked: integer('booked').notNull().default(0),
    /** قفل الحجز المؤقت: آخر وقت للحجز (ساعات قبل البداية) */
    cutoffHours: integer('cutoff_hours').notNull().default(2),
    isClosed: boolean('is_closed').notNull().default(false),
    supplierRef: text('supplier_ref'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('availability_slots_uq').on(t.optionId, t.date, t.startTime),
    index('availability_slots_date_idx').on(t.date),
  ],
);

/** الحجوزات المؤقتة أثناء الدفع (hold) — تمنع البيع المزدوج */
export const slotHolds = pgTable(
  'slot_holds',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slotId: uuid('slot_id')
      .notNull()
      .references(() => availabilitySlots.id, { onDelete: 'cascade' }),
    quantity: integer('quantity').notNull(),
    sessionId: text('session_id').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('slot_holds_slot_idx').on(t.slotId),
    index('slot_holds_expiry_idx').on(t.expiresAt),
  ],
);

/** صور ووسائط المنتج */
export const productMedia = pgTable(
  'product_media',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    kind: text('kind').notNull().default('image'), // image | video
    altTranslations: jsonb('alt_translations')
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    sortOrder: integer('sort_order').notNull().default(0),
    isCover: boolean('is_cover').notNull().default(false),
    /** الصور المرفوعة تحتاج موافقة الأدمن */
    approved: boolean('approved').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('product_media_product_idx').on(t.productId)],
);

/** نقاط الالتقاء/الأماكن المرتبطة */
export const productLocations = pgTable('product_locations', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull().default('meeting_point'), // meeting_point | pickup | hotel
  name: text('name'),
  address: text('address'),
  lat: numeric('lat', { precision: 9, scale: 6 }),
  lng: numeric('lng', { precision: 9, scale: 6 }),
});

export const destinationsRelations = relations(destinations, ({ many }) => ({
  products: many(products),
}));

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  products: many(products),
  translations: many(supplierTranslations),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  supplier: one(suppliers, { fields: [products.supplierId], references: [suppliers.id] }),
  destination: one(destinations, {
    fields: [products.destinationId],
    references: [destinations.id],
  }),
  translations: many(productTranslations),
  options: many(productOptions),
  media: many(productMedia),
  locations: many(productLocations),
}));

export const productOptionsRelations = relations(productOptions, ({ one, many }) => ({
  product: one(products, { fields: [productOptions.productId], references: [products.id] }),
  priceRules: many(priceRules),
  slots: many(availabilitySlots),
}));

export const availabilitySlotsRelations = relations(availabilitySlots, ({ one, many }) => ({
  option: one(productOptions, {
    fields: [availabilitySlots.optionId],
    references: [productOptions.id],
  }),
  holds: many(slotHolds),
}));
