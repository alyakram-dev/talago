import 'server-only';
import { randomInt, randomUUID } from 'node:crypto';
import type { CreateBookingInput } from '@talago/contracts';
import { createBookingSchema } from '@talago/contracts';
import {
  availabilitySlots,
  bookings,
  destinations,
  getDb,
  ledgerEntries,
  notifications,
  payments,
  priceRules,
  productOptions,
  products,
  productTranslations,
  settings,
  slotHolds,
  suppliers,
} from '@talago/db';
import { and, asc, desc, eq, gte, lte, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { loadPaymentProvider } from '@/lib/payments';

export type CheckoutQuote = {
  type: 'experience' | 'stay' | 'transfer';
  productId: string;
  optionId: string;
  slotId: string;
  supplierId: string;
  destinationId: string;
  productSlug: string;
  productTitle: string;
  optionName: string;
  destinationName: string;
  image: string | null;
  serviceDate: string;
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
  remaining: number;
};

export type QuoteError =
  | 'not_found'
  | 'sold_out'
  | 'invalid_option'
  | 'invalid_slot'
  | 'too_many_guests'
  | 'past_date'
  | 'closed';

export type QuoteResult = { ok: true; quote: CheckoutQuote } | { ok: false; error: QuoteError };

const pt = alias(productTranslations, 'pt');
const pte = alias(productTranslations, 'pt_en');

export async function getCheckoutQuote(input: {
  locale: string;
  productSlug: string;
  optionId: string;
  slotId: string;
  adults: number;
  children: number;
}): Promise<QuoteResult> {
  const db = getDb();
  const adults = Math.max(1, Math.min(50, Math.trunc(input.adults || 1)));
  const children = Math.max(0, Math.min(50, Math.trunc(input.children || 0)));
  const total = adults + children;

  const [row] = await db
    .select({
      type: products.type,
      productId: products.id,
      productSlug: products.slug,
      productTitle: sql<string>`coalesce(${pt.title}, ${pte.title}, ${products.slug})`,
      supplierId: products.supplierId,
      destinationId: products.destinationId,
      durationMinutes: products.durationMinutes,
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

  const [option] = await db
    .select({
      id: productOptions.id,
      name: productOptions.name,
      nameTranslations: productOptions.nameTranslations,
      durationMinutes: productOptions.durationMinutes,
      minParticipants: productOptions.minParticipants,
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

  const [slot] = await db
    .select()
    .from(availabilitySlots)
    .where(and(eq(availabilitySlots.id, input.slotId), eq(availabilitySlots.optionId, option.id)))
    .limit(1);

  if (!slot) return { ok: false, error: 'invalid_slot' };
  if (slot.isClosed) return { ok: false, error: 'closed' };

  const today = new Date().toISOString().slice(0, 10);
  if (slot.date < today) return { ok: false, error: 'past_date' };

  const maxParticipants = Math.min(
    row.maxParticipants,
    option.maxParticipants ?? row.maxParticipants,
  );
  if (total > maxParticipants) return { ok: false, error: 'too_many_guests' };

  const [holds] = await db
    .select({ total: sql<number>`coalesce(sum(${slotHolds.quantity}), 0)` })
    .from(slotHolds)
    .where(and(eq(slotHolds.slotId, slot.id), gte(slotHolds.expiresAt, new Date())));

  const remaining = Math.max(0, slot.capacity - slot.booked - Number(holds?.total ?? 0));
  if (remaining < total) return { ok: false, error: 'sold_out' };

  const prices = await db
    .select({
      audience: priceRules.audience,
      amountMinor: priceRules.amountMinor,
      currency: priceRules.currency,
    })
    .from(priceRules)
    .where(
      and(
        eq(priceRules.optionId, option.id),
        eq(priceRules.isActive, true),
        sql`${priceRules.audience} in ('adult','child')`,
        sql`(${priceRules.validFrom} is null or ${priceRules.validFrom} <= ${slot.date})`,
        sql`(${priceRules.validTo} is null or ${priceRules.validTo} >= ${slot.date})`,
        sql`${priceRules.minQuantity} <= ${total}`,
        sql`(${priceRules.maxQuantity} is null or ${priceRules.maxQuantity} >= ${total})`,
      ),
    )
    .orderBy(asc(priceRules.amountMinor));

  const adult = prices.find((p) => p.audience === 'adult');
  const child = prices.find((p) => p.audience === 'child');
  if (!adult) return { ok: false, error: 'not_found' };

  const adultMinor = Number(adult.amountMinor);
  const childMinor = child ? Number(child.amountMinor) : null;
  const totalMinor = adults * adultMinor + children * (childMinor ?? adultMinor);

  return {
    ok: true,
    quote: {
      type: row.type,
      productId: row.productId,
      optionId: option.id,
      slotId: slot.id,
      supplierId: row.supplierId,
      destinationId: row.destinationId,
      productSlug: row.productSlug,
      productTitle: row.productTitle,
      optionName: option.nameTranslations?.[input.locale] ?? option.name,
      destinationName: row.destinationName,
      image: row.image,
      serviceDate: slot.date,
      startTime: slot.startTime,
      durationMinutes: option.durationMinutes ?? row.durationMinutes,
      adults,
      children,
      adultMinor,
      childMinor,
      currency: adult.currency,
      totalMinor,
      commissionBps: row.commissionBps,
      freeCancellationHours: row.freeCancellationHours,
      instantConfirmation: row.instantConfirmation,
      maxParticipants,
      remaining,
    },
  };
}

const REF_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function bookingReference(): string {
  let out = '';
  for (let i = 0; i < 6; i++) out += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return `TAL-${out}`;
}

async function uniqueReference(): Promise<string> {
  const db = getDb();
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = bookingReference();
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

export type CreateBookingResult =
  | {
      ok: true;
      reference: string;
      redirectUrl: string | null;
      status: 'confirmed' | 'requires_action';
    }
  | { ok: false; error: string };

/**
 * إنشاء الحجز:
 * 1. قفل مؤقت للمقعد (hold) 15 دقيقة.
 * 2. حجز بحالة pending + snapshot للأسعار والسياسة.
 * 3. محاولة دفع عبر المزوّد الفعّال.
 * 4. لو نجح: تأكيد + قيود دفتر الأستاذ + إشعار في الـ outbox.
 * كل ده idempotent عبر idempotencyKey.
 */
export async function createBooking(
  rawInput: CreateBookingInput & { locale: string },
  options: { siteUrl: string; sessionId?: string; customerId?: string },
): Promise<CreateBookingResult> {
  const parsed = createBookingSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'invalid_input' };
  }
  const input = parsed.data;
  const db = getDb();

  const [existing] = await db
    .select({ reference: bookings.reference, status: bookings.status, id: bookings.id })
    .from(bookings)
    .where(eq(bookings.idempotencyKey, input.idempotencyKey))
    .limit(1);

  if (existing) {
    const payment = await latestPayment(existing.id);
    return {
      ok: true,
      reference: existing.reference,
      redirectUrl: payment?.redirectUrl ?? null,
      status: existing.status === 'confirmed' ? 'confirmed' : 'requires_action',
    };
  }

  const [productRow] = await db
    .select({ slug: products.slug })
    .from(products)
    .where(eq(products.id, input.productId))
    .limit(1);
  if (!productRow) return { ok: false, error: 'not_found' };

  const quoteResult = await getCheckoutQuote({
    locale: input.locale,
    productSlug: productRow.slug,
    optionId: input.optionId,
    slotId: input.slotId,
    adults: input.adults,
    children: input.children,
  });
  if (!quoteResult.ok) return { ok: false, error: quoteResult.error };
  const quote = quoteResult.quote;

  const reference = await uniqueReference();
  const holdMinutes = Number(await readNumberSetting('payments.holdMinutes', 15));
  const expiresAt = new Date(Date.now() + holdMinutes * 60_000);
  const commissionMinor = Math.round((quote.totalMinor * quote.commissionBps) / 10_000);
  const taxMinor = 0;
  const supplierAmountMinor = Math.max(0, quote.totalMinor - commissionMinor - taxMinor);

  const bookingId = await db.transaction(async (tx) => {
    // نظّف الـ holds المنتهية على نفس المقعد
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
    const totalGuests = quote.adults + quote.children;
    const free = (slotRow?.capacity ?? 0) - (slotRow?.booked ?? 0) - Number(holdAgg?.total ?? 0);
    if (free < totalGuests) throw new Error('sold_out');

    await tx.insert(slotHolds).values({
      slotId: quote.slotId,
      quantity: totalGuests,
      sessionId: options.sessionId ?? input.idempotencyKey,
      expiresAt,
    });

    const [created] = await tx
      .insert(bookings)
      .values({
        reference,
        idempotencyKey: input.idempotencyKey,
        customerId: options.customerId,
        customerEmail: input.customerEmail.toLowerCase(),
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        locale: input.locale,
        status: 'pending',
        productId: quote.productId,
        optionId: quote.optionId,
        destinationId: quote.destinationId,
        supplierId: quote.supplierId,
        slotId: quote.slotId,
        serviceDate: quote.serviceDate,
        startTime: quote.startTime,
        productTitleSnapshot: quote.productTitle,
        optionNameSnapshot: quote.optionName,
        currency: quote.currency,
        totalMinor: quote.totalMinor,
        commissionMinor,
        supplierAmountMinor,
        taxMinor,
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

    return created!.id;
  });

  // الدفع خارج الـ transaction — الشبكة لا تُحجز مع قفل الداتابيز.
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
      amountMinor: quote.totalMinor,
      currency: quote.currency,
      reference,
      description: `${quote.productTitle} — ${quote.serviceDate}`,
      customer: {
        name: input.customerName,
        email: input.customerEmail,
        phone: input.customerPhone,
      },
      returnUrl: `${options.siteUrl}/${input.locale}/booking/${reference}`,
      webhookUrl: `${options.siteUrl}/api/payments/webhook/${provider.name}`,
      locale: input.locale,
      metadata: { bookingReference: reference },
    });
  } catch (error) {
    paymentError = error instanceof Error ? error.message : 'payment_failed';
  }

  const [payment] = await db
    .insert(payments)
    .values({
      bookingId,
      provider: paymentResult?.provider ?? provider?.name ?? 'mock',
      providerRef: paymentResult?.providerRef ?? null,
      status:
        paymentResult?.status === 'succeeded'
          ? 'captured'
          : paymentResult?.status === 'requires_action'
            ? 'requires_action'
            : 'failed',
      amountMinor: quote.totalMinor,
      currency: quote.currency,
      rawPayload: paymentResult?.raw ?? (paymentError ? { error: paymentError } : undefined),
      capturedAt: paymentResult?.status === 'succeeded' ? new Date() : null,
    })
    .returning();

  const paymentId = payment?.id;

  if (paymentResult?.status === 'succeeded' && paymentId) {
    await confirmBooking(bookingId, paymentId);
    return { ok: true, reference, redirectUrl: null, status: 'confirmed' };
  }

  if (paymentResult?.status === 'requires_action' && paymentResult.redirectUrl) {
    await db
      .update(payments)
      .set({ rawPayload: { ...(paymentResult.raw ?? {}), redirectUrl: paymentResult.redirectUrl } })
      .where(eq(payments.id, paymentId as string));
    return {
      ok: true,
      reference,
      redirectUrl: paymentResult.redirectUrl,
      status: 'requires_action',
    };
  }

  return { ok: false, error: paymentError ?? 'payment_failed' };
}

async function readNumberSetting(key: string, fallback: number): Promise<number> {
  const db = getDb();
  const [row] = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  const value = row?.value;
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

async function readBooleanSetting(key: string, fallback: boolean): Promise<boolean> {
  const db = getDb();
  const [row] = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  const value = row?.value;
  return typeof value === 'boolean' ? value : fallback;
}

/** تأكيد الحجز بعد الدفع: المقعد + القيود + الطلب في الـ outbox */
export async function confirmBooking(bookingId: string, paymentId: string) {
  const db = getDb();
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  if (!booking || booking.status === 'confirmed' || booking.status === 'fulfilled') return;

  const voucherCode = `V-${booking.reference}`;
  const whatsappEnabled = booking.customerPhone
    ? await readBooleanSetting('notifications.whatsappEnabled', false)
    : false;
  const bookingUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/${booking.locale}/booking/${booking.reference}`;

  await db.transaction(async (tx) => {
    const transactionId = randomUUID();
    await tx
      .update(bookings)
      .set({
        status: 'confirmed',
        confirmedAt: new Date(),
        voucherCode,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId));

    if (booking.slotId) {
      await tx
        .update(availabilitySlots)
        .set({
          booked: sql`${availabilitySlots.booked} + ${booking.participants.reduce(
            (sum, p) => sum + p.quantity,
            0,
          )}`,
          updatedAt: new Date(),
        })
        .where(eq(availabilitySlots.id, booking.slotId));
      await tx.delete(slotHolds).where(eq(slotHolds.slotId, booking.slotId));
    }

    await tx.insert(ledgerEntries).values([
      {
        bookingId,
        paymentId,
        transactionId,
        account: 'gateway_clearing',
        amountMinor: booking.totalMinor,
        currency: booking.currency,
        description: `Payment received · ${booking.reference}`,
      },
      {
        bookingId,
        paymentId,
        transactionId,
        account: 'platform_revenue',
        amountMinor: -booking.commissionMinor,
        currency: booking.currency,
        description: `Commission · ${booking.reference}`,
      },
      {
        bookingId,
        paymentId,
        transactionId,
        account: 'supplier_payable',
        amountMinor: -booking.supplierAmountMinor,
        currency: booking.currency,
        description: `Supplier payable · ${booking.reference}`,
      },
      ...(booking.taxMinor > 0
        ? [
            {
              bookingId,
              paymentId,
              transactionId,
              account: 'tax_payable' as const,
              amountMinor: -booking.taxMinor,
              currency: booking.currency,
              description: `Tax · ${booking.reference}`,
            },
          ]
        : []),
    ]);

    const supplierContact = await tx
      .select({ email: suppliers.email, name: suppliers.name })
      .from(suppliers)
      .where(eq(suppliers.id, booking.supplierId))
      .limit(1);

    const outbox: Array<typeof notifications.$inferInsert> = [
      {
        bookingId,
        channel: 'email',
        template: 'booking_confirmed_customer',
        recipient: booking.customerEmail,
        locale: booking.locale,
        payload: {
          reference: booking.reference,
          voucherCode,
          productTitle: booking.productTitleSnapshot,
          serviceDate: booking.serviceDate,
          startTime: booking.startTime,
          totalMinor: booking.totalMinor,
          currency: booking.currency,
          discountMinor: booking.discountMinor,
          couponCode: booking.couponCode,
        },
      },
      {
        bookingId,
        channel: 'email',
        template: 'booking_confirmed_supplier',
        recipient: supplierContact[0]?.email ?? 'operations@talago.travel',
        locale: 'en',
        payload: {
          reference: booking.reference,
          productTitle: booking.productTitleSnapshot,
          serviceDate: booking.serviceDate,
          startTime: booking.startTime,
          participants: booking.participants,
        },
      },
    ];

    if (whatsappEnabled && booking.customerPhone) {
      outbox.push({
        bookingId,
        channel: 'whatsapp',
        template: 'booking_confirmed_whatsapp',
        recipient: booking.customerPhone,
        locale: booking.locale,
        payload: {
          reference: booking.reference,
          voucherCode,
          productTitle: booking.productTitleSnapshot,
          serviceDate: booking.serviceDate,
          startTime: booking.startTime,
          bookingUrl,
        },
      });
    }

    await tx.insert(notifications).values(outbox);
  });
}

async function latestPayment(bookingId: string) {
  const db = getDb();
  const [row] = await db
    .select({ redirectUrl: payments.rawPayload })
    .from(payments)
    .where(eq(payments.bookingId, bookingId))
    .orderBy(asc(payments.createdAt))
    .limit(1);
  const raw = row?.redirectUrl as { redirectUrl?: string } | undefined;
  return raw?.redirectUrl ? { redirectUrl: raw.redirectUrl } : null;
}

export async function getBookingByReference(reference: string) {
  const db = getDb();
  const [row] = await db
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
      totalMinor: bookings.totalMinor,
      discountMinor: bookings.discountMinor,
      couponCode: bookings.couponCode,
      currency: bookings.currency,
      voucherCode: bookings.voucherCode,
      cancellationPolicy: bookings.cancellationPolicy,
      createdAt: bookings.createdAt,
      destinationName: destinations.name,
      supplierName: suppliers.name,
      image: sql<string | null>`(
        select pm.url from product_media pm
        where pm.product_id = ${bookings.productId} and pm.kind = 'image'
        order by pm.is_cover desc, pm.sort_order asc limit 1
      )`,
    })
    .from(bookings)
    .innerJoin(destinations, eq(destinations.id, bookings.destinationId))
    .innerJoin(suppliers, eq(suppliers.id, bookings.supplierId))
    .where(eq(bookings.reference, reference))
    .limit(1);

  if (!row) return null;

  const paymentRows = await db
    .select({
      provider: payments.provider,
      status: payments.status,
      amountMinor: payments.amountMinor,
      rawPayload: payments.rawPayload,
      createdAt: payments.createdAt,
    })
    .from(payments)
    .where(eq(payments.bookingId, row.id))
    .orderBy(asc(payments.createdAt));

  const raw = paymentRows[0]?.rawPayload as { redirectUrl?: string } | undefined;

  return {
    ...row,
    paymentStatus: paymentRows[0]?.status ?? null,
    paymentProvider: paymentRows[0]?.provider ?? null,
    paymentRedirectUrl: raw?.redirectUrl ?? null,
  };
}

/** قائمة حجوزات العميل: بالمعرّف، أو بالإيميل لو حجز كضيف قبل إنشاء الحساب */
export async function listCustomerBookings(input: { customerId?: string; email?: string }) {
  const db = getDb();
  const customerId = input.customerId ? eq(bookings.customerId, input.customerId) : undefined;
  const email = input.email ? eq(bookings.customerEmail, input.email.toLowerCase()) : undefined;
  const condition =
    customerId && email ? or(customerId, email) : (customerId ?? email ?? sql`false`);

  return db
    .select({
      reference: bookings.reference,
      status: bookings.status,
      productTitle: bookings.productTitleSnapshot,
      serviceDate: bookings.serviceDate,
      startTime: bookings.startTime,
      totalMinor: bookings.totalMinor,
      discountMinor: bookings.discountMinor,
      couponCode: bookings.couponCode,
      currency: bookings.currency,
      voucherCode: bookings.voucherCode,
      createdAt: bookings.createdAt,
      image: sql<string | null>`(
        select pm.url from product_media pm
        where pm.product_id = ${bookings.productId} and pm.kind = 'image'
        order by pm.is_cover desc, pm.sort_order asc limit 1
      )`,
      destinationName: destinations.name,
    })
    .from(bookings)
    .innerJoin(destinations, eq(destinations.id, bookings.destinationId))
    .where(condition)
    .orderBy(desc(bookings.createdAt))
    .limit(50);
}
