'use client';

import { Globe2 } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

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

export function LocaleSwitcher({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <details className="group relative hidden md:block">
      <summary
        className={`flex cursor-pointer list-none items-center gap-2 text-sm ${
          tone === 'light' ? 'text-white' : 'text-[var(--ink)]'
        }`}
      >
        <Globe2 size={16} /> {locale.toUpperCase()}
      </summary>
      <div className="absolute end-0 z-50 mt-3 w-48 overflow-hidden rounded-xl border border-black/10 bg-white p-1 text-[var(--ink)] shadow-xl">
        {routing.locales.map((code) => (
          <Link
            key={code}
            href={pathname}
            locale={code}
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition hover:bg-[#f4f6f6] ${
              code === locale ? 'font-bold text-[var(--coral)]' : ''
            }`}
          >
            <span>{NATIVE_NAMES[code] ?? code}</span>
            <span className="font-mono text-[10px] uppercase text-[var(--muted)]">{code}</span>
          </Link>
        ))}
      </div>
    </details>
  );
}
