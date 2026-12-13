import { ArrowRight, Compass, HeartHandshake, ShieldCheck } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { ExperienceCard } from '@/components/experience-card';
import { SiteHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { listExperiences } from '@/lib/data/catalog';

export default async function HomePage() {
  const [t, locale] = await Promise.all([getTranslations('Home'), getLocale()]);
  let experiences = await listExperiences(locale, { featuredOnly: true, limit: 3 });
  if (experiences.length === 0) experiences = await listExperiences(locale, { limit: 3 });
  return (
    <main>
      <section className="relative min-h-[720px] overflow-hidden bg-[var(--deep)] text-white">
        <img
          src="https://images.unsplash.com/photo-1539650116574-75c0c6d73f6e?auto=format&fit=crop&w=2200&q=85"
          alt="Red Sea coast"
          className="absolute inset-0 h-full w-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#062c42]/95 via-[#07344d]/55 to-[#07344d]/15" />
        <SiteHeader />
        <div className="container relative flex min-h-[720px] items-center pb-10 pt-28">
          <div className="max-w-[720px]">
            <p className="mb-6 text-sm font-bold uppercase tracking-[.25em] text-[#ffad91]">
              {t('eyebrow')}
            </p>
            <h1 className="display max-w-[680px] text-6xl font-bold leading-[.98] sm:text-7xl">
              {t('title')}
            </h1>
            <p className="mt-7 max-w-[500px] text-lg leading-8 text-white/80">{t('subtitle')}</p>
            <form
              action={`/${locale}/experiences`}
              method="get"
              className="mt-10 flex max-w-[670px] flex-col gap-3 rounded-2xl bg-white p-3 text-[var(--ink)] shadow-soft sm:flex-row"
            >
              <div className="flex flex-1 items-center gap-3 rounded-xl bg-[#f7f8f6] px-4 py-3">
                <Compass size={20} className="text-[var(--coral)]" />
                <input
                  name="q"
                  className="w-full bg-transparent outline-none"
                  placeholder={t('searchPlaceholder')}
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[var(--coral)] px-7 py-3 font-bold text-white transition hover:bg-[#d85e40]"
              >
                {t('searchButton')} <ArrowRight className="ml-2 inline" size={17} />
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="container py-24">
        <div className="mb-10 flex items-end justify-between gap-6">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[.2em] text-[var(--coral)]">
              Hurghada, Egypt
            </p>
            <h2 className="display text-4xl font-bold sm:text-5xl">{t('featuredTitle')}</h2>
            <p className="mt-3 text-[var(--muted)]">{t('featuredSubtitle')}</p>
          </div>
          <Link
            href="/experiences"
            className="hidden items-center gap-2 text-sm font-bold text-[var(--deep)] sm:flex"
          >
            {t('viewAll')} <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {experiences.map((experience) => (
            <ExperienceCard key={experience.slug} experience={experience} />
          ))}
        </div>
      </section>

      <section className="bg-[var(--sand)] py-24">
        <div className="container">
          <div className="max-w-xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[.2em] text-[var(--coral)]">
              Why TALAGO
            </p>
            <h2 className="display text-4xl font-bold sm:text-5xl">{t('whyTitle')}</h2>
          </div>
          <div className="mt-14 grid gap-10 md:grid-cols-3">
            <Reason icon={<Compass />} title={t('localTitle')} text={t('localText')} />
            <Reason icon={<ShieldCheck />} title={t('trustedTitle')} text={t('trustedText')} />
            <Reason icon={<HeartHandshake />} title={t('futureTitle')} text={t('futureText')} />
          </div>
        </div>
      </section>
      <section className="container py-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-[var(--deep)] px-8 py-16 text-center text-white sm:px-16">
          <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-white/10" />
          <div className="relative">
            <h2 className="display text-4xl font-bold sm:text-5xl">{t('ctaTitle')}</h2>
            <p className="mx-auto mt-4 max-w-md text-white/70">{t('ctaText')}</p>
            <Link
              href="/destinations/hurghada"
              className="mt-8 inline-flex rounded-full bg-[var(--coral)] px-7 py-3 font-bold transition hover:bg-[#d85e40]"
            >
              {t('browse')} <ArrowRight className="ml-2" size={18} />
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}

function Reason({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div>
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[var(--coral)]">
        {icon}
      </div>
      <h3 className="display text-2xl font-bold">{title}</h3>
      <p className="mt-3 max-w-xs leading-7 text-[var(--muted)]">{text}</p>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-[var(--line)] py-12">
      <div className="container flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="display text-3xl font-bold tracking-[-.08em] text-[var(--deep)]">
            TALAGO<span className="text-[var(--coral)]">.</span>
          </div>
          <p className="mt-2 text-sm text-[var(--muted)]">Travel, made personal.</p>
        </div>
        <p className="text-sm text-[var(--muted)]">© 2026 TALAGO. All rights reserved.</p>
      </div>
    </footer>
  );
}
