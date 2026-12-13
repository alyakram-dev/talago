import { createHmac, timingSafeEqual } from 'node:crypto';
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentProvider,
  RefundInput,
  RefundResult,
  WebhookEvent,
} from './types';
import { PaymentConfigError } from './types';

const API = 'https://api.tap.company/v2';

type TapCharge = {
  id: string;
  status: string;
  amount?: number;
  currency?: string;
  reference?: { gateway?: string; payment?: string } | string;
  transaction?: { url?: string };
  metadata?: Record<string, string>;
};

function mapStatus(status: string): CreatePaymentResult['status'] {
  switch (status?.toUpperCase()) {
    case 'CAPTURED':
    case 'AUTHORIZED':
      return 'succeeded';
    case 'INITIATED':
    case 'IN_PROGRESS':
    case 'PENDING':
      return 'requires_action';
    case 'DECLINED':
    case 'CANCELLED':
    case 'FAILED':
    case 'VOID':
      return 'failed';
    default:
      return 'requires_action';
  }
}

/**
 * Tap Payments — المزوّد الأساسي.
 * Docs: https://developers.tap.company/reference/create-a-charge
 */
export class TapPaymentProvider implements PaymentProvider {
  readonly name = 'tap' as const;

  constructor(private readonly secretKey: string) {
    if (!secretKey) throw new PaymentConfigError('Tap secret key is missing');
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
    const json = (await res.json().catch(() => ({}))) as T & { errors?: unknown; message?: string };
    if (!res.ok) {
      throw new Error(
        `Tap API error ${res.status}: ${JSON.stringify(json.errors ?? json.message ?? json)}`,
      );
    }
    return json;
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const [firstName, ...rest] = input.customer.name.split(' ');
    const phone = input.customer.phone?.replace(/[^\d+]/g, '');

    const charge = await this.request<TapCharge>('/charges', {
      method: 'POST',
      body: JSON.stringify({
        amount: input.amountMinor / 100,
        currency: input.currency,
        customer_initiated: true,
        threeDSecure: true,
        save_card: false,
        description: input.description,
        reference: { payment: input.reference },
        metadata: { reference: input.reference, ...(input.metadata ?? {}) },
        receipt: { email: true, email_notifications: true },
        customer: {
          first_name: firstName || input.customer.name,
          last_name: rest.join(' ') || '-',
          email: input.customer.email,
          ...(phone
            ? {
                phone: {
                  country_code: '20',
                  number: phone.replace(/^\+?20/, '').replace(/^\+/, ''),
                },
              }
            : {}),
        },
        source: { id: 'src_all' },
        redirect: { url: input.returnUrl },
        post: { url: input.webhookUrl },
      }),
    });

    return {
      provider: 'tap',
      providerRef: charge.id,
      status: mapStatus(charge.status),
      redirectUrl: charge.transaction?.url,
      raw: charge as unknown as Record<string, unknown>,
    };
  }

  async refund(input: RefundInput): Promise<RefundResult> {
    const refund = await this.request<{ id: string; status: string }>('/refunds', {
      method: 'POST',
      body: JSON.stringify({
        charge_id: input.providerRef,
        amount: input.amountMinor / 100,
        currency: input.currency,
        reason: input.reason ?? 'customer_request',
      }),
    });
    return {
      providerRef: refund.id,
      status: refund.status?.toUpperCase() === 'SUCCEEDED' ? 'succeeded' : 'pending',
      raw: refund as unknown as Record<string, unknown>,
    };
  }

  async parseWebhook(
    rawBody: string,
    headers: Record<string, string | undefined>,
  ): Promise<WebhookEvent> {
    const received = headers.hashstring ?? headers.hash;
    const expected = createHmac('sha256', this.secretKey).update(rawBody).digest('hex');
    if (!received || !safeEqual(received, expected)) {
      throw new Error('Invalid Tap webhook signature');
    }
    const payload = JSON.parse(rawBody) as TapCharge & {
      type?: string;
    };
    const reference =
      typeof payload.reference === 'object' ? payload.reference?.payment : payload.reference;
    const status = mapStatus(payload.status);
    return {
      externalId: `${payload.id}:${payload.status}`,
      type: payload.type ?? 'charge.updated',
      providerRef: payload.id,
      status: status === 'succeeded' ? 'succeeded' : status === 'failed' ? 'failed' : 'pending',
      amountMinor: payload.amount != null ? Math.round(payload.amount * 100) : undefined,
      currency: payload.currency,
      raw: { ...payload, reference },
    };
  }
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}
