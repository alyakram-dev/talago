import { getLocale, getTranslations } from 'next-intl/server';
import { CartCheckout } from '@/components/cart-checkout';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';

export default async function CartCheckoutPage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Cart')]);

  return (
    <main className="bg-[#f7f8f8]">
      <SimpleHeader />
      <div className="container py-10 lg:py-14">
        <Link href="/cart" className="text-sm text-[var(--muted)]">
          ← {t('backToCart')}
        </Link>
        <h1 className="display mt-3 text-4xl font-bold">{t('checkoutTitle')}</h1>
        <CartCheckout locale={locale} />
      </div>
    </main>
  );
}
