import { bookings, checkoutGroups, getDb, payments, webhookEvents } from '@talago/db';
import type { PaymentProviderName } from '@talago/payments';
import { eq } from 'drizzle-orm';
import { confirmBooking } from '@/lib/data/booking';
import { cancelCheckoutGroup, confirmCheckoutGroup } from '@/lib/data/cart';
import { getPaymentProviderByName } from '@/lib/payments';

const VALID: PaymentProviderName[] = ['tap', 'paymob', 'mock'];

/**
 * webhook من بوابة الدفع:
 * - التحقق من التوقيع أولًا.
 * - منع المعالجة المكررة عبر جدول webhook_events (unique provider+externalId).
 * - تأكيد الحجز عند النجاح.
 */
export async function POST(request: Request, context: { params: Promise<{ provider: string }> }) {
  const { provider: providerRaw } = await context.params;
  if (!VALID.includes(providerRaw as PaymentProviderName)) {
    return new Response('Unknown provider', { status: 404 });
  }
  const providerName = providerRaw as PaymentProviderName;

  const provider = await getPaymentProviderByName(providerName);
  if (!provider) {
    return new Response('Provider not configured', { status: 503 });
  }

  const rawBody = await request.text();
  const headers: Record<string, string | undefined> = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  let event: Awaited<ReturnType<typeof provider.parseWebhook>>;
  try {
    event = await provider.parseWebhook(rawBody, headers);
  } catch (error) {
    console.warn(
      `[webhook:${providerName}] signature rejected:`,
      error instanceof Error ? error.message : String(error),
    );
    return new Response('Invalid signature', { status: 401 });
  }

  const db = getDb();
  const [inserted] = await db
    .insert(webhookEvents)
    .values({
      provider: providerName,
      externalId: event.externalId,
      eventType: event.type,
      payload: event.raw,
    })
    .onConflictDoNothing()
    .returning();

  if (!inserted) {
    return Response.json({ ok: true, duplicate: true });
  }

  try {
    if (event.providerRef) {
      const [payment] = await db
        .select({
          id: payments.id,
          bookingId: payments.bookingId,
          checkoutGroupId: payments.checkoutGroupId,
        })
        .from(payments)
        .where(eq(payments.providerRef, event.providerRef))
        .limit(1);

      if (payment) {
        if (event.status === 'succeeded') {
          await db
            .update(payments)
            .set({ status: 'captured', capturedAt: new Date(), updatedAt: new Date() })
            .where(eq(payments.id, payment.id));
          if (payment.checkoutGroupId) {
            await confirmCheckoutGroup(payment.checkoutGroupId, payment.id);
          } else if (payment.bookingId) {
            await confirmBooking(payment.bookingId, payment.id);
          }
        } else if (event.status === 'failed') {
          await db
            .update(payments)
            .set({ status: 'failed', updatedAt: new Date() })
            .where(eq(payments.id, payment.id));
          if (payment.checkoutGroupId) {
            await db
              .update(checkoutGroups)
              .set({ status: 'failed', updatedAt: new Date() })
              .where(eq(checkoutGroups.id, payment.checkoutGroupId));
          }
        } else if (event.status === 'refunded') {
          await db
            .update(payments)
            .set({ status: 'refunded', updatedAt: new Date() })
            .where(eq(payments.id, payment.id));
          if (payment.checkoutGroupId) {
            await cancelCheckoutGroup(payment.checkoutGroupId, 'refunded via gateway');
          } else if (payment.bookingId) {
            await db
              .update(bookings)
              .set({
                status: 'cancelled_by_supplier',
                cancelledAt: new Date(),
                cancellationReason: 'refunded via gateway',
                updatedAt: new Date(),
              })
              .where(eq(bookings.id, payment.bookingId));
          }
        }
      }
    }

    await db
      .update(webhookEvents)
      .set({ processedAt: new Date() })
      .where(eq(webhookEvents.id, inserted.id));

    return Response.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'webhook processing failed';
    await db.update(webhookEvents).set({ error: message }).where(eq(webhookEvents.id, inserted.id));
    console.error(
      `[webhook:${providerName}]`,
      error instanceof Error ? error.message : String(error),
    );
    // نرجّع 200 حتى لا تعيد البوابة المحاولة على خطأ منطقي دائم.
    return Response.json({ ok: false, error: message });
  }
}
