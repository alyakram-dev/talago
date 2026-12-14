import { Plus, Store, Users } from 'lucide-react';
import Link from 'next/link';
import { listSuppliers } from '@/lib/data/admin';
import { AdminBar, EmptyState, StatCard, StatusBadge } from '../_ui';

export const dynamic = 'force-dynamic';

export default async function AdminSuppliers() {
  const rows = await listSuppliers();
  const active = rows.filter((r) => r.status === 'active').length;
  const pending = rows.filter((r) => r.status === 'pending').length;
  const products = rows.reduce((sum, r) => sum + Number(r.productCount), 0);

  return (
    <div>
      <AdminBar
        title="Suppliers"
        subtitle="Own inventory, contracted partners, and API feeds."
        action={
          <Link
            href="/admin/suppliers/new"
            className="flex items-center gap-2 rounded-xl bg-[var(--coral)] px-4 py-2.5 text-sm font-bold text-white"
          >
            <Plus size={16} /> Add supplier
          </Link>
        }
      />
      <div className="p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="All suppliers" value={String(rows.length)} icon={Store} />
          <StatCard
            label="Active"
            value={String(active)}
            hint={`${pending} pending review`}
            icon={Users}
          />
          <StatCard label="Products supplied" value={String(products)} icon={Store} />
        </div>

        {rows.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={Store}
              title="No suppliers yet"
              hint="Add your own TALAGO inventory or invite a local partner to start building the catalogue."
              action={
                <Link
                  href="/admin/suppliers/new"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--deep)] px-4 py-2.5 text-sm font-bold text-white"
                >
                  <Plus size={16} /> Add supplier
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
            <div className="grid grid-cols-[2.2fr_1fr_1fr_0.7fr_0.9fr] border-b border-[var(--line)] px-5 py-4 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              <span>Supplier</span>
              <span>Type</span>
              <span>Status</span>
              <span>Products</span>
              <span>Commission</span>
            </div>
            {rows.map((row) => (
              <div
                key={row.id}
                className="grid grid-cols-[2.2fr_1fr_1fr_0.7fr_0.9fr] items-center border-b border-[var(--line)] px-5 py-4 text-sm last:border-0"
              >
                <div className="min-w-0">
                  <Link
                    href={`/admin/suppliers/${row.id}`}
                    className="truncate font-bold transition hover:text-[var(--coral)]"
                  >
                    {row.name}
                  </Link>
                  <div className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {row.email ?? 'No contact email'} · {row.countryCode} · {row.currency}
                  </div>
                </div>
                <span>
                  <StatusBadge value={row.type} />
                </span>
                <span>
                  <StatusBadge value={row.status} />
                </span>
                <span className="font-semibold">{Number(row.productCount)}</span>
                <span className="text-[var(--muted)]">
                  {(row.commissionBps / 100).toFixed(1)}% · net {row.payoutDelayDays}d
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
