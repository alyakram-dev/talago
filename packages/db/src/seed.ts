import { and, eq } from 'drizzle-orm';
import { getDb } from './client.js';
import * as schema from './schema/index.js';
import { type SeedProduct, seedProducts } from './seed-data.js';

/**
 * Seed قابل للتشغيل أكثر من مرة: كل كيان يتم البحث عنه بمفتاحه الطبيعي (slug/code) أولًا.
 * بيانات التواصل placeholder — تتغير من الأدمن.
 */
const db = getDb();

const LOCALES: (typeof schema.locales.$inferInsert)[] = [
  ['en', 'English', 'English'],
  ['de', 'German', 'Deutsch'],
  ['ru', 'Russian', 'Русский'],
  ['ar', 'Arabic', 'العربية'],
  ['pl', 'Polish', 'Polski'],
  ['cs', 'Czech', 'Čeština'],
  ['ro', 'Romanian', 'Română'],
  ['hy', 'Armenian', 'Հայերեն'],
  ['bg', 'Bulgarian', 'Български'],
  ['fr', 'French', 'Français'],
  ['it', 'Italian', 'Italiano'],
].map(([code, englishName, nativeName], i) => ({
  code: code!,
  englishName: englishName!,
  nativeName: nativeName!,
  direction: code === 'ar' ? 'rtl' : 'ltr',
  isActive: true,
  isDefault: code === 'en',
  autoPublish: false,
  sortOrder: i,
}));

const GLOSSARY: (typeof schema.glossary.$inferInsert)[] = [
  ...['de', 'ru', 'ar', 'pl', 'cs', 'ro', 'hy', 'bg', 'fr', 'it'].map((locale) => ({
    term: 'TALAGO',
    locale,
    translation: 'TALAGO',
    doNotTranslate: true,
  })),
  { term: 'Hurghada', locale: 'ru', translation: 'Хургада' },
  { term: 'Hurghada', locale: 'ar', translation: 'الغردقة' },
  { term: 'Sharm El Sheikh', locale: 'de', translation: 'Scharm El-Scheich' },
  { term: 'Sharm El Sheikh', locale: 'ru', translation: 'Шарм-эль-Шейх' },
  { term: 'Sharm El Sheikh', locale: 'ar', translation: 'شرم الشيخ' },
  { term: 'Marsa Alam', locale: 'ru', translation: 'Марса-Алам' },
  { term: 'Marsa Alam', locale: 'ar', translation: 'مرسى علم' },
  { term: 'Red Sea', locale: 'de', translation: 'Rotes Meer' },
  { term: 'Red Sea', locale: 'ru', translation: 'Красное море' },
  { term: 'Red Sea', locale: 'ar', translation: 'البحر الأحمر' },
];

async function upsertDestination(row: typeof schema.destinations.$inferInsert) {
  const [existing] = await db
    .select()
    .from(schema.destinations)
    .where(eq(schema.destinations.slug, row.slug));
  if (existing) return existing;
  const [created] = await db.insert(schema.destinations).values(row).returning();
  return created!;
}

async function upsertSupplier(row: typeof schema.suppliers.$inferInsert) {
  const [existing] = await db
    .select()
    .from(schema.suppliers)
    .where(eq(schema.suppliers.slug, row.slug));
  if (existing) return existing;
  const [created] = await db.insert(schema.suppliers).values(row).returning();
  return created!;
}

function nextDays(count: number): string[] {
  const out: string[] = [];
  const base = new Date();
  for (let i = 1; i <= count; i++) {
    const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + i));
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

