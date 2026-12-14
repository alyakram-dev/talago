import {
  BadgePercent,
  Banknote,
  BarChart3,
  Languages,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquareText,
  PackageSearch,
  Receipt,
  RotateCcw,
  Settings2,
  Store,
  WalletCards,
} from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { logoutAction } from '@/lib/actions/auth';
import { getSession } from '@/lib/auth';
import '../globals.css';

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getSession();
  if (!user || user.role !== 'admin') {
    redirect('/login?next=/admin');
  }

  return (
    <div className="min-h-screen bg-[#f5f7f7] text-[var(--ink)]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-[var(--line)] bg-[var(--deep)] text-white lg:flex lg:flex-col">
        <div className="px-7 py-7">
          <Link href="/admin" className="display text-3xl font-bold tracking-[-.08em]">
            TALAGO<span className="text-[var(--coral)]">.</span>
          </Link>
          <div className="mt-1 text-[10px] uppercase tracking-[.2em] text-white/50">
            Control centre
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-4 text-sm">
          <AdminLink href="/admin" icon={<LayoutDashboard size={17} />}>
            Overview
          </AdminLink>
          <AdminLink href="/admin/products" icon={<PackageSearch size={17} />}>
            Products
          </AdminLink>
          <AdminLink href="/admin/suppliers" icon={<Store size={17} />}>
            Suppliers
          </AdminLink>
          <AdminLink href="/admin/bookings" icon={<WalletCards size={17} />}>
            Bookings
          </AdminLink>
          <AdminLink href="/admin/coupons" icon={<BadgePercent size={17} />}>
            Discount codes
          </AdminLink>
          <AdminLink href="/admin/payouts" icon={<Banknote size={17} />}>
            Payouts
          </AdminLink>
          <AdminLink href="/admin/finance" icon={<Receipt size={17} />}>
            Finance
          </AdminLink>
          <AdminLink href="/admin/refunds" icon={<RotateCcw size={17} />}>
            Refunds
          </AdminLink>
          <AdminLink href="/admin/reviews" icon={<MessageSquareText size={17} />}>
            Reviews
          </AdminLink>
          <AdminLink href="/admin/notifications" icon={<Mail size={17} />}>
            Email outbox
          </AdminLink>
          <AdminLink href="/admin/languages" icon={<Languages size={17} />}>
            Languages &amp; AI
          </AdminLink>
          <AdminLink href="/admin/analytics" icon={<BarChart3 size={17} />}>
            Analytics
          </AdminLink>
          <div className="my-5 border-t border-white/10" />
          <AdminLink href="/admin/settings" icon={<Settings2 size={17} />}>
            Settings
          </AdminLink>
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--sand)] text-xs font-bold text-[var(--deep)]">
              TA
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold">{user.fullName || 'TALAGO Admin'}</div>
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

function AdminLink({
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
      className="flex items-center gap-3 rounded-xl px-4 py-3 text-white/65 transition hover:bg-white/10 hover:text-white"
    >
      {icon}
      {children}
    </Link>
  );
}
