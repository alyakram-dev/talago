import { getLocale, getTranslations } from 'next-intl/server';
import { ExperienceCard } from '@/components/experience-card';
import { SimpleHeader } from '@/components/site-header';
import { listExperiences } from '@/lib/data/catalog';

export default async function ExperiencesPage() {
  const [t, locale] = await Promise.all([getTranslations('Navigation'), getLocale()]);
  const experiences = await listExperiences(locale);
  return (
    <main>
      <SimpleHeader />
      <section className="bg-[var(--sand)] py-16">
        <div className="container">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[var(--coral)]">
            Hurghada, Egypt
          </p>
          <h1 className="display mt-3 text-5xl font-bold">{t('experiences')}</h1>
          <p className="mt-4 max-w-lg text-[var(--muted)]">
            Handpicked ways to see the Red Sea, from local hosts who know every hidden corner.
          </p>
        </div>
      </section>
      <section className="container py-14">
        <div className="mb-8 flex items-center justify-between">
          <p className="text-sm text-[var(--muted)]">{experiences.length} experiences</p>
          <select className="rounded-full border border-[var(--line)] bg-white px-4 py-2 text-sm">
            <option>Recommended</option>
            <option>Price: low to high</option>
          </select>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {experiences.map((experience) => (
            <ExperienceCard key={experience.slug} experience={experience} />
          ))}
        </div>
      </section>
    </main>
  );
}
