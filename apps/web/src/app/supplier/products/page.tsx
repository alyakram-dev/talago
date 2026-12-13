import { ExternalLink, PackagePlus } from 'lucide-react';
import Link from 'next/link';
import { requireSupplier, supplierProducts } from '@/lib/data/supplier';
import { AdminBar, EmptyState, relativeDate, StatusBadge } from '../../admin/_ui';

export const dynamic = 'force-dynamic';

const TYPE_LABEL: Record<string, string> = {
  experience: 'Experience',
  stay: 'Stay',
  transfer: 'Transfer',
};

export default async function SupplierProductsPage() {
  const { supplierId } = await requireSupplier();
  const items = await supplierProducts(supplierId);

  return (
    <>
      <AdminBar
        title="My products"
        subtitle="Experiences and stays you offer on TALAGO."
        action={
          <Link
            href="/supplier/products/new"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--coral)] px-4 py-2.5 text-sm font-bold text-white"
          >
            <PackagePlus size={16} /> New product
          </Link>
        }
      />
      <div className="p-6 lg:p-10">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-[var(--line)] bg-white">
            <EmptyState
              title="No products yet"
              hint="Add your first experience — our team reviews it before it goes live."
            />
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
            <table className="w-full text-sm">
              <thead className="bg-[#f7f8f8] text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Translations</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Updated</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {items.map((item) => (
                  <tr key={item.id} className="align-middle">
                    <td className="px-5 py-4">
                      <div className="font-bold">{item.slug}</div>
                      <div className="mt-0.5 text-xs text-[var(--muted)]">
                        {item.destinationName} ·{' '}
                        {item.durationMinutes ? `${Math.round(item.durationMinutes / 60)} h` : '—'}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[var(--muted)]">
                      {TYPE_LABEL[item.type] ?? item.type}
                    </td>
                    <td className="px-5 py-4 text-[var(--muted)]">
                      <span className="font-bold text-[var(--ink)]">
                        {Number(item.publishedTranslations)}
                      </span>{' '}
                      published / {Number(item.translations)} total
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge value={item.status} />
                    </td>
                    <td className="px-5 py-4 text-xs text-[var(--muted)]">
                      {relativeDate(item.updatedAt)}
                    </td>
                    <td className="px-5 py-4 text-end">
                      <Link
                        href={`/en/experiences/${item.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--coral)]"
                      >
                        Preview <ExternalLink size={13} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
