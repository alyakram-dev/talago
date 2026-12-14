import { getLocale, getTranslations } from 'next-intl/server';
import { CartCheckout } from '@/components/cart-checkout';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';

export default async function CartCheckoutPage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Cart')]);

  return (
    <main id="main" className="flex min-h-screen flex-col bg-[#f7f8f8]">
      <SimpleHeader />
      <div className="container flex-1 py-8 sm:py-10 lg:py-14">
        <Link href="/cart" className="text-sm font-medium text-[var(--muted)] hover:text-[var(--deep)]">
          ← {t('backToCart')}
        </Link>
        <h1 className="display mt-3 text-[clamp(2rem,6vw,2.8rem)] font-bold">{t('checkoutTitle')}</h1>
        <CartCheckout locale={locale} />
      </div>
      <SiteFooter />
    </main>
  );
}
