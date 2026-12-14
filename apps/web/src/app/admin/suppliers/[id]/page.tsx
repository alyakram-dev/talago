import {
  ArrowLeft,
  CalendarDays,
  CircleDollarSign,
  PackageSearch,
  WalletCards,
} from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAdminSupplier } from '@/lib/data/admin';
import { AdminBar, formatMoney, StatCard, StatusBadge } from '../../_ui';
import { SupplierEditForm } from './edit-form';

export const dynamic = 'force-dynamic';

export default async function AdminSupplierDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supplier = await getAdminSupplier(id);
  if (!supplier) notFound();

  return (
    <div>
      <AdminBar
        title={supplier.name}
        subtitle={`${supplier.type} · ${supplier.countryCode} · ${supplier.currency}`}
        action={
          <Link
            href="/admin/suppliers"
            className="inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)]"
          >
            <ArrowLeft size={15} /> All suppliers
          </Link>
        }
      />
      <div className="p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Status"
            value={<StatusBadge value={supplier.status} />}
            icon={CalendarDays}
          />
          <StatCard
            label="Products"
            value={String(Number(supplier.productCount))}
            icon={PackageSearch}
          />
          <StatCard
            label="Paid bookings"
            value={String(Number(supplier.bookingCount))}
            icon={WalletCards}
          />
          <StatCard
            label="Gross revenue"
            value={formatMoney(Number(supplier.revenueMinor), supplier.currency)}
            hint={`Commission ${(supplier.commissionBps / 100).toFixed(1)}%`}
            icon={CircleDollarSign}
          />
        </div>

        <div className="mt-8 max-w-4xl rounded-2xl border border-[var(--line)] bg-white p-6 lg:p-8">
          <h2 className="text-lg font-bold">Partner record</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Commission, payout terms and status changes affect every product from this supplier.
          </p>
          <div className="mt-6">
            <SupplierEditForm
              supplier={{
                id: supplier.id,
                name: supplier.name,
                type: supplier.type,
                status: supplier.status,
                legalName: supplier.legalName,
                taxId: supplier.taxId,
                email: supplier.email,
                phone: supplier.phone,
                website: supplier.website,
                countryCode: supplier.countryCode,
                currency: supplier.currency,
                commissionBps: supplier.commissionBps,
                payoutDelayDays: supplier.payoutDelayDays,
                contractSignedAt: supplier.contractSignedAt,
                notes: supplier.notes,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
