import { getLocale, getTranslations } from 'next-intl/server';
import { CartView } from '@/components/cart-view';
import { SimpleHeader } from '@/components/site-header';

export default async function CartPage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Cart')]);

  return (
    <main className="bg-[#f7f8f8]">
      <SimpleHeader />
      <div className="container py-10 lg:py-14">
        <h1 className="display text-4xl font-bold">{t('title')}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">{t('subtitle')}</p>
        <CartView locale={locale} />
      </div>
    </main>
  );
}
