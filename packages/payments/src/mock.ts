import { createHmac, randomUUID } from 'node:crypto';
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentProvider,
  RefundInput,
  RefundResult,
  WebhookEvent,
} from './types';

/**
 * مزوّد وهمي للتطوير والاختبارات.
 * - ينشئ دفعة ناجحة فورًا
 * - يوقّع الـ webhook بنفس سر التطوير
 * لا يُستخدم في الإنتاج أبدًا.
 */
export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock' as const;

  constructor(private readonly secret: string) {}

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const providerRef = `mock_${randomUUID().replaceAll('-', '').slice(0, 20)}`;
    return {
      provider: 'mock',
      providerRef,
      status: 'succeeded',
      raw: {
        id: providerRef,
        amount: input.amountMinor,
        currency: input.currency,
        reference: input.reference,
      },
    };
  }

  async refund(input: RefundInput): Promise<RefundResult> {
    return {
      providerRef: `mockrf_${randomUUID().replaceAll('-', '').slice(0, 18)}`,
      status: 'succeeded',
      raw: { original: input.providerRef, amount: input.amountMinor },
    };
  }

  async parseWebhook(
    rawBody: string,
    headers: Record<string, string | undefined>,
  ): Promise<WebhookEvent> {
    const signature = headers['x-mock-signature'];
    const expected = createHmac('sha256', this.secret).update(rawBody).digest('hex');
    if (!signature || signature !== expected) {
      throw new Error('Invalid mock webhook signature');
    }
    const payload = JSON.parse(rawBody) as {
      id?: string;
      type?: string;
      status?: string;
      providerRef?: string;
      amount?: number;
      currency?: string;
    };
    return {
      externalId: payload.id ?? randomUUID(),
      type: payload.type ?? 'payment.updated',
      providerRef: payload.providerRef ?? null,
      status: payload.status === 'succeeded' ? 'succeeded' : 'ignored',
      amountMinor: payload.amount,
      currency: payload.currency,
      raw: payload,
    };
  }
}

/** يوقّع جسم webhook للاختبارات المحلية */
export function signMockWebhook(secret: string, body: string): string {
  return createHmac('sha256', secret).update(body).digest('hex');
}
