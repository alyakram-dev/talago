import 'server-only';
import {
  bookings,
  destinations,
  getDb,
  products,
  productTranslations,
  profiles,
  reviews,
  suppliers,
} from '@talago/db';
import { and, avg, count, desc, eq, gte, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { getSession, type SessionUser } from '@/lib/auth';

export type SupplierContext = {
  user: SessionUser;
  supplierId: string;
  supplierName: string;
};

/**
 * بوابة المورّد: المستخدم لازم يكون supplier.
 * في التطوير supplierId مش موجود في الكوكي، فبنجيبه من profiles بالإيميل.
 */
export async function requireSupplier(): Promise<SupplierContext> {
  const user = await getSession();
  if (!user || user.role !== 'supplier') {
    redirect('/login?next=/supplier');
  }

  const db = getDb();
  const [profile] = await db
    .select({ supplierId: profiles.supplierId })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  const supplierId = user.supplierId ?? profile?.supplierId ?? null;
  if (!supplierId) {
    redirect('/partner-pending');
  }

  const [supplier] = await db
    .select({ name: suppliers.name })
    .from(suppliers)
    .where(eq(suppliers.id, supplierId))
    .limit(1);

  return {
    user,
    supplierId,
    supplierName: supplier?.name ?? 'Partner',
  };
}

export async function supplierDashboard(supplierId: string) {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);

  const [productStats] = await db
    .select({
      total: count(products.id),
      published: sql<number>`count(*) filter (where ${products.status} = 'published')`,
      drafts: sql<number>`count(*) filter (where ${products.status} <> 'published')`,
    })
    .from(products)
    .where(eq(products.supplierId, supplierId));

  const [bookingStats] = await db
    .select({
      total: count(bookings.id),
      upcoming: sql<number>`count(*) filter (where ${bookings.serviceDate} >= ${today} and ${bookings.status} in ('confirmed','pending'))`,
      revenue: sql<number>`coalesce(sum(${bookings.supplierAmountMinor}) filter (where ${bookings.status} in ('confirmed','fulfilled')), 0)`,
      currency: sql<string>`coalesce(min(${bookings.currency}), 'EUR')`,
    })
    .from(bookings)
    .where(eq(bookings.supplierId, supplierId));

  const recent = await db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      status: bookings.status,
      customerName: bookings.customerName,
      productTitle: bookings.productTitleSnapshot,
      serviceDate: bookings.serviceDate,
      startTime: bookings.startTime,
      participants: bookings.participants,
      supplierAmountMinor: bookings.supplierAmountMinor,
      currency: bookings.currency,
      createdAt: bookings.createdAt,
    })
    .from(bookings)
    .where(eq(bookings.supplierId, supplierId))
    .orderBy(desc(bookings.createdAt))
    .limit(6);

  const [ratingStats] = await db
    .select({
      average: avg(reviews.rating),
      total: count(reviews.id),
    })
    .from(reviews)
    .innerJoin(products, eq(products.id, reviews.productId))
    .where(and(eq(products.supplierId, supplierId), eq(reviews.status, 'published')));

  return {
    products: productStats ?? { total: 0, published: 0, drafts: 0 },
    bookings: bookingStats ?? { total: 0, upcoming: 0, revenue: 0, currency: 'EUR' },
    rating: {
      average: ratingStats?.average ? Number(ratingStats.average) : 0,
      count: Number(ratingStats?.total ?? 0),
    },
    recent,
  };
}

export async function supplierProducts(supplierId: string) {
  const db = getDb();
  return db
    .select({
      id: products.id,
      slug: products.slug,
      status: products.status,
      type: products.type,
      durationMinutes: products.durationMinutes,
      featured: products.featured,
      updatedAt: products.updatedAt,
      destinationName: destinations.name,
      translations: count(productTranslations.productId),
      publishedTranslations: sql<number>`count(*) filter (where ${productTranslations.state} = 'published')`,
    })
    .from(products)
    .innerJoin(destinations, eq(destinations.id, products.destinationId))
    .leftJoin(productTranslations, eq(productTranslations.productId, products.id))
    .where(eq(products.supplierId, supplierId))
    .groupBy(products.id, destinations.name)
    .orderBy(desc(products.updatedAt));
}

export async function supplierBookings(supplierId: string, limit = 100) {
  const db = getDb();
  return db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      status: bookings.status,
      customerName: bookings.customerName,
      customerEmail: bookings.customerEmail,
      productTitle: bookings.productTitleSnapshot,
      optionName: bookings.optionNameSnapshot,
      serviceDate: bookings.serviceDate,
      startTime: bookings.startTime,
      participants: bookings.participants,
      supplierAmountMinor: bookings.supplierAmountMinor,
      totalMinor: bookings.totalMinor,
      currency: bookings.currency,
      createdAt: bookings.createdAt,
    })
    .from(bookings)
    .where(eq(bookings.supplierId, supplierId))
    .orderBy(desc(bookings.serviceDate))
    .limit(limit);
}

export async function supplierUpcoming(supplierId: string) {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  return db
    .select({
      reference: bookings.reference,
      productTitle: bookings.productTitleSnapshot,
      serviceDate: bookings.serviceDate,
      startTime: bookings.startTime,
      participants: bookings.participants,
      status: bookings.status,
    })
    .from(bookings)
    .where(
      and(
        eq(bookings.supplierId, supplierId),
        gte(bookings.serviceDate, today),
        sql`${bookings.status} in ('confirmed','pending')`,
      ),
    )
    .orderBy(bookings.serviceDate, bookings.startTime)
    .limit(8);
}

export type SupplierReviewRow = {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  authorName: string;
  locale: string;
  status: string;
  supplierReply: string | null;
  createdAt: Date;
  bookingReference: string;
  productTitle: string;
};

export async function supplierReviews(
  supplierId: string,
  limit = 100,
): Promise<SupplierReviewRow[]> {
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
    })
    .from(reviews)
    .innerJoin(bookings, eq(bookings.id, reviews.bookingId))
    .where(eq(reviews.supplierId, supplierId))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
}

export async function supplierReviewStats(supplierId: string) {
  const db = getDb();
  const [row] = await db
    .select({
      total: count(reviews.id),
      pending: sql<number>`count(*) filter (where ${reviews.status} = 'pending')`,
      published: sql<number>`count(*) filter (where ${reviews.status} = 'published')`,
      average: sql<
        number | null
      >`avg(${reviews.rating}) filter (where ${reviews.status} = 'published')`,
    })
    .from(reviews)
    .where(eq(reviews.supplierId, supplierId));

  return {
    total: Number(row?.total ?? 0),
    pending: Number(row?.pending ?? 0),
    published: Number(row?.published ?? 0),
    average: row?.average == null ? null : Number(row.average),
  };
}
