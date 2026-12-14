'use client';

import { CircleCheck } from 'lucide-react';
import { useActionState, useState } from 'react';
import type { SupplierPayoutRow } from '@/lib/data/payouts';
import { type PayoutFormState, recordPayoutAction } from './actions';

const field =
  'w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--deep)]';

export function PayoutForm({ suppliers }: { suppliers: SupplierPayoutRow[] }) {
  const [state, action, pending] = useActionState<PayoutFormState, FormData>(
    recordPayoutAction,
    {},
  );
  const [supplierId, setSupplierId] = useState(suppliers[0]?.supplierId ?? '');
  const selected = suppliers.find((row) => row.supplierId === supplierId);

  return (
    <div className="card p-6">
      <h2 className="font-bold">Record a payout</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Log a bank transfer or agreed settlement with a supplier.
      </p>
      {state.ok ? (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CircleCheck size={16} /> Payout recorded.
        </p>
      ) : null}
      {state.error ? (
        <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      ) : null}

      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Supplier</span>
          <select
            name="supplierId"
            value={supplierId}
            onChange={(event) => setSupplierId(event.target.value)}
            className={field}
          >
            {suppliers.map((row) => (
              <option key={row.supplierId} value={row.supplierId}>
                {row.name} ({row.currency})
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Status</span>
          <select name="status" defaultValue="paid" className={field}>
            <option value="paid">Paid</option>
            <option value="in_transit">In transit</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">
            Amount{selected ? ` (${selected.currency})` : ''}
          </span>
          <input
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            required
            placeholder={selected ? (selected.balanceMinor / 100).toFixed(2) : '0.00'}
            className={field}
          />
        </label>
        <input type="hidden" name="currency" value={selected?.currency ?? 'EUR'} />
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Period start</span>
          <input name="periodStart" type="date" className={field} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Period end</span>
          <input name="periodEnd" type="date" className={field} />
        </label>
        <div className="sm:col-span-2">
          <button type="submit" disabled={pending} className="btn btn-dark disabled:opacity-60">
            {pending ? 'Saving…' : 'Record payout'}
          </button>
        </div>
      </form>
    </div>
  );
}
