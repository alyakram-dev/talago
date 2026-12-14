import { getLocale, getTranslations } from 'next-intl/server';
import { CartView } from '@/components/cart-view';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';

export default async function CartPage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Cart')]);

  return (
    <main id="main" className="flex min-h-screen flex-col bg-[#faf9f6]">
      <SimpleHeader />
      <div className="container flex-1 py-8 sm:py-10 lg:py-14">
        <h1 className="display text-[clamp(2rem,6vw,2.8rem)] font-bold">{t('title')}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)] sm:text-[15px]">{t('subtitle')}</p>
        <CartView locale={locale} />
      </div>
      <SiteFooter />
    </main>
  );
}
