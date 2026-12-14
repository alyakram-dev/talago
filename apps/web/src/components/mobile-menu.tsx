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

  return (
    <>
      <button
        type="button"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`flex h-10 w-10 items-center justify-center rounded-full border transition lg:hidden ${
          tone === 'light'
            ? 'border-white/35 text-white'
            : 'border-[var(--line)] text-[var(--deep)]'
        }`}
      >
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-[rgba(7,52,77,0.55)] backdrop-blur-sm"
          />
          <nav className="absolute inset-y-0 end-0 flex w-[86%] max-w-sm flex-col bg-[var(--paper)] p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="display text-2xl font-bold text-[var(--deep)]">
                TALAGO<span className="text-[var(--coral)]">.</span>
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] text-[var(--deep)]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-8 flex flex-col">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="border-b border-[var(--line)] py-4 text-xl font-semibold text-[var(--ink)]"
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
