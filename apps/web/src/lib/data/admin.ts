import 'server-only';
import {
  aiProviders,
  aiUsage,
  bookings,
  checkoutGroups,
  couponRedemptions,
  coupons,
  destinations,
  getDb,
  ledgerEntries,
  locales,
  notifications,
  payments,
  priceRules,
  productMedia,
  productOptions,
  products,
  productTranslations,
  reviews,
  settings,
  suppliers,
} from '@talago/db';
import { and, asc, count, desc, eq, gte, inArray, or, sql, sum } from 'drizzle-orm';

export type SupplierRow = {
  id: string;
  name: string;
  slug: string;
  type: string;
  status: string;
  email: string | null;
  phone: string | null;
  countryCode: string;
  currency: string;
  commissionBps: number;
  payoutDelayDays: number;
  productCount: number;
  createdAt: Date;
};

export async function listSuppliers(): Promise<SupplierRow[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: suppliers.id,
      name: suppliers.name,
      slug: suppliers.slug,
      type: suppliers.type,
      status: suppliers.status,
      email: suppliers.email,
      phone: suppliers.phone,
      countryCode: suppliers.countryCode,
      currency: suppliers.currency,
      commissionBps: suppliers.commissionBps,
      payoutDelayDays: suppliers.payoutDelayDays,
      productCount: count(products.id),
      createdAt: suppliers.createdAt,
    })
    .from(suppliers)
    .leftJoin(products, eq(products.supplierId, suppliers.id))
    .groupBy(suppliers.id)
    .orderBy(asc(suppliers.createdAt));
  return rows;
}

export async function getAdminSupplier(id: string) {
  const db = getDb();
  const [row] = await db
    .select({
      id: suppliers.id,
      name: suppliers.name,
      slug: suppliers.slug,
      type: suppliers.type,
      status: suppliers.status,
      legalName: suppliers.legalName,
      taxId: suppliers.taxId,
      email: suppliers.email,
      phone: suppliers.phone,
      website: suppliers.website,
      countryCode: suppliers.countryCode,
      currency: suppliers.currency,
      commissionBps: suppliers.commissionBps,
      payoutDelayDays: suppliers.payoutDelayDays,
      contractSignedAt: suppliers.contractSignedAt,
      notes: suppliers.notes,
      adapterKey: suppliers.adapterKey,
      createdAt: suppliers.createdAt,
      productCount: sql<number>`(select count(*) from products p where p.supplier_id = ${suppliers.id})`,
      bookingCount: sql<number>`(select count(*) from bookings b where b.supplier_id = ${suppliers.id})`,
      revenueMinor: sql<number>`coalesce((
        select sum(b.total_minor) from bookings b
        where b.supplier_id = ${suppliers.id} and b.status in ('confirmed','fulfilled')
      ), 0)`,
    })
    .from(suppliers)
    .where(eq(suppliers.id, id))
    .limit(1);
  return row ?? null;
}

export type AdminProductRow = {
  id: string;
  slug: string;
  title: string;
  type: string;
  status: string;
  destinationName: string;
  supplierName: string;
  image: string | null;
  currency: string;
  priceMinor: number;
  translations: number;
  publishedTranslations: number;
  updatedAt: Date;
};

export async function listAllProducts(): Promise<AdminProductRow[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      title: sql<string>`coalesce(${productTranslations.title}, ${products.slug})`,
      type: products.type,
      status: products.status,
      destinationName: destinations.name,
      supplierName: suppliers.name,
      image: sql<string | null>`(
        select pm.url from product_media pm
        where pm.product_id = ${products.id} and pm.kind = 'image'
        order by pm.is_cover desc, pm.sort_order asc limit 1
      )`,
      currency: sql<string>`coalesce((
        select pr.currency from price_rules pr
        join product_options po on po.id = pr.option_id
        where po.product_id = ${products.id}
        order by pr.amount_minor asc limit 1
      ), 'EUR')`,
      priceMinor: sql<number>`coalesce((
        select min(pr.amount_minor) from price_rules pr
        join product_options po on po.id = pr.option_id
        where po.product_id = ${products.id} and pr.audience = 'adult'
      ), 0)`,
      translations: sql<number>`(
        select count(*) from product_translations pt where pt.product_id = ${products.id}
      )`,
      publishedTranslations: sql<number>`(
        select count(*) from product_translations pt
        where pt.product_id = ${products.id} and pt.state = 'published'
      )`,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .innerJoin(destinations, eq(destinations.id, products.destinationId))
    .innerJoin(suppliers, eq(suppliers.id, products.supplierId))
    .leftJoin(
      productTranslations,
      and(eq(productTranslations.productId, products.id), eq(productTranslations.locale, 'en')),
    )
    .orderBy(desc(products.updatedAt));
  return rows.map((row) => ({
    ...row,
    priceMinor: Number(row.priceMinor),
    translations: Number(row.translations),
    publishedTranslations: Number(row.publishedTranslations),
  }));
}

