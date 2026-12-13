import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { suppliers } from './catalog.js';
import { userRoleEnum } from './enums.js';

/**
 * ملف المستخدم — الـ id هو نفس id بتاع Supabase Auth (auth.users.id).
 * الأدوار: customer | supplier | admin
 */
export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id').primaryKey(),
    role: userRoleEnum('role').notNull().default('customer'),
    fullName: text('full_name'),
    email: text('email'),
    phone: text('phone'),
    locale: text('locale').notNull().default('en'),
    supplierId: uuid('supplier_id').references(() => suppliers.id, { onDelete: 'set null' }),
    isActive: boolean('is_active').notNull().default(true),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('profiles_role_idx').on(t.role),
    index('profiles_supplier_idx').on(t.supplierId),
    uniqueIndex('profiles_email_uq').on(t.email),
  ],
);

export const profilesRelations = relations(profiles, ({ one }) => ({
  supplier: one(suppliers, {
    fields: [profiles.supplierId],
    references: [suppliers.id],
  }),
}));

/** أكواد دعوة للمورّدين — بدل ما نضيفهم يدويًا واحد واحد */
export const supplierInvites = pgTable(
  'supplier_invites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    supplierId: uuid('supplier_id')
      .notNull()
      .references(() => suppliers.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    token: text('token').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('supplier_invites_token_uq').on(t.token)],
);

/** جلسات/سجلات دخول بسيطة للمساعد في المراجعة */
export const activityLog = pgTable(
  'activity_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    actorId: uuid('actor_id').references(() => profiles.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type'),
    entityId: text('entity_id'),
    diff: jsonb('diff').$type<Record<string, unknown>>(),
    ip: text('ip'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('activity_log_entity_idx').on(t.entityType, t.entityId)],
);
