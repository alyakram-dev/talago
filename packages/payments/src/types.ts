/**
 * واجهة موحّدة لبوابات الدفع.
 * البداية: Tap، والاحتياطي Paymob، والمحلي mock للتطوير.
 * كل مبلغ integer في أصغر وحدة من العملة.
 */
export type PaymentProviderName = 'tap' | 'paymob' | 'mock';

export type PaymentCustomer = {
  name: string;
  email: string;
  phone?: string;
};

export type CreatePaymentInput = {
  amountMinor: number;
  currency: string;
  /** مرجع الحجز البشري TAL-XXXX */
  reference: string;
  description: string;
  customer: PaymentCustomer;
  returnUrl: string;
  webhookUrl: string;
  locale?: string;
  metadata?: Record<string, string>;
};

export type CreatePaymentResult = {
  provider: PaymentProviderName;
  providerRef: string;
  /** succeeded = تم الخصم فورًا، requires_action = يحتاج تحويل العميل */
  status: 'succeeded' | 'requires_action' | 'failed';
  redirectUrl?: string;
  raw?: Record<string, unknown>;
};

export type RefundInput = {
  providerRef: string;
  amountMinor: number;
  currency: string;
  reason?: string;
};

export type RefundResult = {
  providerRef: string;
  status: 'succeeded' | 'pending' | 'failed';
  raw?: Record<string, unknown>;
};

export type WebhookEvent = {
  externalId: string;
  type: string;
  providerRef: string | null;
  status: 'succeeded' | 'failed' | 'pending' | 'refunded' | 'ignored';
  amountMinor?: number;
  currency?: string;
  raw: Record<string, unknown>;
};

export interface PaymentProvider {
  readonly name: PaymentProviderName;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  refund(input: RefundInput): Promise<RefundResult>;
  /** يتحقق من التوقيع ويرجّع حدث موحّد. يرمي خطأ لو التوقيع غلط. */
  parseWebhook(rawBody: string, headers: Record<string, string | undefined>): Promise<WebhookEvent>;
}

export class PaymentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PaymentConfigError';
  }
}