export type BookingRow = {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  customerEmail: string;
  productTitle: string;
  serviceDate: string;
  startTime: string | null;
  currency: string;
  totalMinor: number;
  supplierName: string;
  destinationName: string;
  createdAt: Date;
};

export async function listBookings(limit = 50): Promise<BookingRow[]> {
  const db = getDb();
  return db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      status: bookings.status,
      customerName: bookings.customerName,
      customerEmail: bookings.customerEmail,
      productTitle: bookings.productTitleSnapshot,
      serviceDate: bookings.serviceDate,
      startTime: bookings.startTime,
      currency: bookings.currency,
      totalMinor: bookings.totalMinor,
      supplierName: suppliers.name,
      destinationName: destinations.name,
      createdAt: bookings.createdAt,
    })
    .from(bookings)
    .innerJoin(suppliers, eq(suppliers.id, bookings.supplierId))
    .innerJoin(destinations, eq(destinations.id, bookings.destinationId))
    .orderBy(desc(bookings.createdAt))
    .limit(limit);
}

export async function bookingStats() {
  const db = getDb();
  const [totals] = await db
    .select({
      total: count(bookings.id),
      confirmed: sql<number>`count(*) filter (where ${bookings.status} in ('confirmed','fulfilled'))`,
      pending: sql<number>`count(*) filter (where ${bookings.status} = 'pending')`,
    })
    .from(bookings);
  return totals ?? { total: 0, confirmed: 0, pending: 0 };
}

export async function getAdminBookingDetail(reference: string) {
  const db = getDb();
  const [booking] = await db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      status: bookings.status,
      customerName: bookings.customerName,
      customerEmail: bookings.customerEmail,
      customerPhone: bookings.customerPhone,
      locale: bookings.locale,
      productTitle: bookings.productTitleSnapshot,
      optionName: bookings.optionNameSnapshot,
      serviceDate: bookings.serviceDate,
      startTime: bookings.startTime,
      participants: bookings.participants,
      totalMinor: bookings.totalMinor,
      discountMinor: bookings.discountMinor,
      couponCode: bookings.couponCode,
      commissionMinor: bookings.commissionMinor,
      supplierAmountMinor: bookings.supplierAmountMinor,
      currency: bookings.currency,
      voucherCode: bookings.voucherCode,
      cancellationPolicy: bookings.cancellationPolicy,
      cancelledAt: bookings.cancelledAt,
      cancellationReason: bookings.cancellationReason,
      fulfilledAt: bookings.fulfilledAt,
      createdAt: bookings.createdAt,
      supplierName: suppliers.name,
      destinationName: destinations.name,
      supplierId: bookings.supplierId,
      checkoutGroupId: bookings.checkoutGroupId,
      checkoutGroupReference: checkoutGroups.reference,
      serviceEndDate: bookings.serviceEndDate,
      nights: bookings.nights,
    })
    .from(bookings)
    .innerJoin(suppliers, eq(suppliers.id, bookings.supplierId))
    .innerJoin(destinations, eq(destinations.id, bookings.destinationId))
    .leftJoin(checkoutGroups, eq(checkoutGroups.id, bookings.checkoutGroupId))
    .where(eq(bookings.reference, reference))
    .limit(1);
  if (!booking) return null;

  const [paymentRows, ledgerRows] = await Promise.all([
    db
      .select({
        id: payments.id,
        provider: payments.provider,
        providerRef: payments.providerRef,
        status: payments.status,
        amountMinor: payments.amountMinor,
        currency: payments.currency,
        createdAt: payments.createdAt,
        capturedAt: payments.capturedAt,
      })
      .from(payments)
      .where(
        booking.checkoutGroupId
          ? or(
              eq(payments.bookingId, booking.id),
              eq(payments.checkoutGroupId, booking.checkoutGroupId),
            )
          : eq(payments.bookingId, booking.id),
      )
      .orderBy(desc(payments.createdAt)),
    db
      .select({
        id: ledgerEntries.id,
        account: ledgerEntries.account,
        amountMinor: ledgerEntries.amountMinor,
        currency: ledgerEntries.currency,
        description: ledgerEntries.description,
        createdAt: ledgerEntries.createdAt,
      })
      .from(ledgerEntries)
      .where(eq(ledgerEntries.bookingId, booking.id))
      .orderBy(asc(ledgerEntries.createdAt)),
  ]);

  return { booking, payments: paymentRows, ledger: ledgerRows };
}

