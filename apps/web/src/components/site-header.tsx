import { Globe2, Menu, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export function SiteHeader() {
  const t = useTranslations('Navigation');
  return (
    <header className="absolute inset-x-0 top-0 z-20 border-b border-white/20 text-white">
      <div className="container flex h-[78px] items-center justify-between">
        <Link href="/" className="display text-3xl font-bold tracking-[-.08em]">
          TALAGO<span className="text-[var(--coral)]">.</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-medium lg:flex">
          <Link href="/experiences" className="transition hover:text-[var(--coral)]">
            {t('experiences')}
          </Link>
          <Link href="/stays" className="transition hover:text-[var(--coral)]">
            {t('stays')}
          </Link>
          <Link href="/destinations" className="transition hover:text-[var(--coral)]">
            {t('destinations')}
          </Link>
          <Link href="/supplier" className="transition hover:text-[var(--coral)]">
            {t('suppliers')}
          </Link>
        </nav>
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="Choose language"
            className="hidden items-center gap-2 text-sm md:flex"
          >
            <Globe2 size={16} /> EN
          </button>
          <Link
            href="/login"
            className="hidden items-center gap-2 rounded-full border border-white/40 px-4 py-2 text-sm md:flex"
          >
            <UserRound size={15} /> {t('signIn')}
          </Link>
          <button type="button" aria-label="Open menu" className="lg:hidden">
            <Menu />
          </button>
        </div>
      </div>
    </header>
  );
}

export function SimpleHeader() {
  return (
    <header className="border-b border-[var(--line)] bg-white">
      <div className="container flex h-[78px] items-center justify-between">
        <Link href="/" className="display text-3xl font-bold tracking-[-.08em] text-[var(--deep)]">
          TALAGO<span className="text-[var(--coral)]">.</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm text-[var(--muted)]">
          <Link href="/experiences">Experiences</Link>
          <Link href="/destinations">Destinations</Link>
          <Link href="/login" className="rounded-full bg-[var(--deep)] px-4 py-2 text-white">
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}
