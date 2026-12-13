'use client';

import { useActionState } from 'react';
import { createSupplierAction, type SupplierFormState } from '../actions';

const initial: SupplierFormState = {};

const fieldClass =
  'w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--deep)]';

export function SupplierForm() {
  const [state, action, pending] = useActionState(createSupplierAction, initial);

  if (state.ok) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <h2 className="text-lg font-bold text-emerald-900">Supplier created</h2>
        <p className="mt-2 text-sm text-emerald-800">
          The supplier was added in <b>pending</b> status. Review the contract and activate it from
          the suppliers list.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <a
            href="/admin/suppliers"
            className="rounded-xl bg-[var(--deep)] px-4 py-2.5 text-sm font-bold text-white"
          >
            Back to suppliers
          </a>
          <a
            href="/admin/suppliers/new"
            className="rounded-xl border border-emerald-300 px-4 py-2.5 text-sm font-bold text-emerald-800"
          >
            Add another
          </a>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Supplier name *</span>
          <input name="name" required className={fieldClass} placeholder="Red Sea Divers" />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Type</span>
          <select name="type" className={fieldClass} defaultValue="direct">
            <option value="direct">Direct partner</option>
            <option value="own">TALAGO own inventory</option>
            <option value="api_feed">API feed</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Contact email</span>
          <input
            name="email"
            type="email"
            className={fieldClass}
            placeholder="partner@example.com"
          />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Phone</span>
          <input name="phone" className={fieldClass} placeholder="+20 100 000 0000" />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Country code</span>
          <input name="countryCode" className={fieldClass} defaultValue="EG" maxLength={2} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Settlement currency</span>
          <input name="currency" className={fieldClass} defaultValue="EUR" maxLength={3} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Commission %</span>
          <input
            name="commissionPercent"
            type="number"
            min={0}
            max={60}
            step="0.5"
            defaultValue={20}
            className={fieldClass}
          />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Payout delay (days)</span>
          <input
            name="payoutDelayDays"
            type="number"
            min={0}
            max={90}
            defaultValue={7}
            className={fieldClass}
          />
        </label>
      </div>

      {state.error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      ) : null}

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-[var(--coral)] px-5 py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? 'Saving…' : 'Create supplier'}
        </button>
        <a href="/admin/suppliers" className="text-sm text-[var(--muted)] hover:underline">
          Cancel
        </a>
      </div>
    </form>
  );
}
