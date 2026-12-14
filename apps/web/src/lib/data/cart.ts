import 'server-only';
import { randomInt, randomUUID } from 'node:crypto';
import {
  availabilitySlots,
  bookings,
  checkoutGroups,
  couponRedemptions,
  coupons,
  destinations,
  getDb,
  payments,
  priceRules,
  productOptions,
  products,
  productTranslations,
  settings,
  slotHolds,
  suppliers,
} from '@talago/db';
import { and, asc, desc, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { confirmBooking, getCheckoutQuote } from '@/lib/data/booking';
import {
  distributeDiscount,
  evaluateCoupon,
  normalizeCouponCode,
  recordCouponRedemption,
} from '@/lib/data/coupons';
import { loadPaymentProvider } from '@/lib/payments';

const pt = alias(productTranslations, 'cart_pt');
const pte = alias(productTranslations, 'cart_pt_en');

export type CartQuoteInput = {
  type: 'experience' | 'stay';
  productSlug: string;
  optionId: string;
  slotId?: string | null;
  checkIn?: string | null;
  checkOut?: string | null;
  adults: number;
  children: number;
};

export type CartLineQuote = {
  type: 'experience' | 'stay';
  productId: string;
  optionId: string;
  slotId: string | null;
  productSlug: string;
  productTitle: string;
  optionName: string;
  destinationId: string;
  destinationName: string;
  supplierId: string;
  image: string | null;
  serviceDate: string;
  serviceEndDate: string | null;
  nights: number | null;
  startTime: string | null;
  durationMinutes: number | null;
  adults: number;
  children: number;
  adultMinor: number;
  childMinor: number | null;
  currency: string;
  totalMinor: number;
  commissionBps: number;
  freeCancellationHours: number;
  instantConfirmation: boolean;
  maxParticipants: number;
};

export type CartQuoteError =
  | 'not_found'
  | 'sold_out'
  | 'invalid_option'
  | 'invalid_slot'
  | 'too_many_guests'
  | 'past_date'
  | 'closed'
  | 'invalid_type'
  | 'invalid_dates'
  | 'too_many_nights'
  | 'empty_cart'
  | 'too_many_items'
  | 'currency_mismatch'
  | 'price_changed'
  | 'payment_failed'
  | 'coupon_not_found'
  | 'coupon_inactive'
  | 'coupon_expired'
  | 'coupon_not_started'
  | 'coupon_min_subtotal'
  | 'coupon_used_up'
  | 'coupon_scope'
  | 'coupon_currency';

export type CartLineResult =
  { ok: true; quote: CartLineQuote } | { ok: false; error: CartQuoteError; index: number };

function isoDate(value: string | null | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : value;
}

/** سعر الإقامة: سعر الليلة × عدد الليالي، مع التحقق من المنتج والخيار. */
async function getStayQuote(input: {
  locale: string;
  productSlug: string;
  optionId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
}): Promise<{ ok: true; quote: CartLineQuote } | { ok: false; error: CartQuoteError }> {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  if (input.checkIn < today) return { ok: false, error: 'past_date' };
  if (input.checkOut <= input.checkIn) return { ok: false, error: 'invalid_dates' };

  const nights = Math.round(
    (Date.parse(`${input.checkOut}T12:00:00Z`) - Date.parse(`${input.checkIn}T12:00:00Z`)) /
      86_400_000,
  );
  if (!Number.isFinite(nights) || nights < 1) return { ok: false, error: 'invalid_dates' };
  if (nights > 60) return { ok: false, error: 'too_many_nights' };

  const [row] = await db
    .select({
      type: products.type,
      productId: products.id,
      productSlug: products.slug,
      productTitle: sql<string>`coalesce(${pt.title}, ${pte.title}, ${products.slug})`,
      supplierId: products.supplierId,
      destinationId: products.destinationId,
      freeCancellationHours: products.freeCancellationHours,
      instantConfirmation: products.instantConfirmation,
      maxParticipants: products.maxParticipants,
      destinationName: destinations.name,
      commissionBps: suppliers.commissionBps,
      image: sql<string | null>`(
        select pm.url from product_media pm
        where pm.product_id = ${products.id} and pm.kind = 'image'
        order by pm.is_cover desc, pm.sort_order asc limit 1
      )`,
    })
    .from(products)
    .innerJoin(destinations, eq(destinations.id, products.destinationId))
    .innerJoin(suppliers, eq(suppliers.id, products.supplierId))
    .leftJoin(pt, and(eq(pt.productId, products.id), eq(pt.locale, input.locale)))
    .leftJoin(pte, and(eq(pte.productId, products.id), eq(pte.locale, 'en')))
    .where(and(eq(products.slug, input.productSlug), eq(products.status, 'published')))
    .limit(1);

  if (!row) return { ok: false, error: 'not_found' };
  if (row.type !== 'stay') return { ok: false, error: 'invalid_type' };

  const [option] = await db
    .select({
      id: productOptions.id,
      name: productOptions.name,
      nameTranslations: productOptions.nameTranslations,
      maxParticipants: productOptions.maxParticipants,
    })
    .from(productOptions)
    .where(
      and(
        eq(productOptions.id, input.optionId),
        eq(productOptions.productId, row.productId),
        eq(productOptions.isActive, true),
      ),
    )
    .limit(1);
  if (!option) return { ok: false, error: 'invalid_option' };

  const maxParticipants = Math.min(
    row.maxParticipants,
    option.maxParticipants ?? row.maxParticipants,
  );
  if (input.adults + input.children > maxParticipants) {
    return { ok: false, error: 'too_many_guests' };
  }

  const [price] = await db
    .select({
      amountMinor: priceRules.amountMinor,
      currency: priceRules.currency,
    })
    .from(priceRules)
    .where(
      and(
        eq(priceRules.optionId, option.id),
        eq(priceRules.isActive, true),
        eq(priceRules.audience, 'adult'),
        sql`(${priceRules.validFrom} is null or ${priceRules.validFrom} <= ${input.checkIn})`,
        sql`(${priceRules.validTo} is null or ${priceRules.validTo} >= ${input.checkIn})`,
      ),
    )
    .orderBy(asc(priceRules.amountMinor))
    .limit(1);
  if (!price) return { ok: false, error: 'not_found' };

  return {
    ok: true,
    quote: {
      type: 'stay',
      productId: row.productId,
      optionId: option.id,
      slotId: null,
      productSlug: row.productSlug,
      productTitle: row.productTitle,
      optionName: option.nameTranslations?.[input.locale] ?? option.name,
      destinationId: row.destinationId,
      destinationName: row.destinationName,
      supplierId: row.supplierId,
      image: row.image,
      serviceDate: input.checkIn,
      serviceEndDate: input.checkOut,
      nights,
      startTime: null,
      durationMinutes: null,
      adults: input.adults,
      children: input.children,
      adultMinor: Number(price.amountMinor),
      childMinor: null,
      currency: price.currency,
      totalMinor: Number(price.amountMinor) * nights,
      commissionBps: row.commissionBps,
      freeCancellationHours: row.freeCancellationHours,
      instantConfirmation: row.instantConfirmation,
      maxParticipants,
    },
  };
}

/**
 * تسعير عنصر سلة واحد على السيرفر — لا نثق بأسعار المتصفح أبدًا.
 */
export async function quoteCartLine(
  locale: string,
  item: CartQuoteInput,
  index = 0,
): Promise<CartLineResult> {
  const adults = Math.max(1, Math.min(50, Math.trunc(item.adults || 1)));
  const children = Math.max(0, Math.min(50, Math.trunc(item.children || 0)));

  if (item.type === 'stay') {
    const checkIn = isoDate(item.checkIn);
    const checkOut = isoDate(item.checkOut);
    if (!checkIn || !checkOut) return { ok: false, error: 'invalid_dates', index };
    const result = await getStayQuote({
      locale,
      productSlug: item.productSlug,
      optionId: item.optionId,
      checkIn,
      checkOut,
      adults,
      children,
    });
    return result.ok ? { ok: true, quote: result.quote } : { ...result, index };
  }

  const slotId = item.slotId ?? '';
  if (!slotId) return { ok: false, error: 'invalid_slot', index };
  const result = await getCheckoutQuote({
    locale,
    productSlug: item.productSlug,
    optionId: item.optionId,
    slotId,
    adults,
    children,
  });
  if (!result.ok) return { ok: false, error: result.error, index };
  if (result.quote.type !== 'experience') return { ok: false, error: 'invalid_type', index };
  const quote = result.quote;
  return {
    ok: true,
    quote: {
      type: 'experience',
      productId: quote.productId,
      optionId: quote.optionId,
      slotId: quote.slotId,
      productSlug: quote.productSlug,
      productTitle: quote.productTitle,
      optionName: quote.optionName,
      destinationId: quote.destinationId,
      destinationName: quote.destinationName,
      supplierId: quote.supplierId,
      image: quote.image,
      serviceDate: quote.serviceDate,
      serviceEndDate: null,
      nights: null,
      startTime: quote.startTime,
      durationMinutes: quote.durationMinutes,
      adults: quote.adults,
      children: quote.children,
      adultMinor: quote.adultMinor,
      childMinor: quote.childMinor,
      currency: quote.currency,
      totalMinor: quote.totalMinor,
      commissionBps: quote.commissionBps,
      freeCancellationHours: quote.freeCancellationHours,
      instantConfirmation: quote.instantConfirmation,
      maxParticipants: quote.maxParticipants,
    },
  };
}

const REF_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function shortCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) out += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return out;
}

