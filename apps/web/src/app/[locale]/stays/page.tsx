import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { ExperienceCard } from '@/components/experience-card';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';
import { listExperiences } from '@/lib/data/catalog';
import { languageAlternates } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Stays')]);
  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: languageAlternates('/stays', locale),
  };
}

export default async function StaysPage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Stays')]);
  const stays = await listExperiences(locale, { type: 'stay' });

  return (
    <main id="main" className="flex min-h-screen flex-col">
      <SimpleHeader />
      <section className="bg-[var(--deep)] py-12 text-white sm:py-16">
        <div className="container">
          <p className="eyebrow !text-[#ffad91]">{t('eyebrow')}</p>
          <h1 className="display mt-3 max-w-2xl text-[clamp(2.2rem,7vw,3.4rem)] font-bold leading-[1.05]">{t('title')}</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-white/75 sm:text-base">{t('subtitle')}</p>
        </div>
      </section>
      <section className="container flex-1 py-10 sm:py-14">
        {stays.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line)] bg-white px-6 py-16 text-center sm:py-20">
            <h2 className="font-bold">{t('emptyTitle')}</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{t('emptyText')}</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {stays.map((stay) => (
              <ExperienceCard key={stay.slug} experience={stay} basePath="/stays" />
            ))}
          </div>
        )}
      </section>
      <SiteFooter />
    </main>
  );
}
