import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('Common');
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-6 py-16">
      <div className="card max-w-lg p-8 text-center sm:p-10">
        <p className="eyebrow justify-center">404</p>
        <h1 className="mt-4 text-3xl sm:text-4xl">{t('notFoundTitle')}</h1>
        <p className="mt-4 leading-7 text-[var(--muted)]">{t('notFoundBody')}</p>
        <Link href="/" className="btn btn-primary mt-8">
          {t('goHome')}
        </Link>
      </div>
    </main>
  );
}
