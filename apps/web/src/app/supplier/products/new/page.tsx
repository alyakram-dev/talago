import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { requireSupplier } from '@/lib/data/supplier';
import { AdminBar } from '../../../admin/_ui';
import { supplierDestinations } from '../actions';
import { ProductForm } from './product-form';

export const dynamic = 'force-dynamic';

export default async function NewSupplierProductPage() {
  await requireSupplier();
  const destinations = await supplierDestinations();

  return (
    <>
      <AdminBar
        title="New product"
        subtitle="Tell travellers what makes this experience worth their day."
        action={
          <Link
            href="/supplier/products"
            className="inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)]"
          >
            <ArrowLeft size={15} /> Back to products
          </Link>
        }
      />
      <div className="mx-auto max-w-3xl p-6 lg:p-10">
        <ProductForm destinations={destinations} />
      </div>
    </>
  );
}