async function uniqueGroupReference(): Promise<string> {
  const db = getDb();
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = `GRP-${shortCode()}`;
    const [existing] = await db
      .select({ id: checkoutGroups.id })
      .from(checkoutGroups)
      .where(eq(checkoutGroups.reference, candidate))
      .limit(1);
    if (!existing) return candidate;
  }
  return `GRP-${randomUUID().slice(0, 8).toUpperCase()}`;
}

async function uniqueBookingReference(): Promise<string> {
  const db = getDb();
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = `TAL-${shortCode()}`;
    const [existing] = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(eq(bookings.reference, candidate))
      .limit(1);
    if (!existing) return candidate;
  }
  return `TAL-${randomUUID().slice(0, 8).toUpperCase()}`;
}

function freeUntil(serviceDate: string, startTime: string | null, hours: number): string | null {
  if (!hours) return null;
  const time = startTime ?? '23:59:59';
  const start = new Date(`${serviceDate}T${time.length === 5 ? `${time}:00` : time}Z`);
  start.setUTCHours(start.getUTCHours() - hours);
  return start.toISOString();
}

async function readNumberSetting(key: string, fallback: number): Promise<number> {
  const db = getDb();
  const [row] = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  const value = row?.value;
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export type CreateCartCheckoutInput = {
  locale: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  specialRequests?: string;
  idempotencyKey: string;
  expectedTotalMinor?: number;
  couponCode?: string;
  items: CartQuoteInput[];
};

export type CreateCartCheckoutResult =
  | {
      ok: true;
      reference: string;
      bookingReferences: string[];
      redirectUrl: string | null;
      status: 'confirmed' | 'requires_action';
      totalMinor: number;
      discountMinor: number;
      currency: string;
    }
  | { ok: false; error: CartQuoteError | 'invalid_input' };

/**
 * دفعة واحدة لسلة كاملة:
 * 1. إعادة تسعير كل العناصر.
 * 2. إنشاء checkout group + حجز لكل عنصر (بنفس عملة الدفع).
 * 3. دفعة واحدة على المجموع.
 * 4. تأكيد كل الحجوزات عند النجاح، مع قيود وإشعارات لكل حجز.
 */
export async function createCartCheckout(
  input: CreateCartCheckoutInput,
  options: { siteUrl: string; sessionId?: string; customerId?: string },
): Promise<CreateCartCheckoutResult> {
  const name = input.customerName.trim();
  const email = input.customerEmail.trim().toLowerCase();
  if (name.length < 2 || name.length > 120) return { ok: false, error: 'invalid_input' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'invalid_input' };
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: 'empty_cart' };
  }
  if (input.items.length > 10) return { ok: false, error: 'too_many_items' };
  if (!input.idempotencyKey || input.idempotencyKey.length < 12) {
    return { ok: false, error: 'invalid_input' };
  }

  const db = getDb();

  const [existingGroup] = await db
    .select()
    .from(checkoutGroups)
    .where(eq(checkoutGroups.idempotencyKey, input.idempotencyKey))
    .limit(1);

  if (existingGroup) {
    const groupBookings = await db
      .select({ reference: bookings.reference })
      .from(bookings)
      .where(eq(bookings.checkoutGroupId, existingGroup.id));
    const [payment] = await db
      .select({ rawPayload: payments.rawPayload })
      .from(payments)
      .where(eq(payments.checkoutGroupId, existingGroup.id))
      .orderBy(asc(payments.createdAt))
      .limit(1);
    const raw = payment?.rawPayload as { redirectUrl?: string } | undefined;
    return {
      ok: true,
      reference: existingGroup.reference,
      bookingReferences: groupBookings.map((b) => b.reference),
      redirectUrl: raw?.redirectUrl ?? null,
      status: existingGroup.status === 'paid' ? 'confirmed' : 'requires_action',
      totalMinor: existingGroup.totalMinor,
      discountMinor: existingGroup.discountMinor,
      currency: existingGroup.currency,
    };
  }

  const quotes: CartLineQuote[] = [];
  for (let index = 0; index < input.items.length; index++) {
    const result = await quoteCartLine(input.locale, input.items[index]!, index);
    if (!result.ok) return { ok: false, error: result.error };
    quotes.push(result.quote);
  }

  const currency = quotes[0]!.currency;
  if (quotes.some((quote) => quote.currency !== currency)) {
    return { ok: false, error: 'currency_mismatch' };
  }

  const subtotalMinor = quotes.reduce((sum, quote) => sum + quote.totalMinor, 0);

  let coupon: { id: string; code: string; discountMinor: number } | null = null;
  if (input.couponCode && normalizeCouponCode(input.couponCode)) {
    const evaluation = await evaluateCoupon({
      code: input.couponCode,
      subtotalMinor,
      currency,
      hasExperience: quotes.some((quote) => quote.type === 'experience'),
      hasStay: quotes.some((quote) => quote.type === 'stay'),
    });
    if (!evaluation.ok) return { ok: false, error: `coupon_${evaluation.error}` };
    if (evaluation.discountMinor > 0) {
      coupon = {
        id: evaluation.couponId,
        code: evaluation.code,
        discountMinor: evaluation.discountMinor,
      };
    }
  }

  const discountMinor = coupon?.discountMinor ?? 0;
  const totalMinor = subtotalMinor - discountMinor;
  const discountShares = distributeDiscount(
    quotes.map((quote) => quote.totalMinor),
    discountMinor,
  );

  if (
    typeof input.expectedTotalMinor === 'number' &&
    Number.isFinite(input.expectedTotalMinor) &&
    input.expectedTotalMinor !== totalMinor
  ) {
    return { ok: false, error: 'price_changed' };
  }

  const reference = await uniqueGroupReference();
  const holdMinutes = Number(await readNumberSetting('payments.holdMinutes', 15));
  const expiresAt = new Date(Date.now() + holdMinutes * 60_000);
  // تُولَّد قبل فتح الـ transaction لأن الاتصال بقاعدة PGlite واحد.
  const preparedReferences: string[] = [];
  for (let i = 0; i < quotes.length; i++) {
    preparedReferences.push(await uniqueBookingReference());
  }

  let created: { groupId: string; bookingIds: string[]; bookingReferences: string[] };
  try {
    created = await db.transaction(async (tx) => {
      const [group] = await tx
        .insert(checkoutGroups)
        .values({
          reference,
          customerId: options.customerId,
          customerEmail: email,
          customerName: name,
          customerPhone: input.customerPhone,
          locale: input.locale,
          status: 'pending',
          currency,
          totalMinor,
          discountMinor,
          couponCode: coupon?.code ?? null,
          idempotencyKey: input.idempotencyKey,
          specialRequests: input.specialRequests,
        })
        .returning();
      const groupId = group!.id;
      const bookingIds: string[] = [];
      const groupBookingReferences: string[] = [];

      let bookingIndex = 0;
      for (const quote of quotes) {
        if (quote.type === 'experience' && quote.slotId) {
          await tx
            .delete(slotHolds)
            .where(and(eq(slotHolds.slotId, quote.slotId), lte(slotHolds.expiresAt, new Date())));

          const [holdAgg] = await tx
            .select({ total: sql<number>`coalesce(sum(${slotHolds.quantity}), 0)` })
            .from(slotHolds)
            .where(and(eq(slotHolds.slotId, quote.slotId), gte(slotHolds.expiresAt, new Date())));

          const [slotRow] = await tx
            .select({ capacity: availabilitySlots.capacity, booked: availabilitySlots.booked })
            .from(availabilitySlots)
            .where(eq(availabilitySlots.id, quote.slotId))
            .limit(1);
          const guests = quote.adults + quote.children;
          const free =
            (slotRow?.capacity ?? 0) - (slotRow?.booked ?? 0) - Number(holdAgg?.total ?? 0);
          if (free < guests) throw new Error('sold_out');

          await tx.insert(slotHolds).values({
            slotId: quote.slotId,
            quantity: guests,
            sessionId: options.sessionId ?? input.idempotencyKey,
            expiresAt,
          });
        }

        const bookingReference = preparedReferences[bookingIndex]!;
        const lineDiscount = discountShares[bookingIndex] ?? 0;
        bookingIndex += 1;
        const lineTotalMinor = quote.totalMinor - lineDiscount;
        const commissionMinor = Math.round((lineTotalMinor * quote.commissionBps) / 10_000);
        const supplierAmountMinor = Math.max(0, lineTotalMinor - commissionMinor);

        const [booking] = await tx
          .insert(bookings)
          .values({
            reference: bookingReference,
            checkoutGroupId: groupId,
            customerId: options.customerId,
            customerEmail: email,
            customerName: name,
            customerPhone: input.customerPhone,
            locale: input.locale,
            status: 'pending',
            productId: quote.productId,
            optionId: quote.optionId,
            destinationId: quote.destinationId,
            supplierId: quote.supplierId,
            slotId: quote.slotId,
            serviceDate: quote.serviceDate,
            serviceEndDate: quote.serviceEndDate,
            nights: quote.nights,
            startTime: quote.startTime,
            productTitleSnapshot: quote.productTitle,
            optionNameSnapshot: quote.optionName,
            currency: quote.currency,
            totalMinor: lineTotalMinor,
            discountMinor: lineDiscount,
            couponCode: coupon?.code ?? null,
            commissionMinor,
            supplierAmountMinor,
            taxMinor: 0,
            cancellationPolicy: {
              freeUntil: freeUntil(quote.serviceDate, quote.startTime, quote.freeCancellationHours),
              penaltyPercentAfter: 100,
            },
            participants: [
              { audience: 'adult', quantity: quote.adults, unitPriceMinor: quote.adultMinor },
              ...(quote.children > 0
                ? [
                    {
                      audience: 'child',
                      quantity: quote.children,
                      unitPriceMinor: quote.childMinor ?? quote.adultMinor,
                    },
                  ]
                : []),
            ],
            specialRequests: input.specialRequests,
          })
          .returning();

        bookingIds.push(booking!.id);
        groupBookingReferences.push(bookingReference);
      }

      if (coupon) {
        const [updated] = await tx
          .update(coupons)
          .set({
            redemptionsCount: sql`${coupons.redemptionsCount} + 1`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(coupons.id, coupon.id),
              eq(coupons.isActive, true),
              sql`(${coupons.maxRedemptions} is null or ${coupons.redemptionsCount} < ${coupons.maxRedemptions})`,
            ),
          )
          .returning();
        if (!updated) throw new Error('coupon_used_up');

        await tx.insert(couponRedemptions).values({
          couponId: coupon.id,
          checkoutGroupId: groupId,
          codeSnapshot: coupon.code,
          customerEmail: email,
          amountMinor: coupon.discountMinor,
          currency,
        });
      }

      return { groupId, bookingIds, bookingReferences: groupBookingReferences };
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'sold_out') {
      return { ok: false, error: 'sold_out' };
    }
    if (error instanceof Error && error.message === 'coupon_used_up') {
      return { ok: false, error: 'coupon_used_up' };
    }
    const cause = (error as { cause?: unknown })?.cause;
    console.error(
      '[cart] checkout transaction failed:',
      error instanceof Error ? error.message : String(error),
      cause instanceof Error ? `| ${cause.message}` : '',
    );
    return { ok: false, error: 'payment_failed' };
  }

  let provider = null as Awaited<ReturnType<typeof loadPaymentProvider>> | null;
  let paymentResult: {
    provider: 'tap' | 'paymob' | 'mock';
    status: 'succeeded' | 'requires_action' | 'failed';
    providerRef: string;
    redirectUrl?: string;
    raw?: Record<string, unknown>;
  } | null = null;
  let paymentError: string | null = null;

  try {
    provider = await loadPaymentProvider();
    paymentResult = await provider.createPayment({
      amountMinor: totalMinor,
      currency,
      reference,
      description: `TALAGO basket · ${quotes.length} item${quotes.length > 1 ? 's' : ''}`,
      customer: { name, email, phone: input.customerPhone },
      returnUrl: `${options.siteUrl}/${input.locale}/booking/group/${reference}`,
      webhookUrl: `${options.siteUrl}/api/payments/webhook/${provider.name}`,
      locale: input.locale,
      metadata: {
        checkoutGroupReference: reference,
        bookingReferences: created.bookingReferences.join(','),
      },
    });
  } catch (error) {
    paymentError = error instanceof Error ? error.message : 'payment_failed';
  }

  const [payment] = await db
    .insert(payments)
    .values({
      checkoutGroupId: created.groupId,
      provider: paymentResult?.provider ?? provider?.name ?? 'mock',
      providerRef: paymentResult?.providerRef ?? null,
      status:
        paymentResult?.status === 'succeeded'
          ? 'captured'
          : paymentResult?.status === 'requires_action'
            ? 'requires_action'
            : 'failed',
      amountMinor: totalMinor,
      currency,
      rawPayload: paymentResult?.raw ?? (paymentError ? { error: paymentError } : undefined),
      capturedAt: paymentResult?.status === 'succeeded' ? new Date() : null,
    })
    .returning();

  if (paymentResult?.status === 'succeeded' && payment?.id) {
    await db
      .update(checkoutGroups)
      .set({ status: 'paid', updatedAt: new Date() })
      .where(eq(checkoutGroups.id, created.groupId));
    for (const bookingId of created.bookingIds) {
      await confirmBooking(bookingId, payment.id);
    }
    return {
      ok: true,
      reference,
      bookingReferences: created.bookingReferences,
      redirectUrl: null,
      status: 'confirmed',
      totalMinor,
      discountMinor,
      currency,
    };
  }

  if (paymentResult?.status === 'requires_action' && paymentResult.redirectUrl && payment?.id) {
    await db
      .update(payments)
      .set({ rawPayload: { ...(paymentResult.raw ?? {}), redirectUrl: paymentResult.redirectUrl } })
      .where(eq(payments.id, payment.id));
    await db
      .update(checkoutGroups)
      .set({ status: 'requires_action', updatedAt: new Date() })
      .where(eq(checkoutGroups.id, created.groupId));
    return {
      ok: true,
      reference,
      bookingReferences: created.bookingReferences,
      redirectUrl: paymentResult.redirectUrl,
      status: 'requires_action',
      totalMinor,
      discountMinor,
      currency,
    };
  }

  await db
    .update(checkoutGroups)
    .set({ status: 'failed', updatedAt: new Date() })
    .where(eq(checkoutGroups.id, created.groupId));
  return { ok: false, error: 'payment_failed' };
}

