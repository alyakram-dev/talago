'use client';

import { ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { CART_EVENT, readCart } from '@/lib/cart';

export function CartBadge({ invert = false }: { invert?: boolean }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(readCart().length);
    sync();
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CART_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <Link
      href="/cart"
      aria-label="Cart"
      className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition ${
        invert
          ? 'border-white/30 text-white hover:bg-white/10'
          : 'border-[var(--line)] text-[var(--deep)] hover:border-[var(--deep)]'
      }`}
    >
      <ShoppingBag size={17} />
      {count > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--coral)] px-1 text-[10px] font-bold text-white">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
