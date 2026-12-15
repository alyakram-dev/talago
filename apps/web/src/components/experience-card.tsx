import { ArrowUpRight, Clock3, MapPin, Star } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { CatalogExperience } from '@/lib/data/catalog';
import { formatMoney } from '@/lib/format';

export async function ExperienceCard({
  experience,
  basePath = '/experiences',
}: {
  experience: CatalogExperience;
  basePath?: '/experiences' | '/stays';
}) {
  const [t, locale] = await Promise.all([getTranslations('Cards'), getLocale()]);
  const perLabel = experience.pricePer === 'night' ? t('perNight') : t('perPerson');

  return (
    <Link
      href={`${basePath}/${experience.slug}`}
      className="lift group card flex flex-col overflow-hidden"
    >
      <div className="media relative aspect-[4/3]">
        <img
          src={experience.image}
          alt={experience.title}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3.5">
          {experience.featured ? <span className="chip">{t('topRated')}</span> : <span />}
          {experience.ratingCount > 0 ? (
            <span className="chip">
              <Star size={12} fill="currentColor" className="text-[var(--gold)]" />
              {experience.rating.toFixed(1)}
              <span className="font-medium text-[var(--muted)]">({experience.ratingCount})</span>
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3 text-xs font-medium text-[var(--muted)]">
          <span className="flex items-center gap-1.5">
            <MapPin size={13} className="text-[var(--coral)]" /> {experience.destinationName}
          </span>
          {experience.pricePer === 'person' ? (
            <span className="flex items-center gap-1.5">
              <Clock3 size={13} className="text-[var(--coral)]" /> {experience.duration}
              {t('hoursShort')}
            </span>
          ) : null}
        </div>

        <h3 className="display mt-3 text-[1.4rem] leading-[1.15] text-[var(--ink)]">
          {experience.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--muted)]">
          {experience.summary}
        </p>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-[var(--muted)]">
              {t('from')}
            </div>
            <div className="text-xl font-bold text-[var(--deep)]">
              {formatMoney(experience.price * 100, experience.currency, locale)}{' '}
              <span className="text-xs font-medium text-[var(--muted)]">{perLabel}</span>
            </div>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--sand)] text-[var(--deep)] transition-colors duration-300 group-hover:bg-[var(--coral)] group-hover:text-white">
            <ArrowUpRight size={18} />
          </span>
        </div>
      </div>
    </Link>
  );
}
