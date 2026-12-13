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

const API = 'https://accept.paymob.com/api';

export type PaymobConfig = {
  apiKey: string;
  integrationId: string;
  iframeId: string;
  hmacSecret: string;
};

type PaymobWebhookPayload = {
  type?: string;
  obj?: {
    id?: number;
    order?: { id?: number; merchant_order_id?: string };
    success?: boolean;
    pending?: boolean;
    amount_cents?: number;
    currency?: string;
    source_data?: { type?: string };
    data?: { message?: string };
  };
};

/** ترتيب الحقول المطلوب من Paymob لحساب الـ HMAC */
const HMAC_FIELDS = [
  'amount_cents',
  'created_at',
  'currency',
  'error_occured',
  'has_parent_transaction',
  'id',
  'integration_id',
  'is_3d_secure',
  'is_auth',
  'is_capture',
  'is_refunded',
  'is_standalone_payment',
  'is_voided',
  'order.id',
  'owner',
  'pending',
  'source_data.pan',
  'source_data.sub_type',
  'source_data.type',
  'success',
] as const;

function readPath(obj: Record<string, unknown>, path: string): string {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[key];
    return undefined;
  }, obj) as string;
}

/**
 * Paymob — المزوّد الاحتياطي (مصر/الشرق الأوسط).
 * يدعم البطاقات والمحافظ وفوري.
 * Docs: https://docs.paymob.com/docs/accept-standard-redirect
 */
export class PaymobPaymentProvider implements PaymentProvider {
  readonly name = 'paymob' as const;

  constructor(private readonly config: PaymobConfig) {
    if (!config.apiKey) throw new PaymentConfigError('Paymob API key is missing');
    if (!config.integrationId) throw new PaymentConfigError('Paymob integration ID is missing');
    if (!config.iframeId) throw new PaymentConfigError('Paymob iframe ID is missing');
  }

  private async request<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as T & { message?: string; detail?: string };
    if (!res.ok) {
      throw new Error(
        `Paymob API error ${res.status}: ${json.message ?? json.detail ?? JSON.stringify(json)}`,
      );
    }
    return json;
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const { token } = await this.request<{ token: string }>('/auth/tokens', {
      api_key: this.config.apiKey,
    });

    const order = await this.request<{ id: number }>('/ecommerce/orders', {
      auth_token: token,
      delivery_needed: false,
      amount_cents: input.amountMinor,
      currency: input.currency,
      merchant_order_id: input.reference,
      items: [
        {
          name: input.description,
          amount_cents: input.amountMinor,
          quantity: 1,
        },
      ],
    });

    const [firstName, ...rest] = input.customer.name.split(' ');
    const paymentKey = await this.request<{ token: string }>('/acceptance/payment_keys', {
      auth_token: token,
      amount_cents: input.amountMinor,
      expiration: 3600,
      order_id: order.id,
      currency: input.currency,
      integration_id: Number(this.config.integrationId),
      billing_data: {
        first_name: firstName || input.customer.name,
        last_name: rest.join(' ') || 'NA',
        email: input.customer.email,
        phone_number: input.customer.phone ?? 'NA',
        apartment: 'NA',
        floor: 'NA',
        street: 'NA',
        building: 'NA',
        shipping_method: 'NA',
        postal_code: 'NA',
        city: 'NA',
        country: 'EG',
        state: 'NA',
      },
    });

    return {
      provider: 'paymob',
      providerRef: String(order.id),
      status: 'requires_action',
      redirectUrl: `https://accept.paymob.com/api/acceptance/iframes/${this.config.iframeId}?payment_token=${paymentKey.token}`,
      raw: { orderId: order.id },
    };
  }

  async refund(input: RefundInput): Promise<RefundResult> {
    const { token } = await this.request<{ token: string }>('/auth/tokens', {
      api_key: this.config.apiKey,
    });
    const refund = await this.request<{ id: number; success: boolean }>(
      '/acceptance/void_refund/refund',
      {
        auth_token: token,
        transaction_id: input.providerRef,
        amount_cents: input.amountMinor,
      },
    );
    return {
      providerRef: String(refund.id),
      status: refund.success ? 'succeeded' : 'pending',
      raw: refund as unknown as Record<string, unknown>,
    };
  }

  async parseWebhook(
    rawBody: string,
    headers: Record<string, string | undefined>,
  ): Promise<WebhookEvent> {
    const received = headers['x-paymob-signature'] ?? headers['x-hmac-signature'];
    if (!received) throw new Error('Missing Paymob HMAC signature');

    const payload = JSON.parse(rawBody) as PaymobWebhookPayload;
    const obj = (payload.obj ?? {}) as Record<string, unknown>;
    const concatenated = HMAC_FIELDS.map((field) => readPath(obj, field) ?? '').join('');
    const expected = createHmac('sha512', this.config.hmacSecret)
      .update(concatenated)
      .digest('hex');

    const a = Buffer.from(received.toLowerCase());
    const b = Buffer.from(expected.toLowerCase());
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new Error('Invalid Paymob webhook signature');
    }

    const success = Boolean(obj.success);
    const pending = Boolean(obj.pending);
    const refunded = Boolean(obj.is_refunded);
    const orderId = (obj.order as { id?: number } | undefined)?.id;

    return {
      externalId: `${obj.id ?? 'unknown'}:${success ? 'success' : pending ? 'pending' : 'failed'}:${refunded ? 'refunded' : 'paid'}`,
      type: payload.type ?? 'TRANSACTION',
      providerRef: orderId != null ? String(orderId) : null,
      status: refunded ? 'refunded' : success ? 'succeeded' : pending ? 'pending' : 'failed',
      amountMinor: typeof obj.amount_cents === 'number' ? obj.amount_cents : undefined,
      currency: typeof obj.currency === 'string' ? obj.currency : undefined,
      raw: payload as unknown as Record<string, unknown>,
    };
  }
}
