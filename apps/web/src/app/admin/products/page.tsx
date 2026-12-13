import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { listAllProducts } from '@/lib/data/admin';
import { AdminBar, EmptyState, formatMoney, relativeDate, StatusBadge } from '../_ui';
import { translateOptions } from './actions';
import { TranslatePanel } from './translate-panel';

export const dynamic = 'force-dynamic';

const TYPE_LABEL: Record<string, string> = {
  experience: 'Experience',
  stay: 'Stay',
  transfer: 'Transfer',
};

export default async function AdminProducts() {
  const [items, targetLocales] = await Promise.all([listAllProducts(), translateOptions()]);
  const published = items.filter((p) => p.status === 'published').length;
  const pending = items.filter((p) => p.status === 'pending_review').length;

  return (
    <div>
      <AdminBar
        title="Products"
        subtitle={`${items.length} products · ${published} published · ${pending} awaiting review`}
      />
      <div className="p-6 lg:p-10">
        <TranslatePanel
          products={items.map((item) => ({ id: item.id, title: item.title }))}
          locales={targetLocales}
        />
        {items.length === 0 ? (
          <EmptyState
            title="No products yet"
            hint="Create your first product or invite a supplier to add theirs."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-[#f7f8f8] text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Translations</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">From</th>
                  <th className="px-5 py-3 font-semibold">Updated</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#fafbfa]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt=""
                            className="h-11 w-14 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="h-11 w-14 rounded-lg bg-[#e9eeee]" />
                        )}
                        <div className="min-w-0">
                          <div className="max-w-[260px] truncate font-bold">{item.title}</div>
                          <div className="mt-0.5 text-xs text-[var(--muted)]">
                            {item.destinationName} · {item.supplierName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[var(--muted)]">
                      {TYPE_LABEL[item.type] ?? item.type}
                    </td>
                    <td className="px-5 py-4 text-[var(--muted)]">
                      <b className="text-[var(--ink)]">{item.publishedTranslations}</b> live /{' '}
                      {item.translations} total
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge value={item.status} />
                    </td>
                    <td className="px-5 py-4 font-bold">
                      {item.priceMinor > 0 ? formatMoney(item.priceMinor, item.currency) : '—'}
                    </td>
                    <td className="px-5 py-4 text-xs text-[var(--muted)]">
                      {relativeDate(item.updatedAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-3">
                        <Link
                          href={`/admin/products/${item.id}`}
                          className="text-xs font-bold text-[var(--deep)]"
                        >
                          Edit
                        </Link>
                        {item.status === 'published' ? (
                          <Link
                            href={`/en/${item.type === 'stay' ? 'stays' : 'experiences'}/${item.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--coral)]"
                          >
                            Preview <ExternalLink size={13} />
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