/** كل حجوزات سلة واحدة — لصفحة تأكيد المجموعة. */
export async function getCheckoutGroupByReference(reference: string) {
  const db = getDb();
  const [group] = await db
    .select()
    .from(checkoutGroups)
    .where(eq(checkoutGroups.reference, reference))
    .limit(1);
  if (!group) return null;

  const rows = await db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      status: bookings.status,
      productTitle: bookings.productTitleSnapshot,
      optionName: bookings.optionNameSnapshot,
      serviceDate: bookings.serviceDate,
      serviceEndDate: bookings.serviceEndDate,
      nights: bookings.nights,
      startTime: bookings.startTime,
      participants: bookings.participants,
      totalMinor: bookings.totalMinor,
      currency: bookings.currency,
      voucherCode: bookings.voucherCode,
      productSlug: products.slug,
      type: products.type,
      destinationName: destinations.name,
      image: sql<string | null>`(
        select pm.url from product_media pm
        where pm.product_id = ${bookings.productId} and pm.kind = 'image'
        order by pm.is_cover desc, pm.sort_order asc limit 1
      )`,
    })
    .from(bookings)
    .innerJoin(products, eq(products.id, bookings.productId))
    .innerJoin(destinations, eq(destinations.id, bookings.destinationId))
    .where(eq(bookings.checkoutGroupId, group.id))
    .orderBy(asc(bookings.createdAt));

  const [payment] = await db
    .select({
      provider: payments.provider,
      status: payments.status,
      rawPayload: payments.rawPayload,
    })
    .from(payments)
    .where(eq(payments.checkoutGroupId, group.id))
    .orderBy(asc(payments.createdAt))
    .limit(1);
  const raw = payment?.rawPayload as { redirectUrl?: string } | undefined;

  return {
    ...group,
    bookings: rows,
    paymentProvider: payment?.provider ?? null,
    paymentStatus: payment?.status ?? null,
    paymentRedirectUrl: raw?.redirectUrl ?? null,
  };
}

