import { ArrowUpRight, Clock3, MapPin, Star } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { CatalogExperience } from '@/lib/data/catalog';

function formatPrice(price: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${currency} ${price}`;
  }
}

export function ExperienceCard({
  experience,
  basePath = '/experiences',
}: {
  experience: CatalogExperience;
  basePath?: '/experiences' | '/stays';
}) {
  return (
    <Link
      href={`${basePath}/${experience.slug}`}
      className="group block overflow-hidden rounded-2xl bg-white shadow-[0_10px_35px_rgba(18,36,51,.07)] transition hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(18,36,51,.14)]"
    >
      <div className="relative aspect-[1.25] overflow-hidden bg-[#dce8e8]">
        <img
          src={experience.image}
          alt={experience.title}
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        {experience.featured ? (
          <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-[var(--deep)]">
            Top rated
          </span>
        ) : null}
        {experience.ratingCount > 0 ? (
          <span className="absolute bottom-4 right-4 flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold">
            <Star size={12} fill="currentColor" className="text-[#f7aa43]" />{' '}
            {experience.rating.toFixed(1)}
            <span className="font-normal text-[var(--muted)]">({experience.ratingCount})</span>
          </span>
        ) : null}
      </div>
      <div className="p-5">
        <div className="mb-3 flex items-center gap-1.5 text-xs text-[var(--muted)]">
          <Clock3 size={14} /> {experience.duration} h <span className="mx-1">·</span>
          <MapPin size={14} /> {experience.destinationName}
        </div>
        <h3 className="display text-xl font-bold leading-tight text-[var(--ink)]">
          {experience.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--muted)]">
          {experience.summary}
        </p>
        <div className="mt-5 flex items-end justify-between border-t border-[var(--line)] pt-4">
          <div>
            <span className="text-xs text-[var(--muted)]">From</span>
            <div className="text-xl font-bold text-[var(--deep)]">
              {formatPrice(experience.price, experience.currency)}{' '}
              <span className="text-xs font-normal text-[var(--muted)]">
                / {experience.pricePer}
              </span>
            </div>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--sand)] transition group-hover:bg-[var(--coral)] group-hover:text-white">
            <ArrowUpRight size={17} />
          </span>
        </div>
      </div>
    </Link>
  );
}