export type LocaleRow = {
  code: string;
  englishName: string;
  nativeName: string;
  direction: string;
  isActive: boolean;
  isDefault: boolean;
  autoPublish: boolean;
  uiMessages: Record<string, unknown> | null;
  productTranslations: number;
};

export async function listLocales(): Promise<LocaleRow[]> {
  const db = getDb();
  const rows = await db
    .select({
      code: locales.code,
      englishName: locales.englishName,
      nativeName: locales.nativeName,
      direction: locales.direction,
      isActive: locales.isActive,
      isDefault: locales.isDefault,
      autoPublish: locales.autoPublish,
      uiMessages: locales.uiMessages,
      productTranslations: sql<number>`(
        select count(*) from product_translations pt where pt.locale = ${locales.code}
      )`,
    })
    .from(locales)
    .orderBy(asc(locales.sortOrder), asc(locales.code));
  return rows;
}

export type AiProviderRow = {
  id: string;
  key: string;
  label: string;
  keyLast4: string | null;
  hasKey: boolean;
  defaultModel: string | null;
  purposes: string[];
  monthlyBudgetUsd: number;
  isActive: boolean;
  priority: number;
  spentThisMonthMicros: number;
  callsThisMonth: number;
};

export async function listAiProviders(): Promise<AiProviderRow[]> {
  const db = getDb();
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const providers = await db
    .select()
    .from(aiProviders)
    .orderBy(asc(aiProviders.priority), asc(aiProviders.key));

  const usage = await db
    .select({
      providerKey: aiUsage.providerKey,
      cost: sum(aiUsage.costUsdMicros),
      calls: count(aiUsage.id),
    })
    .from(aiUsage)
    .where(gte(aiUsage.createdAt, monthStart))
    .groupBy(aiUsage.providerKey);

  const usageByKey = new Map(usage.map((u) => [u.providerKey, u]));

  return providers.map((p) => {
    const u = usageByKey.get(p.key);
    return {
      id: p.id,
      key: p.key,
      label: p.label,
      keyLast4: p.keyLast4,
      hasKey: Boolean(p.apiKeyEncrypted),
      defaultModel: p.defaultModel,
      purposes: p.purposes,
      monthlyBudgetUsd: p.monthlyBudgetUsd,
      isActive: p.isActive,
      priority: p.priority,
      spentThisMonthMicros: Number(u?.cost ?? 0),
      callsThisMonth: Number(u?.calls ?? 0),
    };
  });
}

