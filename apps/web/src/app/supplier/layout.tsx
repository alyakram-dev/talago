import {
  CalendarCheck2,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  PackageSearch,
  Store,
} from 'lucide-react';
import Link from 'next/link';
import { logoutAction } from '@/lib/actions/auth';
import { requireSupplier } from '@/lib/data/supplier';
import '../globals.css';

export default async function SupplierLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { user, supplierName } = await requireSupplier();

  return (
    <div className="min-h-screen bg-[#f5f7f7] text-[var(--ink)]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-[var(--line)] bg-[#0e3a3a] text-white lg:flex lg:flex-col">
        <div className="px-7 py-7">
          <Link href="/supplier" className="display text-3xl font-bold tracking-[-.08em]">
            TALAGO<span className="text-[var(--coral)]">.</span>
          </Link>
          <div className="mt-1 text-[10px] uppercase tracking-[.2em] text-white/50">
            Partner portal
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-4 text-sm">
          <SupplierLink href="/supplier" icon={<LayoutDashboard size={17} />}>
            Dashboard
          </SupplierLink>
          <SupplierLink href="/supplier/products" icon={<PackageSearch size={17} />}>
            My products
          </SupplierLink>
          <SupplierLink href="/supplier/bookings" icon={<CalendarCheck2 size={17} />}>
            Bookings
          </SupplierLink>
          <SupplierLink href="/supplier/reviews" icon={<MessageSquareText size={17} />}>
            Reviews
          </SupplierLink>
          <div className="my-5 border-t border-white/10" />
          <SupplierLink href="/" icon={<Store size={17} />}>
            View marketplace
          </SupplierLink>
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--sand)] text-xs font-bold text-[var(--deep)]">
              {supplierName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold">{supplierName}</div>
              <div className="truncate text-[11px] text-white/50">{user.email}</div>
            </div>
          </div>
          <form action={logoutAction} className="mt-2">
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut size={15} /> Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="lg:pl-64">{children}</main>
    </div>
  );
}

function SupplierLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-white/70 transition hover:bg-white/10 hover:text-white"
    >
      {icon}
      {children}
    </Link>
  );
}
