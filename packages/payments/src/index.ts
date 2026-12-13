import { MockPaymentProvider } from './mock';
import { PaymobPaymentProvider } from './paymob';
import { TapPaymentProvider } from './tap';
import type { PaymentProvider, PaymentProviderName } from './types';

export { MockPaymentProvider, signMockWebhook } from './mock';
export { type PaymobConfig, PaymobPaymentProvider } from './paymob';
export { TapPaymentProvider } from './tap';
export * from './types';

export type ProviderConfig =
  | { name: 'mock'; secret: string }
  | { name: 'tap'; secretKey: string }
  | { name: 'paymob'; config: import('./paymob').PaymobConfig };

/**
 * ينشئ المزوّد المطلوب. لو الإعدادات ناقصة يرجّع null
 * عشان التطبيق يقدر يقع على المزوّد الاحتياطي بهدوء.
 */
export function createPaymentProvider(config: ProviderConfig): PaymentProvider | null {
  try {
    switch (config.name) {
      case 'mock':
        return new MockPaymentProvider(config.secret);
      case 'tap':
        return new TapPaymentProvider(config.secretKey);
      case 'paymob':
        return new PaymobPaymentProvider(config.config);
      default:
        return null;
    }
  } catch {
    return null;
  }
}

export const providerOrder: PaymentProviderName[] = ['tap', 'paymob', 'mock'];
