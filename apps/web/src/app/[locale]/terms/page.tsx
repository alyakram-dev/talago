import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { LegalPage } from '@/components/legal-page';
import { languageAlternates } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getTranslations('Legal'), getLocale()]);
  return {
    title: t('termsTitle'),
    description: t('termsIntro'),
    alternates: languageAlternates('/terms', locale),
  };
}

export default function TermsPage() {
  return <LegalPage page="terms" />;
}
