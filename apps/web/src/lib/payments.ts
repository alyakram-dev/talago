import 'server-only';
import { getDb, settings } from '@talago/db';
import {
  MockPaymentProvider,
  type PaymentProvider,
  type PaymentProviderName,
  PaymobPaymentProvider,
  TapPaymentProvider,
} from '@talago/payments';
import { eq } from 'drizzle-orm';
import { decryptSecret } from '@/lib/crypto';

async function readSetting(key: string): Promise<unknown> {
  const db = getDb();
  const [row] = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return row?.value ?? null;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function mockProvider() {
  return new MockPaymentProvider(process.env.SESSION_SECRET ?? 'dev-mock-payment-secret');
}

/**
 * يبني مزوّدًا محدّدًا بالاسم إن كانت مفاتيحه متاحة.
 * يُستخدم في webhooks حتى نتحقق بتوقيع نفس المزوّد.
 */
export async function getPaymentProviderByName(
  name: PaymentProviderName,
): Promise<PaymentProvider | null> {
  if (name === 'mock') return mockProvider();

  if (name === 'tap') {
    const encrypted = str(await readSetting('payments.tap.secretKey'));
    if (!encrypted) return null;
    try {
      return new TapPaymentProvider(decryptSecret(encrypted));
    } catch {
      return null;
    }
  }

  const encrypted = str(await readSetting('payments.paymob.apiKey'));
  if (!encrypted) return null;
  try {
    return new PaymobPaymentProvider({
      apiKey: decryptSecret(encrypted),
      integrationId: process.env.PAYMOB_INTEGRATION_ID ?? '',
      iframeId: process.env.PAYMOB_IFRAME_ID ?? '',
      hmacSecret: process.env.PAYMOB_HMAC_SECRET ?? '',
    });
  } catch {
    return null;
  }
}

/**
 * يختار مزوّد الدفع الفعّال:
 * 1. المزوّد المختار من الأدمن لو مفتاحه موجود.
 * 2. الاحتياطي (Tap ← Paymob) لو الإعدادات ناقصة.
 * 3. mock خارج الإنتاج فقط.
 */
export async function loadPaymentProvider(): Promise<PaymentProvider> {
  const active = str(await readSetting('payments.activeProvider'));

  if (active === 'tap' || !active) {
    const tap = await getPaymentProviderByName('tap');
    if (tap) return tap;
  }
  if (active === 'paymob' || !active) {
    const paymob = await getPaymentProviderByName('paymob');
    if (paymob) return paymob;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('No payment provider is configured. Add Tap or Paymob keys in admin settings.');
  }

  return mockProvider();
}
