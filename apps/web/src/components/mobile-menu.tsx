'use client';

import { Menu, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from '@/i18n/navigation';

export type NavItem = { href: string; label: string };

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
          <nav className="absolute inset-y-0 end-0 flex w-[min(86vw,24rem)] max-w-full flex-col overflow-y-auto bg-[var(--paper)] p-5 shadow-lg sm:p-6">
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
