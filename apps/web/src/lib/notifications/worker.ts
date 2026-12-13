import 'server-only';
import { getDb, notifications } from '@talago/db';
import { createEmailTransport, renderNotification } from '@talago/notifications';
import { and, asc, eq, gte, isNull, lt, sql } from 'drizzle-orm';

const MAX_ATTEMPTS = 5;

export type QueueResult = {
  processed: number;
  sent: number;
  failed: number;
  skipped: number;
  transport: string;
  errors: Array<{ id: string; recipient: string; error: string }>;
};

function transportConfig() {
  return {
    resendApiKey: process.env.RESEND_API_KEY || undefined,
    from: process.env.EMAIL_FROM || 'TALAGO <bookings@talago.travel>',
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    allowConsole: process.env.NODE_ENV !== 'production',
  };
}

/**
 * يعالج دفعة من طابور الإشعارات. التصميم يتحمل إعادة التشغيل:
 * - كل محاولة تزيد attempts، وبعد 5 محاولات يتوقف الإرسال ويظهر reason في الأدمن.
 * - الإرسال الناجح يسجّل sentAt فيختفي من الطابور.
 */
export async function processNotificationQueue(limit = 25): Promise<QueueResult> {
  const db = getDb();
  const config = transportConfig();
  const transport = createEmailTransport(config);
  const rows = await db
    .select()
    .from(notifications)
    .where(
      and(
        isNull(notifications.sentAt),
        eq(notifications.channel, 'email'),
        lt(notifications.attempts, MAX_ATTEMPTS),
      ),
    )
    .orderBy(asc(notifications.createdAt))
    .limit(Math.min(Math.max(limit, 1), 100));

  const result: QueueResult = {
    processed: rows.length,
    sent: 0,
    failed: 0,
    skipped: 0,
    transport: transport.name,
    errors: [],
  };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  for (const row of rows) {
    try {
      const email = renderNotification(row.template, row.payload, row.locale, siteUrl);
      await transport.send({
        to: row.recipient,
        from: config.from,
        replyTo: config.replyTo,
        ...email,
      });

      await db
        .update(notifications)
        .set({
          sentAt: new Date(),
          attempts: sql`${notifications.attempts} + 1`,
          failedReason: null,
        })
        .where(eq(notifications.id, row.id));
      result.sent += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await db
        .update(notifications)
        .set({
          attempts: sql`${notifications.attempts} + 1`,
          failedReason: message.slice(0, 500),
        })
        .where(eq(notifications.id, row.id));
      result.failed += 1;
      result.errors.push({ id: row.id, recipient: row.recipient, error: message });
    }
  }

  return result;
}

/** إعادة محاولة الإشعارات التي استنفدت المحاولات */
export async function retryFailedNotifications(): Promise<number> {
  const db = getDb();
  const updated = await db
    .update(notifications)
    .set({ attempts: 0, failedReason: null })
    .where(
      and(
        isNull(notifications.sentAt),
        eq(notifications.channel, 'email'),
        gte(notifications.attempts, MAX_ATTEMPTS),
      ),
    )
    .returning();
  return updated.length;
}
