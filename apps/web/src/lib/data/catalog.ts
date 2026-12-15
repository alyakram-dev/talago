import 'server-only';
import {
  availabilitySlots,
  destinations,
  destinationTranslations,
  getDb,
  priceRules,
  productMedia,
  productOptions,
  products,
  productTranslations,
} from '@talago/db';
import { and, asc, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

export const FALLBACK_LOCALE = 'en';

export type CatalogExperience = {
  slug: string;
  type: 'experience' | 'stay' | 'transfer';
  title: string;
  summary: string;
  description: string;
  image: string;
  price: number;
  currency: string;
  pricePer: 'person' | 'night';
  duration: number;
  featured?: boolean;
  tags: string[];
  destinationName: string;
  rating: number;
  ratingCount: number;
};

export type ExperienceOption = {
  id: string;
  code: string;
  name: string;
  durationMinutes: number | null;
  prices: Array<{ audience: string; amountMinor: number; currency: string }>;
};

export type ExperienceSlot = {
  id: string;
  optionId: string;
  date: string;
  startTime: string | null;
  capacity: number;
  booked: number;
  remaining: number;
};

export type ExperienceDetail = CatalogExperience & {
  id: string;
  highlights: string[];
  included: string[];
  excluded: string[];
  whatToBring: string[];
  meetingPoint: string | null;
  freeCancellationHours: number;
  instantConfirmation: boolean;
  minParticipants: number;
  maxParticipants: number;
  options: ExperienceOption[];
  slots: ExperienceSlot[];
};

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1539650116574-75c0c6d73f6e?auto=format&fit=crop&w=1200&q=85';

const t = alias(productTranslations, 'pt');
const te = alias(productTranslations, 'pt_en');
const dt = alias(destinationTranslations, 'dt');
const dte = alias(destinationTranslations, 'dt_en');

function baseSelect(locale: string) {
  const db = getDb();
  const rows = db
    .select({
      id: products.id,
      slug: products.slug,
      type: products.type,
      durationMinutes: products.durationMinutes,
      featured: products.featured,
      ratingAvg: products.ratingAvg,
      ratingCount: products.ratingCount,
      destinationSlug: destinations.slug,
      destinationName: sql<string>`coalesce(${dt.name}, ${dte.name}, ${destinations.name})`,
      title: sql<string>`coalesce(${t.title}, ${te.title}, ${products.slug})`,
      summary: sql<string | null>`coalesce(${t.summary}, ${te.summary})`,
      description: sql<string | null>`coalesce(${t.description}, ${te.description})`,
      highlights: sql<string[]>`coalesce(${t.highlights}, ${te.highlights}, '[]'::jsonb)`,
      image: sql<string | null>`(
        select pm.url from product_media pm
        where pm.product_id = ${products.id} and pm.kind = 'image'
        order by pm.is_cover desc, pm.sort_order asc limit 1
      )`,
      priceMinor: sql<number>`coalesce((
        select min(pr.amount_minor)
        from price_rules pr
        join product_options po on po.id = pr.option_id
        where po.product_id = ${products.id} and pr.is_active and pr.audience = 'adult'
      ), 0)`,
      currency: sql<string>`coalesce((
        select pr.currency from price_rules pr
        join product_options po on po.id = pr.option_id
        where po.product_id = ${products.id}
        order by pr.amount_minor asc limit 1
      ), 'EUR')`,
      pricePer: sql<string>`coalesce((
        select pr.per from price_rules pr
        join product_options po on po.id = pr.option_id
        where po.product_id = ${products.id} and pr.audience = 'adult'
        order by pr.amount_minor asc limit 1
      ), 'person')`,
    })
    .from(products)
    .innerJoin(destinations, eq(destinations.id, products.destinationId))
    .leftJoin(t, and(eq(t.productId, products.id), eq(t.locale, locale)))
    .leftJoin(te, and(eq(te.productId, products.id), eq(te.locale, FALLBACK_LOCALE)))
    .leftJoin(dt, and(eq(dt.destinationId, destinations.id), eq(dt.locale, locale)))
    .leftJoin(dte, and(eq(dte.destinationId, destinations.id), eq(dte.locale, FALLBACK_LOCALE)));
  return { db, rows };
}

function toCard(row: {
  slug: string;
  type: 'experience' | 'stay' | 'transfer';
  title: string;
  summary: string | null;
  description: string | null;
  image: string | null;
  priceMinor: number;
  currency: string;
  pricePer: string;
  durationMinutes: number | null;
  featured: boolean;
  highlights: string[];
  destinationName: string;
  ratingAvg: string | null;
  ratingCount: number;
}): CatalogExperience {
  return {
    slug: row.slug,
    type: row.type,
    title: row.title,
    summary: row.summary ?? '',
    description: row.description ?? '',
    image: row.image ?? FALLBACK_IMAGE,
    price: Math.round(Number(row.priceMinor) / 100),
    currency: row.currency,
    pricePer: row.pricePer === 'night' ? 'night' : 'person',
    duration: Math.max(1, Math.round((row.durationMinutes ?? 120) / 60)),
    featured: row.featured,
    tags: (row.highlights ?? []).slice(0, 3),
    destinationName: row.destinationName,
    rating: Number(row.ratingAvg ?? 0),
    ratingCount: row.ratingCount,
  };
}

export async function listExperiences(
  locale: string,
  options: {
    destinationSlug?: string;
    featuredOnly?: boolean;
    limit?: number;
    type?: 'experience' | 'stay' | 'transfer';
    search?: string;
    maxPrice?: number;
    sort?: 'recommended' | 'price_asc' | 'price_desc' | 'rating';
  } = {},
): Promise<CatalogExperience[]> {
  try {
    return await listExperiencesInner(locale, options);
  } catch (error) {
    console.error('[catalog] listExperiences failed', error);
    return [];
  }
}

async function listExperiencesInner(
  locale: string,
  options: {
    destinationSlug?: string;
    featuredOnly?: boolean;
    limit?: number;
    type?: 'experience' | 'stay' | 'transfer';
    search?: string;
    maxPrice?: number;
    sort?: 'recommended' | 'price_asc' | 'price_desc' | 'rating';
  } = {},
): Promise<CatalogExperience[]> {
  const { rows } = baseSelect(locale);
  const conditions = [
    eq(products.status, 'published'),
    eq(products.type, options.type ?? 'experience'),
  ];
  if (options.destinationSlug) conditions.push(eq(destinations.slug, options.destinationSlug));
  if (options.featuredOnly) conditions.push(eq(products.featured, true));

  const query = rows.where(and(...conditions)).orderBy(asc(products.sortOrder), asc(products.id));
  const result = await query;
  let cards = result.map(toCard);

  const needle = options.search?.trim().toLowerCase();
  if (needle) {
    cards = cards.filter((card) =>
      [card.title, card.summary, card.description, card.destinationName, ...card.tags]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }
  const maxPrice = options.maxPrice;
  if (typeof maxPrice === 'number' && Number.isFinite(maxPrice)) {
    cards = cards.filter((card) => card.price <= maxPrice);
  }

  switch (options.sort) {
    case 'price_asc':
      cards.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      cards.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      cards.sort((a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount);
      break;
    default:
      break;
  }

  return options.limit ? cards.slice(0, options.limit) : cards;
}

export async function getExperienceDetail(
  locale: string,
  slug: string,
): Promise<ExperienceDetail | null> {
  try {
    return await getExperienceDetailInner(locale, slug);
  } catch (error) {
    console.error('[catalog] getExperienceDetail failed', error);
    return null;
  }
}

async function getExperienceDetailInner(
  locale: string,
  slug: string,
): Promise<ExperienceDetail | null> {
  const { db, rows } = baseSelect(locale);
  const [row] = await rows
    .where(and(eq(products.status, 'published'), eq(products.slug, slug)))
    .orderBy(asc(products.sortOrder))
    .limit(1);
  if (!row) return null;

  const [full] = await db
    .select({
      meetingPoint: products.meetingPoint,
      freeCancellationHours: products.freeCancellationHours,
      instantConfirmation: products.instantConfirmation,
      minParticipants: products.minParticipants,
      maxParticipants: products.maxParticipants,
      included: sql<string[]>`coalesce(${t.included}, ${te.included}, '[]'::jsonb)`,
      excluded: sql<string[]>`coalesce(${t.excluded}, ${te.excluded}, '[]'::jsonb)`,
      whatToBring: sql<string[]>`coalesce(${t.whatToBring}, ${te.whatToBring}, '[]'::jsonb)`,
      highlights: sql<string[]>`coalesce(${t.highlights}, ${te.highlights}, '[]'::jsonb)`,
    })
    .from(products)
    .leftJoin(t, and(eq(t.productId, products.id), eq(t.locale, locale)))
    .leftJoin(te, and(eq(te.productId, products.id), eq(te.locale, FALLBACK_LOCALE)))
    .where(eq(products.id, row.id))
    .limit(1);

  const optionRows = await db
    .select({
      id: productOptions.id,
      code: productOptions.code,
      name: productOptions.name,
      nameTranslations: productOptions.nameTranslations,
      durationMinutes: productOptions.durationMinutes,
    })
    .from(productOptions)
    .where(and(eq(productOptions.productId, row.id), eq(productOptions.isActive, true)))
    .orderBy(asc(productOptions.sortOrder), asc(productOptions.code));

  const optionIds = optionRows.map((o) => o.id);
  const priceRows = optionIds.length
    ? await db
        .select({
          optionId: priceRules.optionId,
          audience: priceRules.audience,
          amountMinor: priceRules.amountMinor,
          currency: priceRules.currency,
        })
        .from(priceRules)
        .where(and(eq(priceRules.isActive, true), inArray(priceRules.optionId, optionIds)))
        .orderBy(asc(priceRules.amountMinor))
    : [];

  const today = new Date().toISOString().slice(0, 10);
  const slotRows = optionIds.length
    ? await db
        .select({
          id: availabilitySlots.id,
          optionId: availabilitySlots.optionId,
          date: availabilitySlots.date,
          startTime: availabilitySlots.startTime,
          capacity: availabilitySlots.capacity,
          booked: availabilitySlots.booked,
        })
        .from(availabilitySlots)
        .where(
          and(
            eq(availabilitySlots.isClosed, false),
            gte(availabilitySlots.date, today),
            inArray(availabilitySlots.optionId, optionIds),
          ),
        )
        .orderBy(asc(availabilitySlots.date), asc(availabilitySlots.startTime))
        .limit(60)
    : [];

  const options: ExperienceOption[] = optionRows.map((o) => ({
    id: o.id,
    code: o.code,
    name: o.nameTranslations?.[locale] ?? o.name,
    durationMinutes: o.durationMinutes,
    prices: priceRows
      .filter((p) => p.optionId === o.id)
      .map((p) => ({ audience: p.audience, amountMinor: p.amountMinor, currency: p.currency })),
  }));

  const slots: ExperienceSlot[] = slotRows.map((s) => ({
    id: s.id,
    optionId: s.optionId,
    date: s.date,
    startTime: s.startTime,
    capacity: s.capacity,
    booked: s.booked,
    remaining: Math.max(0, s.capacity - s.booked),
  }));

  return {
    ...toCard(row),
    id: row.id,
    highlights: full?.highlights ?? (row.highlights as string[]) ?? [],
    included: full?.included ?? [],
    excluded: full?.excluded ?? [],
    whatToBring: full?.whatToBring ?? [],
    meetingPoint: full?.meetingPoint ?? null,
    freeCancellationHours: full?.freeCancellationHours ?? 24,
    instantConfirmation: full?.instantConfirmation ?? true,
    minParticipants: full?.minParticipants ?? 1,
    maxParticipants: full?.maxParticipants ?? 20,
    options,
    slots,
  };
}

export type DestinationSummary = {
  slug: string;
  name: string;
  countryCode: string;
  heroImage: string | null;
  intro: string | null;
  productCount: number;
};

export async function listDestinations(locale: string): Promise<DestinationSummary[]> {
  try {
    return await listDestinationsInner(locale);
  } catch (error) {
    console.error('[catalog] listDestinations failed', error);
    return [];
  }
}

async function listDestinationsInner(locale: string): Promise<DestinationSummary[]> {
  const db = getDb();
  const rows = await db
    .select({
      slug: destinations.slug,
      name: sql<string>`coalesce(${dt.name}, ${dte.name}, ${destinations.name})`,
      countryCode: destinations.countryCode,
      heroImage: destinations.heroImage,
      intro: sql<string | null>`coalesce(${dt.intro}, ${dte.intro})`,
      productCount: sql<number>`(
        select count(*) from products p
        where p.destination_id = ${destinations.id} and p.status = 'published'
      )`,
    })
    .from(destinations)
    .leftJoin(dt, and(eq(dt.destinationId, destinations.id), eq(dt.locale, locale)))
    .leftJoin(dte, and(eq(dte.destinationId, destinations.id), eq(dte.locale, FALLBACK_LOCALE)))
    .where(eq(destinations.status, 'active'))
    .orderBy(asc(destinations.sortOrder), asc(destinations.name));
  return rows.map((r) => ({ ...r, productCount: Number(r.productCount) }));
}

export async function getDestination(locale: string, slug: string) {
  try {
    return await getDestinationInner(locale, slug);
  } catch (error) {
    console.error('[catalog] getDestination failed', error);
    return null;
  }
}

async function getDestinationInner(locale: string, slug: string) {
  const all = await listDestinations(locale);
  return all.find((d) => d.slug === slug) ?? null;
}

/** كل المنتجات المنشورة مع نوعها — للـ sitemap */
export async function publishedProducts(): Promise<
  Array<{ slug: string; type: 'experience' | 'stay' | 'transfer' }>
> {
  const db = getDb();
  return db
    .select({ slug: products.slug, type: products.type })
    .from(products)
    .where(eq(products.status, 'published'))
    .orderBy(desc(products.sortOrder));
}

/** آخر المنتجات المنشورة — للاستخدام في لوحة الأدمن والـ sitemap */
export async function publishedProductSlugs(): Promise<string[]> {
  const db = getDb();
  const rows = await db
    .select({ slug: products.slug })
    .from(products)
    .where(eq(products.status, 'published'))
    .orderBy(desc(products.sortOrder));
  return rows.map((r) => r.slug);
}
