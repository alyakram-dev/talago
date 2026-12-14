'use client';

import { CircleCheck } from 'lucide-react';
import { useActionState } from 'react';
import { type SupplierFormState, updateSupplierAction } from '../actions';

const field =
  'w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--deep)]';

export type SupplierDefaults = {
  id: string;
  name: string;
  type: string;
  status: string;
  legalName: string | null;
  taxId: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  countryCode: string;
  currency: string;
  commissionBps: number;
  payoutDelayDays: number;
  contractSignedAt: Date | null;
  notes: string | null;
};

export function SupplierEditForm({ supplier }: { supplier: SupplierDefaults }) {
  const [state, action, pending] = useActionState<SupplierFormState, FormData>(
    updateSupplierAction,
    {},
  );

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="id" value={supplier.id} />

      {state.ok ? (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CircleCheck size={16} /> Saved. Changes are live on the supplier record.
        </p>
      ) : null}
      {state.error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Supplier name *</span>
          <input name="name" required defaultValue={supplier.name} className={field} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Legal name</span>
          <input name="legalName" defaultValue={supplier.legalName ?? ''} className={field} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Type</span>
          <select name="type" defaultValue={supplier.type} className={field}>
            <option value="direct">Direct partner</option>
            <option value="own">TALAGO own inventory</option>
            <option value="api_feed">API feed</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Status</span>
          <select name="status" defaultValue={supplier.status} className={field}>
            <option value="pending">Pending review</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Contact email</span>
          <input name="email" type="email" defaultValue={supplier.email ?? ''} className={field} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Phone</span>
          <input name="phone" defaultValue={supplier.phone ?? ''} className={field} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Website</span>
          <input
            name="website"
            defaultValue={supplier.website ?? ''}
            placeholder="https://"
            className={field}
          />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Tax / registration ID</span>
          <input name="taxId" defaultValue={supplier.taxId ?? ''} className={field} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Country code</span>
          <input
            name="countryCode"
            maxLength={2}
            defaultValue={supplier.countryCode}
            className={field}
          />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Settlement currency</span>
          <input name="currency" maxLength={3} defaultValue={supplier.currency} className={field} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Commission %</span>
          <input
            name="commissionPercent"
            type="number"
            min="0"
            max="60"
            step="0.1"
            defaultValue={(supplier.commissionBps / 100).toFixed(1)}
            className={field}
          />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Payout delay (days)</span>
          <input
            name="payoutDelayDays"
            type="number"
            min="0"
            max="90"
            defaultValue={supplier.payoutDelayDays}
            className={field}
          />
        </label>
      </div>

      <label className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[#f9faf9] px-4 py-3 text-sm">
        <input
          type="checkbox"
          name="contractSigned"
          defaultChecked={Boolean(supplier.contractSignedAt)}
          className="h-4 w-4 accent-[var(--deep)]"
        />
        Contract signed
        {supplier.contractSignedAt ? (
          <span className="text-xs text-[var(--muted)]">
            ({new Date(supplier.contractSignedAt).toISOString().slice(0, 10)})
          </span>
        ) : null}
      </label>

      <label className="block text-sm font-medium">
        <span className="mb-1.5 block text-[var(--muted)]">Internal notes</span>
        <textarea name="notes" rows={4} defaultValue={supplier.notes ?? ''} className={field} />
      </label>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-dark disabled:opacity-60">
          {pending ? 'Saving…' : 'Save supplier'}
        </button>
        <a href="/admin/suppliers" className="text-sm font-semibold text-[var(--muted)]">
          Back to suppliers
        </a>
      </div>
    </form>
  );
}