/** آخر الحجوزات في مجموعة — يُستخدم في الـ webhook للتأكيد الجماعي. */
export async function confirmCheckoutGroup(groupId: string, paymentId: string) {
  const db = getDb();
  const rows = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(eq(bookings.checkoutGroupId, groupId));

  for (const row of rows) {
    await confirmBooking(row.id, paymentId);
  }

  await db
    .update(checkoutGroups)
    .set({ status: 'paid', updatedAt: new Date() })
    .where(eq(checkoutGroups.id, groupId));
}

export async function cancelCheckoutGroup(groupId: string, reason: string) {
  const db = getDb();
  await db
    .update(bookings)
    .set({
      status: 'cancelled_by_supplier',
      cancelledAt: new Date(),
      cancellationReason: reason,
      updatedAt: new Date(),
    })
    .where(eq(bookings.checkoutGroupId, groupId));
  await db
    .update(checkoutGroups)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(eq(checkoutGroups.id, groupId));
}

export type CustomerBasket = {
  reference: string;
  status: string;
  totalMinor: number;
  discountMinor: number;
  couponCode: string | null;
  currency: string;
  createdAt: Date;
  items: Array<{
    reference: string;
    title: string;
    image: string | null;
    serviceDate: string;
    serviceEndDate: string | null;
    nights: number | null;
    type: 'experience' | 'stay' | 'transfer';
    totalMinor: number;
  }>;
};