async function upsertProduct(p: SeedProduct, supplierId: string, destinationId: string) {
  let [product] = await db.select().from(schema.products).where(eq(schema.products.slug, p.slug));
  if (!product) {
    [product] = await db
      .insert(schema.products)
      .values({
        ...p.product,
        slug: p.slug,
        supplierId,
        destinationId,
        status: 'published',
        publishedAt: new Date(),
      })
      .returning();
  }
  const productId = product!.id;

  for (const [locale, t] of Object.entries(p.translations)) {
    await db
      .insert(schema.productTranslations)
      .values({ ...t, productId, locale, state: locale === 'en' ? 'published' : 'reviewed' })
      .onConflictDoNothing();
  }

  const [media] = await db
    .select({ id: schema.productMedia.id })
    .from(schema.productMedia)
    .where(eq(schema.productMedia.productId, productId))
    .limit(1);
  if (!media) {
    await db.insert(schema.productMedia).values({
      productId,
      url: p.image,
      kind: 'image',
      altTranslations: Object.fromEntries(
        Object.entries(p.translations).map(([locale, t]) => [locale, t.title]),
      ),
      isCover: true,
      approved: true,
      sortOrder: 0,
    });
  }

  let [option] = await db
    .select()
    .from(schema.productOptions)
    .where(
      and(
        eq(schema.productOptions.productId, productId),
        eq(schema.productOptions.code, p.option.code),
      ),
    );
  if (!option) {
    [option] = await db
      .insert(schema.productOptions)
      .values({ ...p.option, productId })
      .returning();
    // الأسعار تُضاف مع الخيار فقط — لا نكررها عند إعادة التشغيل
    await db
      .insert(schema.priceRules)
      .values(
        p.prices.map((pr) => ({ ...pr, optionId: option!.id, per: pr.per ?? ('person' as const) })),
      );
  }

  let slots = 0;
  for (const date of nextDays(14)) {
    for (const s of p.slots) {
      const [existing] = await db
        .select({ id: schema.availabilitySlots.id })
        .from(schema.availabilitySlots)
        .where(
          and(
            eq(schema.availabilitySlots.optionId, option!.id),
            eq(schema.availabilitySlots.date, date),
            eq(schema.availabilitySlots.startTime, s.startTime),
          ),
        );
      if (existing) continue;
      await db.insert(schema.availabilitySlots).values({ ...s, optionId: option!.id, date });
      slots++;
    }
  }
  return { productId, newSlots: slots };
}