export type PlatformSettings = {
  platformName: string;
  supportEmail: string;
  defaultLocale: string;
  defaultCurrency: string;
  commissionBps: number;
  legalName: string;
  registrationNumber: string;
  taxId: string;
  tourismLicense: string;
  address: string;
  holdMinutes: number;
  translationEnabled: boolean;
  autoPublishTranslations: boolean;
  whatsappEnabled: boolean;
};

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const db = getDb();
  const rows = await db.select().from(settings);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const str = (key: string, fallback = '') =>
    typeof map.get(key) === 'string' ? (map.get(key) as string) : fallback;
  const num = (key: string, fallback = 0) =>
    typeof map.get(key) === 'number' ? (map.get(key) as number) : fallback;
  const bool = (key: string, fallback = false) =>
    typeof map.get(key) === 'boolean' ? (map.get(key) as boolean) : fallback;

  return {
    platformName: str('platform.name', 'TALAGO'),
    supportEmail: str('platform.supportEmail'),
    defaultLocale: str('platform.defaultLocale', 'en'),
    defaultCurrency: str('platform.defaultCurrency', 'EUR'),
    commissionBps: num('platform.commissionBps', 1500),
    legalName: str('company.legalName'),
    registrationNumber: str('company.registrationNumber'),
    taxId: str('company.taxId'),
    tourismLicense: str('company.tourismLicense'),
    address: str('company.address'),
    holdMinutes: num('payments.holdMinutes', 15),
    translationEnabled: bool('ai.translationEnabled'),
    autoPublishTranslations: bool('ai.autoPublishTranslations'),
    whatsappEnabled: bool('notifications.whatsappEnabled'),
  };
}

export async function getSetting(key: string): Promise<unknown> {
  const db = getDb();
  const [row] = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return row?.value ?? null;
}

export type PaymentSettings = {
  activeProvider: 'tap' | 'paymob' | 'mock';
  tapPublicKey: string;
  tapSecretLast4: string | null;
  tapConfigured: boolean;
  paymobConfigured: boolean;
  paymobLast4: string | null;
};

export async function getPaymentSettings(): Promise<PaymentSettings> {
  const db = getDb();
  const rows = await db.select().from(settings);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const str = (key: string) => (typeof map.get(key) === 'string' ? (map.get(key) as string) : '');
  const providerRaw = str('payments.activeProvider');
  const activeProvider: PaymentSettings['activeProvider'] =
    providerRaw === 'tap' || providerRaw === 'paymob' ? providerRaw : 'mock';

  return {
    activeProvider,
    tapPublicKey: str('payments.tap.publicKey'),
    tapSecretLast4: str('payments.tap.secretKeyLast4') || null,
    tapConfigured: Boolean(str('payments.tap.secretKey')),
    paymobConfigured: Boolean(str('payments.paymob.apiKey')),
    paymobLast4: str('payments.paymob.apiKeyLast4') || null,
  };
}

export async function adminOverview() {
  const db = getDb();
  const [productStats] = await db
    .select({
      total: count(products.id),
      published: sql<number>`count(*) filter (where ${products.status} = 'published')`,
      draft: sql<number>`count(*) filter (where ${products.status} = 'draft')`,
    })
    .from(products);
  const [supplierStats] = await db
    .select({
      total: count(suppliers.id),
      active: sql<number>`count(*) filter (where ${suppliers.status} = 'active')`,
    })
    .from(suppliers);
  const [localeStats] = await db
    .select({
      total: count(locales.code),
      active: sql<number>`count(*) filter (where ${locales.isActive})`,
    })
    .from(locales);
  const [translated] = await db
    .select({ total: count(productTranslations.productId) })
    .from(productTranslations)
    .where(eq(productTranslations.state, 'published'));

  return {
    products: productStats ?? { total: 0, published: 0, draft: 0 },
    suppliers: supplierStats ?? { total: 0, active: 0 },
    locales: localeStats ?? { total: 0, active: 0 },
    publishedTranslations: Number(translated?.total ?? 0),
  };
}

/** آخر الحجوزات للوحة النظرة العامة */
export async function recentBookings(limit = 5) {
  return listBookings(limit);
}

export async function countPendingReviews() {
  const db = getDb();
  const [row] = await db
    .select({ total: count(reviews.id) })
    .from(reviews)
    .where(and(eq(reviews.status, 'pending')));
  return Number(row?.total ?? 0);
}

