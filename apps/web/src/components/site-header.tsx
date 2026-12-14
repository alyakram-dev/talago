import { Menu, UserRound } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getSession } from '@/lib/auth';
import { CartBadge } from './cart-badge';
import { LocaleSwitcher } from './locale-switcher';

export async function SiteHeader() {
  const [t, session] = await Promise.all([getTranslations('Navigation'), getSession()]);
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
          <LocaleSwitcher tone="light" />
          <Link
            href={session ? '/account' : '/login'}
            className="hidden items-center gap-2 rounded-full border border-white/40 px-4 py-2 text-sm md:flex"
          >
            <UserRound size={15} />{' '}
            {session ? (session.fullName?.split(' ')[0] ?? t('myAccount')) : t('signIn')}
          </Link>
          <button type="button" aria-label="Open menu" className="lg:hidden">
            <Menu />
          </button>
        </div>
      </div>
    </header>
  );
}

export async function SimpleHeader() {
  const [t, session] = await Promise.all([getTranslations('Navigation'), getSession()]);
  return (
    <header className="border-b border-[var(--line)] bg-white">
      <div className="container flex h-[78px] items-center justify-between">
        <Link href="/" className="display text-3xl font-bold tracking-[-.08em] text-[var(--deep)]">
          TALAGO<span className="text-[var(--coral)]">.</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm text-[var(--muted)]">
          <Link href="/experiences">{t('experiences')}</Link>
          <Link href="/stays">{t('stays')}</Link>
          <Link href="/destinations" className="hidden sm:inline">
            {t('destinations')}
          </Link>
          <CartBadge />
          <LocaleSwitcher tone="dark" />
          <Link
            href={session ? '/account' : '/login'}
            className="rounded-full bg-[var(--deep)] px-4 py-2 text-white"
          >
            {session ? (session.fullName?.split(' ')[0] ?? t('myAccount')) : t('signIn')}
          </Link>
        </nav>
      </div>
    </header>
  );
}
