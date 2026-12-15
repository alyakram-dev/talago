import { UserRound } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getSession } from '@/lib/auth';
import { CartBadge } from './cart-badge';
import { LocaleSwitcher } from './locale-switcher';
import { MobileMenu, type NavItem } from './mobile-menu';

async function navContext() {
  const [t, session] = await Promise.all([getTranslations('Navigation'), getSession()]);
  const items: NavItem[] = [
    { href: '/experiences', label: t('experiences') },
    { href: '/stays', label: t('stays') },
    { href: '/destinations', label: t('destinations') },
    { href: '/supplier', label: t('suppliers') },
  ];
  const account = {
    href: session ? '/account' : '/login',
    label: session ? (session.fullName?.split(' ')[0] ?? t('myAccount')) : t('signIn'),
  };
  return { t, items, account };
}

function Logo({ className }: { className: string }) {
  return (
    <Link href="/" className={`display text-[1.55rem] font-bold tracking-[-.08em] sm:text-[1.7rem] ${className}`}>
      TALAGO<span className="text-[var(--coral)]">.</span>
    </Link>
  );
}

/** شفّاف فوق صورة الهيرو في الصفحة الرئيسية */
export async function SiteHeader() {
  const { items, account } = await navContext();
  return (
    <header className="absolute inset-x-0 top-0 z-40 text-white">
      <div className="container flex h-[76px] items-center justify-between gap-4 sm:h-[86px] sm:gap-6">
        <Logo className="text-white" />
        <nav className="hidden items-center gap-7 text-sm font-medium lg:flex xl:gap-8">
          {items.map((item) => (
            <Link key={item.href} href={item.href} className="link-underline transition">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden md:block">
            <LocaleSwitcher tone="light" />
          </div>
          <CartBadge invert />
          <Link
            href={account.href}
            className="hidden items-center gap-2 rounded-full border border-white/40 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/10 md:inline-flex"
          >
            <UserRound size={15} /> {account.label}
          </Link>
          <MobileMenu items={items} accountHref={account.href} accountLabel={account.label} />
        </div>
      </div>
    </header>
  );
}

/** خلفية بيضاء ثابتة لصفحات الداخل */
export async function SimpleHeader() {
  const { items, account } = await navContext();
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[rgba(252,251,248,0.92)] backdrop-blur-md">
      <div className="container flex h-[72px] items-center justify-between gap-4 sm:h-[76px] sm:gap-6">
        <Logo className="text-[var(--deep)]" />
        <nav className="hidden items-center gap-7 text-sm font-medium text-[var(--ink-soft)] lg:flex xl:gap-8">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="link-underline transition hover:text-[var(--deep)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden md:block">
            <LocaleSwitcher tone="dark" />
          </div>
          <CartBadge />
          <Link
            href={account.href}
            className="hidden items-center gap-2 rounded-full bg-[var(--deep)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--deep-2)] md:inline-flex"
          >
            <UserRound size={15} /> {account.label}
          </Link>
          <MobileMenu
            items={items}
            accountHref={account.href}
            accountLabel={account.label}
            tone="dark"
          />
        </div>
      </div>
    </header>
  );
}
