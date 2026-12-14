import { Mail, MapPin } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

export async function SiteFooter() {
  const t = await getTranslations('Footer');
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-[var(--line)] bg-[var(--sand)]">
      <div className="container grid gap-10 py-12 sm:py-16 md:grid-cols-[1.4fr_1fr_1fr_1.2fr] md:gap-8">
        <div>
          <div className="display text-3xl font-bold tracking-[-.08em] text-[var(--deep)]">
            TALAGO<span className="text-[var(--coral)]">.</span>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-7 text-[var(--muted)]">{t('tagline')}</p>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[.18em] text-[var(--muted)]">
            {t('explore')}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/experiences" className="link-underline">
                {t('experiences')}
              </Link>
            </li>
            <li>
              <Link href="/stays" className="link-underline">
                {t('stays')}
              </Link>
            </li>
            <li>
              <Link href="/destinations" className="link-underline">
                {t('destinations')}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[.18em] text-[var(--muted)]">
            {t('company')}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/about" className="link-underline">
                {t('about')}
              </Link>
            </li>
            <li>
              <Link href="/supplier" className="link-underline">
                {t('partner')}
              </Link>
            </li>
            <li>
              <Link href="/terms" className="link-underline">
                {t('terms')}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="link-underline">
                {t('privacy')}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[.18em] text-[var(--muted)]">
            {t('contact')}
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-start gap-2 text-[var(--ink-soft)]">
              <MapPin size={16} className="mt-0.5 shrink-0 text-[var(--coral)]" />
              <span>{t('address')}</span>
            </li>
            <li className="flex items-start gap-2 text-[var(--ink-soft)]">
              <Mail size={16} className="mt-0.5 shrink-0 text-[var(--coral)]" />
              <a href="mailto:hello@talago.travel" className="link-underline">
                hello@talago.travel
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--line)]">
        <div className="container flex flex-col gap-3 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} TALAGO. {t('rights')}
          </p>
          <p className="flex items-center gap-3">
            <span>{t('madeIn')}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
