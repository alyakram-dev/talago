import { ArrowRight, Compass, HeartHandshake, Search, ShieldCheck, Sparkles } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { ExperienceCard } from '@/components/experience-card';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Link } from '@/i18n/navigation';
import { listDestinations, listExperiences } from '@/lib/data/catalog';
import { languageAlternates } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations('Home')]);
  return {
    description: t('subtitle'),
    alternates: languageAlternates('/', locale),
  };
}

export default async function HomePage() {
  const [t, locale] = await Promise.all([getTranslations('Home'), getLocale()]);
  const [featured, stays, destinations] = await Promise.all([
    listExperiences(locale, { featuredOnly: true, limit: 6 }),
    listExperiences(locale, { type: 'stay', limit: 3 }),
    listDestinations(locale),
  ]);
  const experiences = featured.length > 0 ? featured : await listExperiences(locale, { limit: 6 });

  return (
    <main id="main">
      {/* ---------------- hero: one screen ---------------- */}
      <section className="relative flex min-h-[min(92svh,920px)] items-center overflow-hidden bg-[var(--deep)] text-white">
        <img
          src="https://images.unsplash.com/photo-1539650116574-75c0c6d73f6e?auto=format&fit=crop&w=2400&q=85"
          alt="Reef and turquoise water on the Red Sea coast near Hurghada"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(5,39,58,0.94)_0%,rgba(7,52,77,0.72)_42%,rgba(7,52,77,0.22)_100%)]" />
        <SiteHeader />

        <div className="container relative pb-16 pt-32 sm:pb-20 sm:pt-36 lg:pb-24 lg:pt-40">
          <div className="max-w-[780px]">
            <p className="eyebrow !text-[#ffb499]">{t('eyebrow')}</p>
            <h1 className="display mt-6 text-[clamp(2.4rem,8vw,4.5rem)] leading-[1.02]">
              {t('title')}
            </h1>
            <p className="mt-6 max-w-[560px] text-base leading-7 text-white/82 sm:text-lg sm:leading-8">{t('subtitle')}</p>

            <form
              action={`/${locale}/experiences`}
              method="get"
              className="mt-8 flex max-w-[660px] flex-col gap-3 rounded-2xl bg-white p-2.5 text-[var(--ink)] shadow-lg sm:mt-10 sm:flex-row sm:items-stretch"
            >
              <label className="flex min-h-[52px] flex-1 items-center gap-3 rounded-xl bg-[#f5f7f6] px-4 py-3">
                <Search size={19} className="shrink-0 text-[var(--coral)]" />
                <span className="sr-only">{t('searchPlaceholder')}</span>
                <input
                  name="q"
                  className="w-full bg-transparent text-[15px] outline-none placeholder:text-[var(--muted)]"
                  placeholder={t('searchPlaceholder')}
                />
              </label>
              <button type="submit" className="btn btn-primary btn-lg w-full sm:w-auto sm:shrink-0">
                {t('searchButton')} <ArrowRight size={17} />
              </button>
            </form>

            <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/85 sm:mt-10">
              {[
                { icon: <Sparkles size={16} />, label: t('trustInstant') },
                { icon: <ShieldCheck size={16} />, label: t('trustCancel') },
                { icon: <HeartHandshake size={16} />, label: t('trustLocal') },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <span className="text-[#ffb499]">{item.icon}</span>
                  {item.label}
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ---------------- featured experiences ---------------- */}
      <section className="section">
        <div className="container">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-xl">
              <p className="eyebrow">{t('featuredEyebrow')}</p>
              <h2 className="mt-4 text-4xl sm:text-5xl">{t('featuredTitle')}</h2>
              <p className="mt-4 text-[var(--muted)]">{t('featuredSubtitle')}</p>
            </div>
            <Link href="/experiences" className="btn btn-outline">
              {t('viewAll')} <ArrowRight size={16} />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {experiences.map((experience) => (
              <ExperienceCard key={experience.slug} experience={experience} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- destinations ---------------- */}
      {destinations.length > 0 ? (
        <section className="section-tight bg-[var(--deep)] text-white">
          <div className="container">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-xl">
                <p className="eyebrow !text-[#ffb499]">{t('destinationsEyebrow')}</p>
                <h2 className="mt-4 text-4xl sm:text-5xl">{t('destinationsTitle')}</h2>
                <p className="mt-4 text-white/70">{t('destinationsSubtitle')}</p>
              </div>
              <Link href="/destinations" className="btn btn-ghost-light">
                {t('destinationsViewAll')} <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {destinations.slice(0, 6).map((destination) => (
                <Link
                  key={destination.slug}
                  href={`/destinations/${destination.slug}`}
                  className="group relative overflow-hidden rounded-[var(--radius-lg)] border border-white/10"
                >
                  <div className="media aspect-[4/5] sm:aspect-[16/10]">
                    {destination.heroImage ? (
                      <img
                        src={destination.heroImage}
                        alt={destination.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full bg-[var(--deep-2)]" />
                    )}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[rgba(4,28,42,0.9)] via-[rgba(4,28,42,0.15)] to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                    <div>
                      <h3 className="display text-2xl sm:text-[1.7rem]">{destination.name}</h3>
                      <p className="mt-1 text-xs text-white/75">
                        {t('places', { count: destination.productCount })}
                      </p>
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur transition group-hover:bg-[var(--coral)]">
                      <ArrowRight size={17} className="-rotate-45 rtl:rotate-[135deg]" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ---------------- stays ---------------- */}
      {stays.length > 0 ? (
        <section className="section">
          <div className="container">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-xl">
                <p className="eyebrow">{t('staysEyebrow')}</p>
                <h2 className="mt-4 text-4xl sm:text-5xl">{t('staysTitle')}</h2>
                <p className="mt-4 text-[var(--muted)]">{t('staysSubtitle')}</p>
              </div>
              <Link href="/stays" className="btn btn-outline">
                {t('staysViewAll')} <ArrowRight size={16} />
              </Link>
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {stays.map((stay) => (
                <ExperienceCard key={stay.slug} experience={stay} basePath="/stays" />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ---------------- why TALAGO ---------------- */}
      <section className="section bg-[var(--sand)]">
        <div className="container">
          <div className="max-w-2xl">
            <p className="eyebrow">{t('whyEyebrow')}</p>
            <h2 className="mt-4 text-4xl sm:text-5xl">{t('whyTitle')}</h2>
          </div>
          <div className="mt-14 grid gap-12 md:grid-cols-3">
            <Reason icon={<Compass size={22} />} title={t('localTitle')} text={t('localText')} />
            <Reason
              icon={<ShieldCheck size={22} />}
              title={t('trustedTitle')}
              text={t('trustedText')}
            />
            <Reason
              icon={<HeartHandshake size={22} />}
              title={t('futureTitle')}
              text={t('futureText')}
            />
          </div>
        </div>
      </section>

      {/* ---------------- closing ---------------- */}
      <section className="section-tight">
        <div className="container">
          <div className="relative overflow-hidden rounded-[var(--radius-xl)] bg-[var(--deep)] px-8 py-16 text-center text-white sm:px-16 sm:py-20">
            <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
            <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full border border-white/10" />
            <div className="relative">
              <h2 className="text-4xl sm:text-5xl">{t('ctaTitle')}</h2>
              <p className="mx-auto mt-4 max-w-md text-white/70">{t('ctaText')}</p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/experiences" className="btn btn-primary btn-lg">
                  {t('ctaExperiences')} <ArrowRight size={17} />
                </Link>
                <Link href="/destinations" className="btn btn-ghost-light btn-lg">
                  {t('ctaDestinations')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

function Reason({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div>
      <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[var(--coral)] shadow-[var(--shadow-xs)]">
        {icon}
      </div>
      <h3 className="display text-2xl">{title}</h3>
      <p className="mt-3 max-w-xs leading-7 text-[var(--muted)]">{text}</p>
    </div>
  );
}
