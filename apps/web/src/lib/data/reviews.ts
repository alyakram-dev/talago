import 'server-only';
import { bookings, getDb, products, reviews } from '@talago/db';
import { and, desc, eq, isNull, or, sql } from 'drizzle-orm';

export type ProductReview = {
  id: string;
  authorName: string;
  authorCountry: string | null;
  rating: number;
  title: string | null;
  body: string | null;
  locale: string;
  supplierReply: string | null;
  supplierRepliedAt: Date | null;
  createdAt: Date;
};

export type ReviewableBooking = {
  id: string;
  reference: string;
  productTitle: string;
  serviceDate: string;
  image: string | null;
};

/** التقييمات المنشورة فقط — تظهر في صفحة المنتج */
export async function listPublishedReviews(
  productId: string,
  limit = 12,
): Promise<ProductReview[]> {
  try {
    const db = getDb();
    return await db
      .select({
        id: reviews.id,
        authorName: reviews.authorName,
        authorCountry: reviews.authorCountry,
        rating: reviews.rating,
        title: reviews.title,
        body: reviews.body,
        locale: reviews.locale,
        supplierReply: reviews.supplierReply,
        supplierRepliedAt: reviews.supplierRepliedAt,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .where(and(eq(reviews.productId, productId), eq(reviews.status, 'published')))
      .orderBy(desc(reviews.createdAt))
      .limit(limit);
  } catch (error) {
    console.error('[reviews] listPublishedReviews failed', error);
    return [];
  }
}

/** الحجوزات المكتملة التي لم يُقيَّمها العميل بعد */
export async function listReviewableBookings(input: {
  customerId?: string;
  email?: string;
}): Promise<ReviewableBooking[]> {
  const db = getDb();
  const customerId = input.customerId ? eq(bookings.customerId, input.customerId) : undefined;
  const email = input.email ? eq(bookings.customerEmail, input.email.toLowerCase()) : undefined;
  const customerCondition =
    customerId && email ? or(customerId, email) : (customerId ?? email ?? sql`false`);

  return db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      productTitle: bookings.productTitleSnapshot,
      serviceDate: bookings.serviceDate,
      image: sql<string | null>`(
        select pm.url from product_media pm
        where pm.product_id = ${bookings.productId} and pm.kind = 'image'
        order by pm.is_cover desc, pm.sort_order asc limit 1
      )`,
    })
    .from(bookings)
    .leftJoin(reviews, eq(reviews.bookingId, bookings.id))
    .where(and(customerCondition, eq(bookings.status, 'fulfilled'), isNull(reviews.id)))
    .orderBy(desc(bookings.serviceDate))
    .limit(20);
}

export type CreateReviewInput = {
  bookingId: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  locale: string;
  rating: number;
  title?: string;
  body?: string;
};

export type CreateReviewResult =
  | { ok: true; status: 'pending' | 'published' }
  | { ok: false; error: 'not_found' | 'not_eligible' | 'already' | 'invalid' };

/**
 * إنشاء تقييم لحجز مكتمل. يبدأ بحالة pending للمراجعة،
 * ويُحدَّث متوسط تقييم المنتج عند النشر عبر recomputeProductRating.
 */
export async function createReview(input: CreateReviewInput): Promise<CreateReviewResult> {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return { ok: false, error: 'invalid' };
  }
  const title = input.title?.trim().slice(0, 120) || null;
  const body = input.body?.trim().slice(0, 4000) || null;
  if (!body || body.length < 10) return { ok: false, error: 'invalid' };

  const db = getDb();
  const [booking] = await db
    .select({
      id: bookings.id,
      productId: bookings.productId,
      supplierId: bookings.supplierId,
      customerId: bookings.customerId,
      customerEmail: bookings.customerEmail,
      status: bookings.status,
      productTitle: bookings.productTitleSnapshot,
    })
    .from(bookings)
    .where(eq(bookings.id, input.bookingId))
    .limit(1);

  if (!booking) return { ok: false, error: 'not_found' };

  const ownsBooking =
    booking.customerId === input.customerId ||
    booking.customerEmail.toLowerCase() === input.customerEmail.toLowerCase();
  if (!ownsBooking) return { ok: false, error: 'not_found' };
  if (booking.status !== 'fulfilled') return { ok: false, error: 'not_eligible' };

  const [existing] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(eq(reviews.bookingId, booking.id))
    .limit(1);
  if (existing) return { ok: false, error: 'already' };

  try {
    await db.insert(reviews).values({
      bookingId: booking.id,
      productId: booking.productId,
      supplierId: booking.supplierId,
      customerId: input.customerId,
      authorName: input.customerName || 'TALAGO traveller',
      rating: input.rating,
      title,
      body,
      locale: input.locale,
      status: 'pending',
    });
  } catch {
    // قيد unique على booking_id يحمي من الإرسال المزدوج
    return { ok: false, error: 'already' };
  }

  return { ok: true, status: 'pending' };
}

/** إعادة حساب متوسط التقييم من التقييمات المنشورة فقط */
export async function recomputeProductRating(productId: string): Promise<void> {
  const db = getDb();
  const [row] = await db
    .select({
      average: sql<string | null>`avg(${reviews.rating})`,
      total: sql<number>`count(*)::int`,
    })
    .from(reviews)
    .where(and(eq(reviews.productId, productId), eq(reviews.status, 'published')));

  const total = Number(row?.total ?? 0);
  await db
    .update(products)
    .set({
      ratingAvg: total > 0 && row?.average ? Number(row.average).toFixed(2) : null,
      ratingCount: total,
      updatedAt: new Date(),
    })
    .where(eq(products.id, productId));
}
