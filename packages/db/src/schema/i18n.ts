import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { profiles } from './auth.js';
import { aiPurposeEnum, translationStateEnum } from './enums.js';

/**
 * اللغة كبيانات — تُدار من الأدمن.
 * إضافة لغة جديدة = صف واحد، من غير deploy.
 */
export const locales = pgTable(
  'locales',
  {
    code: text('code').primaryKey(), // BCP-47: en, de, ru, ar, pl...
    englishName: text('english_name').notNull(),
    nativeName: text('native_name').notNull(),
    direction: text('direction').notNull().default('ltr'), // ltr | rtl
    /** مفعّلة على الموقع؟ */
    isActive: boolean('is_active').notNull().default(true),
    /** تُنشر تلقائيًا بعد الترجمة أم تحتاج مراجعة؟ */
    autoPublish: boolean('auto_publish').notNull().default(false),
    isDefault: boolean('is_default').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    /** رسائل الواجهة كاملة لهذه اللغة (jsonb من ملف الترجمة) */
    uiMessages: jsonb('ui_messages').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('locales_active_idx').on(t.isActive)],
);

/**
 * قاموس المصطلحات — يمنع ترجمة البراند وأسماء الأماكن بشكل غلط
 * ويوحّد المصطلحات ("Day trip" = "Tagesausflug" دائمًا).
 */
export const glossary = pgTable(
  'glossary',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    term: text('term').notNull(), // المصطلح بالإنجليزي
    locale: text('locale').notNull(),
    translation: text('translation').notNull(),
    /** لا تترجم: أسماء علامات وأماكن */
    doNotTranslate: boolean('do_not_translate').notNull().default(false),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('glossary_uq').on(t.term, t.locale)],
);

/** مزوّدو الذكاء الاصطناعي — مفاتيح مشفّرة، سقوف شهرية، حالة */
export const aiProviders = pgTable(
  'ai_providers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    key: text('key').notNull(), // openai | anthropic | gemini | deepl
    label: text('label').notNull(),
    /** المفتاح مشفّر بـ AES-256-GCM — لا يُعرض أبدًا كاملًا */
    apiKeyEncrypted: text('api_key_encrypted'),
    keyLast4: text('key_last4'),
    baseUrl: text('base_url'),
    defaultModel: text('default_model'),
    /** الأدوار التي يستخدم فيها: translation | content | seo | all */
    purposes: jsonb('purposes').$type<string[]>().notNull().default(['translation']),
    monthlyBudgetUsd: integer('monthly_budget_usd').notNull().default(20),
    isActive: boolean('is_active').notNull().default(true),
    priority: integer('priority').notNull().default(100),
    lastCheckedAt: timestamp('last_checked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('ai_providers_key_uq').on(t.key)],
);

/** سجل استخدام الـ AI — لكل عملية: التكلفة والغرض والكيان */
export const aiUsage = pgTable(
  'ai_usage',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    providerKey: text('provider_key').notNull(),
    model: text('model').notNull(),
    purpose: aiPurposeEnum('purpose').notNull(),
    entityType: text('entity_type'),
    entityId: text('entity_id'),
    locale: text('locale'),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    costUsdMicros: integer('cost_usd_micros').notNull().default(0), // 1e-6 دولار
    latencyMs: integer('latency_ms'),
    success: boolean('success').notNull().default(true),
    errorMessage: text('error_message'),
    actorId: uuid('actor_id').references(() => profiles.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('ai_usage_purpose_idx').on(t.purpose),
    index('ai_usage_created_idx').on(t.createdAt),
  ],
);

/** طابور مهام الترجمة/التوليد — يشتغل عليه الـ worker */
export const translationJobs = pgTable(
  'translation_jobs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(), // product | supplier | destination
    entityId: uuid('entity_id').notNull(),
    targetLocales: jsonb('target_locales').$type<string[]>().notNull().default([]),
    sourceHash: text('source_hash'),
    status: text('status').notNull().default('queued'), // queued | running | done | failed
    priority: integer('priority').notNull().default(100),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    requestedBy: uuid('requested_by').references(() => profiles.id, { onDelete: 'set null' }),
    startedAt: timestamp('started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('translation_jobs_status_idx').on(t.status)],
);

/** ترجمات الوجهات */
export const destinationTranslations = pgTable(
  'destination_translations',
  {
    destinationId: uuid('destination_id').notNull(),
    locale: text('locale').notNull(),
    name: text('name').notNull(),
    intro: text('intro'),
    metaTitle: text('meta_title'),
    metaDescription: text('meta_description'),
    state: translationStateEnum('state').notNull().default('machine'),
    sourceHash: text('source_hash'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('destination_translations_uq').on(t.destinationId, t.locale)],
);
