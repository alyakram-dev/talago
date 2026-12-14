import { getTranslations } from 'next-intl/server';
import { SiteFooter } from '@/components/site-footer';
import { SimpleHeader } from '@/components/site-header';

export async function LegalPage({ page }: { page: 'about' | 'terms' | 'privacy' }) {
  const t = await getTranslations('Legal');
  const title = t(`${page}Title`);
  const sections = [1, 2, 3, 4]
    .filter((index) => t.has(`${page}S${index}Title`) && t.has(`${page}S${index}Body`))
    .map((index) => ({
      title: t(`${page}S${index}Title`),
      body: t(`${page}S${index}Body`),
    }));

  return (
    <main id="main" className="flex min-h-screen flex-col">
      <SimpleHeader />
      <div className="container max-w-3xl flex-1 py-16 lg:py-24">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1 className="display mt-4 text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-6 text-lg leading-8 text-[var(--ink-soft)]">{t(`${page}Intro`)}</p>
        <div className="mt-12 space-y-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-2xl">{section.title}</h2>
              <p className="mt-3 leading-7 text-[var(--muted)]">{section.body}</p>
            </section>
          ))}
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