/** سلات العميل الكاملة (المجموعة + عناصرها) — للحساب الشخصي */
export async function listCustomerBaskets(input: {
  customerId?: string;
  email?: string;
}): Promise<CustomerBasket[]> {
  const db = getDb();
  const condition = input.customerId
    ? eq(checkoutGroups.customerId, input.customerId)
    : input.email
      ? eq(checkoutGroups.customerEmail, input.email.toLowerCase())
      : sql`false`;

  const groups = await db
    .select({
      id: checkoutGroups.id,
      reference: checkoutGroups.reference,
      status: checkoutGroups.status,
      totalMinor: checkoutGroups.totalMinor,
      discountMinor: checkoutGroups.discountMinor,
      couponCode: checkoutGroups.couponCode,
      currency: checkoutGroups.currency,
      createdAt: checkoutGroups.createdAt,
    })
    .from(checkoutGroups)
    .where(condition)
    .orderBy(desc(checkoutGroups.createdAt))
    .limit(20);

  if (groups.length === 0) return [];

  const items = await db
    .select({
      checkoutGroupId: bookings.checkoutGroupId,
      reference: bookings.reference,
      title: bookings.productTitleSnapshot,
      serviceDate: bookings.serviceDate,
      serviceEndDate: bookings.serviceEndDate,
      nights: bookings.nights,
      totalMinor: bookings.totalMinor,
      type: products.type,
      image: sql<string | null>`(
        select pm.url from product_media pm
        where pm.product_id = ${bookings.productId} and pm.kind = 'image'
        order by pm.is_cover desc, pm.sort_order asc limit 1
      )`,
    })
    .from(bookings)
    .innerJoin(products, eq(products.id, bookings.productId))
    .where(
      inArray(
        bookings.checkoutGroupId,
        groups.map((group) => group.id),
      ),
    )
    .orderBy(asc(bookings.createdAt));

  return groups.map((group) => ({
    reference: group.reference,
    status: group.status,
    totalMinor: group.totalMinor,
    discountMinor: group.discountMinor,
    couponCode: group.couponCode,
    currency: group.currency,
    createdAt: group.createdAt,
    items: items
      .filter((item) => item.checkoutGroupId === group.id)
      .map((item) => ({
        reference: item.reference,
        title: item.title,
        image: item.image,
        serviceDate: item.serviceDate,
        serviceEndDate: item.serviceEndDate,
        nights: item.nights,
        type: item.type,
        totalMinor: item.totalMinor,
      })),
  }));
}