async function seed() {
  console.log('🌱 seeding TALAGO…');

  await db.insert(schema.locales).values(LOCALES).onConflictDoNothing();
  await db.insert(schema.glossary).values(GLOSSARY).onConflictDoNothing();
  console.log(`  ✔ ${LOCALES.length} locales, ${GLOSSARY.length} glossary terms`);

  const egypt = await upsertDestination({
    slug: 'egypt',
    name: 'Egypt',
    kind: 'country',
    countryCode: 'EG',
    currency: 'EUR',
    timezone: 'Africa/Cairo',
  });
  const cities = [
    { slug: 'hurghada', name: 'Hurghada', lat: '27.257895', lng: '33.811607', sortOrder: 1 },
    {
      slug: 'sharm-el-sheikh',
      name: 'Sharm El Sheikh',
      lat: '27.915817',
      lng: '34.329950',
      sortOrder: 2,
    },
    { slug: 'marsa-alam', name: 'Marsa Alam', lat: '25.065100', lng: '34.890600', sortOrder: 3 },
  ];
  const cityRows = [];
  for (const c of cities) {
    cityRows.push(
      await upsertDestination({
        ...c,
        parentId: egypt.id,
        kind: 'city',
        countryCode: 'EG',
        currency: 'EUR',
        timezone: 'Africa/Cairo',
      }),
    );
  }
  const hurghada = cityRows[0]!;
  await db
    .insert(schema.destinationTranslations)
    .values([
      {
        destinationId: hurghada.id,
        locale: 'en',
        name: 'Hurghada',
        intro: 'Coral reefs, desert adventures and year-round sun on the Red Sea coast.',
        state: 'published',
      },
      {
        destinationId: hurghada.id,
        locale: 'de',
        name: 'Hurghada',
        intro:
          'Korallenriffe, Wüstenabenteuer und ganzjährige Sonne an der Küste des Roten Meeres.',
        state: 'reviewed',
      },
      {
        destinationId: hurghada.id,
        locale: 'ru',
        name: 'Хургада',
        intro:
          'Коралловые рифы, приключения в пустыне и солнце круглый год на побережье Красного моря.',
        state: 'reviewed',
      },
      {
        destinationId: hurghada.id,
        locale: 'ar',
        name: 'الغردقة',
        intro: 'شعاب مرجانية ومغامرات صحراوية وشمس طوال العام على ساحل البحر الأحمر.',
        state: 'reviewed',
      },
    ])
    .onConflictDoNothing();
  console.log('  ✔ destinations: Egypt → Hurghada, Sharm El Sheikh, Marsa Alam');

  const talago = await upsertSupplier({
    type: 'own',
    status: 'active',
    name: 'TALAGO',
    slug: 'talago',
    legalName: 'TALAGO (company details to be set in admin)',
    email: 'ops@example.com',
    countryCode: 'EG',
    currency: 'EGP',
    commissionBps: 0,
    payoutDelayDays: 0,
  });
  console.log('  ✔ supplier: TALAGO (own, placeholder contact)');

  // حسابات التطوير — تُطابق DEV_USERS في apps/web/src/lib/auth.ts
  await db
    .insert(schema.profiles)
    .values([
      {
        id: '00000000-0000-4000-8000-000000000001',
        role: 'admin',
        fullName: 'TALAGO Admin',
        email: 'admin@talago.local',
        locale: 'en',
      },
      {
        id: '00000000-0000-4000-8000-000000000002',
        role: 'supplier',
        fullName: 'Hurghada Partner',
        email: 'supplier@talago.local',
        locale: 'en',
        supplierId: talago.id,
      },
      {
        id: '00000000-0000-4000-8000-000000000003',
        role: 'customer',
        fullName: 'Demo Traveller',
        email: 'traveller@talago.local',
        locale: 'en',
      },
    ])
    .onConflictDoNothing();
  console.log('  ✔ profiles: admin, supplier, customer (dev logins)');

  for (const p of seedProducts) {
    const { newSlots } = await upsertProduct(p, talago.id, hurghada.id);
    console.log(`  ✔ product: ${p.slug} (+${newSlots} slots)`);
  }

  const settings: (typeof schema.settings.$inferInsert)[] = [
    { key: 'platform.name', value: 'TALAGO' },
    { key: 'platform.defaultLocale', value: 'en' },
    { key: 'platform.defaultCurrency', value: 'EUR' },
    { key: 'platform.supportEmail', value: 'support@talago.travel' },
    { key: 'platform.commissionBps', value: 1500 },
    { key: 'company.legalName', value: '' },
    { key: 'company.registrationNumber', value: '' },
    { key: 'company.taxId', value: '' },
    { key: 'company.tourismLicense', value: '' },
    { key: 'company.address', value: '' },
    { key: 'payments.holdMinutes', value: 15 },
    { key: 'notifications.whatsappEnabled', value: false },
    { key: 'notifications.smsEnabled', value: false },
    { key: 'ai.translationEnabled', value: false },
    { key: 'ai.autoPublishTranslations', value: false },
  ];
  await db.insert(schema.settings).values(settings).onConflictDoNothing();
  console.log(`  ✔ ${settings.length} settings`);

  const couponsSeed: (typeof schema.coupons.$inferInsert)[] = [
    {
      code: 'WELCOME10',
      description: '10% off your first booking',
      type: 'percent',
      value: 10,
      scope: 'all',
      isActive: true,
    },
    {
      code: 'REDSEA25',
      description: '€25 off baskets over €150',
      type: 'fixed',
      value: 2500,
      currency: 'EUR',
      scope: 'all',
      minSubtotalMinor: 15000,
      isActive: true,
    },
  ];
  await db.insert(schema.coupons).values(couponsSeed).onConflictDoNothing();
  console.log(`  ✔ ${couponsSeed.length} discount codes`);

  console.log('✅ seed complete');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('✖ seed failed:', err);
    process.exit(1);
  });