export type AnalyticsSummary = {
  bookingsByStatus: Array<{ status: string; total: number }>;
  topProducts: Array<{ title: string; bookings: number; revenue: number }>;
  topDestinations: Array<{ name: string; bookings: number; revenue: number }>;
  topSuppliers: Array<{ name: string; bookings: number; revenue: number }>;
  revenueByCurrency: Array<{ currency: string; revenue: number; bookings: number }>;
  monthly: Array<{ month: string; bookings: number; revenue: number }>;
  topCoupons: Array<{ code: string; redemptions: number; discount: number }>;
  discountGiven: number;
  rangeDays: number;
  paidBookings: number;
  currency: string;
};

export async function analyticsSummary(rangeDays = 0): Promise<AnalyticsSummary> {
  const db = getDb();
  const since = rangeDays > 0 ? new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000) : null;
  const paid = since
    ? and(inArray(bookings.status, ['confirmed', 'fulfilled']), gte(bookings.createdAt, since))
    : inArray(bookings.status, ['confirmed', 'fulfilled']);

  const byStatus = await db
    .select({ status: bookings.status, total: count(bookings.id) })
    .from(bookings)
    .where(since ? gte(bookings.createdAt, since) : undefined)
    .groupBy(bookings.status);

  const topProducts = await db
    .select({
      title: bookings.productTitleSnapshot,
      bookings: count(bookings.id),
      revenue: sum(bookings.totalMinor),
    })
    .from(bookings)
    .where(paid)
    .groupBy(bookings.productTitleSnapshot)
    .orderBy(desc(count(bookings.id)))
    .limit(5);

  const topDestinations = await db
    .select({
      name: destinations.name,
      bookings: count(bookings.id),
      revenue: sum(bookings.totalMinor),
    })
    .from(bookings)
    .innerJoin(destinations, eq(destinations.id, bookings.destinationId))
    .where(paid)
    .groupBy(destinations.name)
    .orderBy(desc(count(bookings.id)))
    .limit(5);

  const topSuppliers = await db
    .select({
      name: suppliers.name,
      bookings: count(bookings.id),
      revenue: sum(bookings.totalMinor),
    })
    .from(bookings)
    .innerJoin(suppliers, eq(suppliers.id, bookings.supplierId))
    .where(paid)
    .groupBy(suppliers.name)
    .orderBy(desc(count(bookings.id)))
    .limit(5);

  const revenueByCurrency = await db
    .select({
      currency: bookings.currency,
      revenue: sum(bookings.totalMinor),
      bookings: count(bookings.id),
    })
    .from(bookings)
    .where(paid)
    .groupBy(bookings.currency)
    .orderBy(desc(sum(bookings.totalMinor)));

  const monthly = await db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${bookings.createdAt}), 'YYYY-MM')`,
      bookings: count(bookings.id),
      revenue: sum(bookings.totalMinor),
    })
    .from(bookings)
    .where(paid)
    .groupBy(sql`date_trunc('month', ${bookings.createdAt})`)
    .orderBy(asc(sql`date_trunc('month', ${bookings.createdAt})`))
    .limit(12);

  const [totals] = await db
    .select({ bookings: count(bookings.id), revenue: sum(bookings.totalMinor) })
    .from(bookings)
    .where(paid);

  const couponRows = await db
    .select({
      code: coupons.code,
      redemptions: count(couponRedemptions.id),
      discount: sum(couponRedemptions.amountMinor),
    })
    .from(couponRedemptions)
    .innerJoin(coupons, eq(coupons.id, couponRedemptions.couponId))
    .where(since ? gte(couponRedemptions.createdAt, since) : undefined)
    .groupBy(coupons.code)
    .orderBy(desc(count(couponRedemptions.id)))
    .limit(5);

  const [discountTotals] = await db
    .select({ discount: sum(couponRedemptions.amountMinor) })
    .from(couponRedemptions)
    .where(since ? gte(couponRedemptions.createdAt, since) : undefined);

  const currencies = revenueByCurrency.map((r) => ({
    currency: r.currency,
    revenue: Number(r.revenue ?? 0),
    bookings: Number(r.bookings),
  }));

  return {
    bookingsByStatus: byStatus.map((r) => ({ status: r.status, total: Number(r.total) })),
    topProducts: topProducts.map((r) => ({
      title: r.title,
      bookings: Number(r.bookings),
      revenue: Number(r.revenue ?? 0),
    })),
    topDestinations: topDestinations.map((r) => ({
      name: r.name,
      bookings: Number(r.bookings),
      revenue: Number(r.revenue ?? 0),
    })),
    topSuppliers: topSuppliers.map((r) => ({
      name: r.name,
      bookings: Number(r.bookings),
      revenue: Number(r.revenue ?? 0),
    })),
    revenueByCurrency: currencies,
    monthly: monthly.map((r) => ({
      month: r.month,
      bookings: Number(r.bookings),
      revenue: Number(r.revenue ?? 0),
    })),
    topCoupons: couponRows.map((r) => ({
      code: r.code,
      redemptions: Number(r.redemptions),
      discount: Number(r.discount ?? 0),
    })),
    discountGiven: Number(discountTotals?.discount ?? 0),
    rangeDays,
    paidBookings: Number(totals?.bookings ?? 0),
    currency: currencies[0]?.currency ?? 'EUR',
  };
}

export type AdminReviewRow = {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  authorName: string;
  locale: string;
  status: 'pending' | 'published' | 'rejected';
  supplierReply: string | null;
  createdAt: Date;
  bookingReference: string;
  productTitle: string;
  supplierName: string;
  productId: string;
};

export async function listReviews(): Promise<AdminReviewRow[]> {
  const db = getDb();
  return db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      authorName: reviews.authorName,
      locale: reviews.locale,
      status: reviews.status,
      supplierReply: reviews.supplierReply,
      createdAt: reviews.createdAt,
      bookingReference: bookings.reference,
      productTitle: bookings.productTitleSnapshot,
      supplierName: suppliers.name,
      productId: reviews.productId,
    })
    .from(reviews)
    .innerJoin(bookings, eq(bookings.id, reviews.bookingId))
    .innerJoin(suppliers, eq(suppliers.id, reviews.supplierId))
    .orderBy(desc(reviews.createdAt))
    .limit(100);
}

export async function reviewStats() {
  const db = getDb();
  const rows = await db
    .select({ status: reviews.status, total: count(reviews.id) })
    .from(reviews)
    .groupBy(reviews.status);

  const byStatus = new Map(rows.map((row) => [row.status, Number(row.total)]));
  return {
    total: rows.reduce((sum, row) => sum + Number(row.total), 0),
    pending: byStatus.get('pending') ?? 0,
    published: byStatus.get('published') ?? 0,
    rejected: byStatus.get('rejected') ?? 0,
  };
}

export type AdminNotificationRow = {
  id: string;
  template: string;
  recipient: string;
  locale: string;
  channel: string;
  attempts: number;
  sentAt: Date | null;
  failedReason: string | null;
  createdAt: Date;
  bookingReference: string | null;
};

export async function listNotifications(limit = 50): Promise<AdminNotificationRow[]> {
  const db = getDb();
  return db
    .select({
      id: notifications.id,
      template: notifications.template,
      recipient: notifications.recipient,
      locale: notifications.locale,
      channel: notifications.channel,
      attempts: notifications.attempts,
      sentAt: notifications.sentAt,
      failedReason: notifications.failedReason,
      createdAt: notifications.createdAt,
      bookingReference: bookings.reference,
    })
    .from(notifications)
    .leftJoin(bookings, eq(bookings.id, notifications.bookingId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function notificationStats() {
  const db = getDb();
  const rows = await db
    .select({
      pending: sql<number>`count(*) filter (where ${notifications.sentAt} is null and ${notifications.attempts} < 5)::int`,
      sent: sql<number>`count(*) filter (where ${notifications.sentAt} is not null)::int`,
      failed: sql<number>`count(*) filter (where ${notifications.sentAt} is null and ${notifications.attempts} >= 5)::int`,
    })
    .from(notifications);

  const row = rows[0];
  return {
    pending: Number(row?.pending ?? 0),
    sent: Number(row?.sent ?? 0),
    failed: Number(row?.failed ?? 0),
  };
}

export type AdminProductDetail = {
  id: string;
  slug: string;
  type: string;
  status: string;
  destinationId: string;
  destinationName: string;
  supplierId: string;
  supplierName: string;
  durationMinutes: number | null;
  minParticipants: number;
  maxParticipants: number;
  freeCancellationHours: number;
  instantConfirmation: boolean;
  meetingPoint: string | null;
  featured: boolean;
  updatedAt: Date;
  translation: {
    title: string;
    summary: string | null;
    description: string | null;
    highlights: string[];
    included: string[];
    excluded: string[];
    whatToBring: string[];
    state: string;
  } | null;
  options: Array<{
    id: string;
    code: string;
    name: string;
    durationMinutes: number | null;
    isActive: boolean;
    prices: Array<{
      id: string;
      audience: string;
      amountMinor: number;
      currency: string;
      per: string;
    }>;
  }>;
  media: Array<{ id: string; url: string; isCover: boolean; approved: boolean }>;
  translations: Array<{ locale: string; title: string; state: string; updatedAt: Date }>;
};

export async function getAdminProduct(id: string): Promise<AdminProductDetail | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: products.id,
      slug: products.slug,
      type: products.type,
      status: products.status,
      destinationId: products.destinationId,
      destinationName: destinations.name,
      supplierId: products.supplierId,
      supplierName: suppliers.name,
      durationMinutes: products.durationMinutes,
      minParticipants: products.minParticipants,
      maxParticipants: products.maxParticipants,
      freeCancellationHours: products.freeCancellationHours,
      instantConfirmation: products.instantConfirmation,
      meetingPoint: products.meetingPoint,
      featured: products.featured,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .innerJoin(destinations, eq(destinations.id, products.destinationId))
    .innerJoin(suppliers, eq(suppliers.id, products.supplierId))
    .where(eq(products.id, id))
    .limit(1);
  if (!row) return null;

  const [translation] = await db
    .select({
      title: productTranslations.title,
      summary: productTranslations.summary,
      description: productTranslations.description,
      highlights: productTranslations.highlights,
      included: productTranslations.included,
      excluded: productTranslations.excluded,
      whatToBring: productTranslations.whatToBring,
      state: productTranslations.state,
    })
    .from(productTranslations)
    .where(and(eq(productTranslations.productId, id), eq(productTranslations.locale, 'en')))
    .limit(1);

  const optionRows = await db
    .select({
      id: productOptions.id,
      code: productOptions.code,
      name: productOptions.name,
      durationMinutes: productOptions.durationMinutes,
      isActive: productOptions.isActive,
    })
    .from(productOptions)
    .where(eq(productOptions.productId, id))
    .orderBy(asc(productOptions.sortOrder), asc(productOptions.code));

  const priceRows = optionRows.length
    ? await db
        .select({
          id: priceRules.id,
          optionId: priceRules.optionId,
          audience: priceRules.audience,
          amountMinor: priceRules.amountMinor,
          currency: priceRules.currency,
          per: priceRules.per,
        })
        .from(priceRules)
        .where(
          inArray(
            priceRules.optionId,
            optionRows.map((option) => option.id),
          ),
        )
        .orderBy(asc(priceRules.amountMinor))
    : [];

  const media = await db
    .select({
      id: productMedia.id,
      url: productMedia.url,
      isCover: productMedia.isCover,
      approved: productMedia.approved,
    })
    .from(productMedia)
    .where(eq(productMedia.productId, id))
    .orderBy(desc(productMedia.isCover), asc(productMedia.sortOrder));

  const translations = await db
    .select({
      locale: productTranslations.locale,
      title: productTranslations.title,
      state: productTranslations.state,
      updatedAt: productTranslations.updatedAt,
    })
    .from(productTranslations)
    .where(eq(productTranslations.productId, id))
    .orderBy(asc(productTranslations.locale));

  return {
    ...row,
    translation: translation ?? null,
    options: optionRows.map((option) => ({
      ...option,
      prices: priceRows
        .filter((price) => price.optionId === option.id)
        .map(({ optionId: _optionId, ...price }) => price),
    })),
    media,
    translations,
  };
}

export async function adminDestinations() {
  const db = getDb();
  return db
    .select({ id: destinations.id, name: destinations.name, countryCode: destinations.countryCode })
    .from(destinations)
    .where(eq(destinations.status, 'active'))
    .orderBy(asc(destinations.name));
}
