import { ArrowLeft, ExternalLink, ImageIcon, Languages } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { adminDestinations, getAdminProduct } from '@/lib/data/admin';
import { AdminBar, formatMoney, relativeDate, StatusBadge } from '../../_ui';
import { ProductEditForm } from '../edit-form';

export const dynamic = 'force-dynamic';

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, destinations] = await Promise.all([getAdminProduct(id), adminDestinations()]);
  if (!product) notFound();

  const adultPrices = product.options.flatMap((option) =>
    option.prices
      .filter((price) => price.audience === 'adult')
      .map((price) => ({ ...price, optionName: option.name })),
  );
  const storefrontPath = product.type === 'stay' ? 'stays' : 'experiences';

  return (
    <div>
      <AdminBar
        title={product.translation?.title ?? product.slug}
        subtitle={`${product.supplierName} · ${product.destinationName} · updated ${relativeDate(product.updatedAt)}`}
        action={
          <div className="flex items-center gap-3">
            <StatusBadge value={product.status} />
            {product.status === 'published' ? (
              <Link
                href={`/en/${storefrontPath}/${product.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-sm font-bold text-[var(--coral)]"
              >
                View live <ExternalLink size={14} />
              </Link>
            ) : null}
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)]"
            >
              <ArrowLeft size={15} /> Products
            </Link>
          </div>
        }
      />

      <div className="mx-auto grid max-w-6xl gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:p-10">
        <ProductEditForm product={product} destinations={destinations} />

        <aside className="space-y-6">
          <section className="rounded-2xl border border-[var(--line)] bg-white p-5">
            <h2 className="flex items-center gap-2 font-bold">
              <ImageIcon size={16} /> Media
            </h2>
            {product.media.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">No images yet.</p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {product.media.map((item) => (
                  <div key={item.id} className="relative overflow-hidden rounded-lg bg-[#e9eeee]">
                    <img src={item.url} alt="" className="h-24 w-full object-cover" />
                    {item.isCover ? (
                      <span className="absolute start-1 top-1 rounded bg-[var(--deep)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        Cover
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[var(--line)] bg-white p-5">
            <h2 className="font-bold">Options &amp; prices</h2>
            {product.options.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">No options yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {product.options.map((option) => (
                  <li key={option.id} className="rounded-xl border border-[var(--line)] p-3">
                    <div className="flex items-center justify-between text-sm font-semibold">
                      <span>{option.name}</span>
                      <span className="text-xs text-[var(--muted)]">
                        {option.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1 text-xs text-[var(--muted)]">
                      {option.prices.length === 0 ? (
                        <p>No prices</p>
                      ) : (
                        option.prices.map((price) => (
                          <div key={price.id} className="flex justify-between">
                            <span className="capitalize">
                              {price.audience} · per {price.per}
                            </span>
                            <span className="font-semibold text-[var(--ink)]">
                              {formatMoney(price.amountMinor, price.currency)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {adultPrices.length > 0 ? (
              <p className="mt-3 text-xs text-[var(--muted)]">
                The edit form updates the first option ({adultPrices[0]?.optionName}).
              </p>
            ) : null}
          </section>

          <section className="rounded-2xl border border-[var(--line)] bg-white p-5">
            <h2 className="flex items-center gap-2 font-bold">
              <Languages size={16} /> Translations
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {product.translations.length === 0 ? (
                <li className="text-[var(--muted)]">No translations yet.</li>
              ) : (
                product.translations.map((translation) => (
                  <li key={translation.locale} className="flex items-center justify-between gap-2">
                    <span className="min-w-0">
                      <span className="me-2 font-mono text-xs font-bold uppercase text-[var(--muted)]">
                        {translation.locale}
                      </span>
                      <span className="truncate">{translation.title}</span>
                    </span>
                    <StatusBadge value={translation.state} />
                  </li>
                ))
              )}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
