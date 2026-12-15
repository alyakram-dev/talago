'use client';

import { Globe2, Menu, UserRound, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

export type NavItem = { href: string; label: string };

const NATIVE_NAMES: Record<string, string> = {
  en: 'English',
  de: 'Deutsch',
  ru: 'Русский',
  ar: 'العربية',
  pl: 'Polski',
  cs: 'Čeština',
  ro: 'Română',
  hy: 'Հայերեն',
  bg: 'Български',
  fr: 'Français',
  it: 'Italiano',
};

export function MobileMenu({
  items,
  accountHref,
  accountLabel,
  tone = 'light',
}: {
  items: NavItem[];
  accountHref: string;
  accountLabel: string;
  tone?: 'light' | 'dark';
}) {
  const [open, setOpen] = useState(false);
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations('Navigation');

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition lg:hidden ${
          tone === 'light'
            ? 'border-white/35 text-white hover:bg-white/10'
            : 'border-[var(--line)] text-[var(--deep)] hover:bg-[var(--sand)]'
        }`}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-[rgba(7,52,77,0.55)] backdrop-blur-sm"
          />
          <nav className="absolute inset-y-0 end-0 flex w-[min(86vw,24rem)] max-w-full flex-col overflow-y-auto bg-[var(--paper)] p-5 pb-8 shadow-lg sm:p-6 sm:pb-8">
            <div className="flex items-center justify-between gap-4">
              <span className="display text-2xl font-bold text-[var(--deep)]">
                TALAGO<span className="text-[var(--coral)]">.</span>
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line)] text-[var(--deep)]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-8 flex flex-col">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="border-b border-[var(--line)] py-4 text-lg font-semibold text-[var(--ink)] transition hover:text-[var(--coral)] sm:text-xl"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="mt-8 border-t border-[var(--line)] pt-6">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">
                <Globe2 size={14} /> {t('language')}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {routing.locales.map((code) => (
                  <Link
                    key={code}
                    href={pathname}
                    locale={code}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3 py-2 text-sm transition ${
                      code === locale
                        ? 'border-[var(--coral)] bg-[#fff6f3] font-bold text-[var(--coral)]'
                        : 'border-[var(--line)] text-[var(--ink)] hover:border-[var(--line-strong)]'
                    }`}
                  >
                    <span className="truncate">{NATIVE_NAMES[code] ?? code}</span>
                    <span className="ms-2 font-mono text-[10px] uppercase text-[var(--muted)]">{code}</span>
                  </Link>
                ))}
              </div>
            </div>

            <Link
              href={accountHref}
              onClick={() => setOpen(false)}
              className="btn btn-dark mt-8 w-full"
            >
              <UserRound size={16} /> {accountLabel}
            </Link>
          </nav>
        </div>
      ) : null}
    </>
  );
}
