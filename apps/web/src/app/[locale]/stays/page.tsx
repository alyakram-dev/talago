import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { ExperienceCard } from '@/components/experience-card';
import { SimpleHeader } from '@/components/site-header';
import { listExperiences } from '@/lib/data/catalog';
import { languageAlternates } from '@/lib/seo';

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
    <main>
      <SimpleHeader />
      <section className="bg-[var(--deep)] py-16 text-white">
        <div className="container">
          <p className="text-sm uppercase tracking-[.2em] text-[#ffad91]">{t('eyebrow')}</p>
          <h1 className="display mt-3 max-w-2xl text-5xl font-bold">{t('title')}</h1>
          <p className="mt-4 max-w-xl text-white/70">{t('subtitle')}</p>
        </div>
      </section>
      <section className="container py-14">
        {stays.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line)] bg-white py-20 text-center">
            <h2 className="font-bold">{t('emptyTitle')}</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{t('emptyText')}</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {stays.map((stay) => (
              <ExperienceCard key={stay.slug} experience={stay} basePath="/stays" />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
