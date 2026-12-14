'use client';

import { BadgePercent, Plus } from 'lucide-react';
import { useActionState, useState } from 'react';
import { type CouponFormState, createCouponAction } from './actions';

const field =
  'w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--deep)]';

export function CouponForm() {
  const [state, action, pending] = useActionState<CouponFormState, FormData>(
    createCouponAction,
    {},
  );
  const [type, setType] = useState('percent');
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-dark">
        <Plus size={16} /> New coupon
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
      <h2 className="flex items-center gap-2 font-bold">
        <BadgePercent size={17} className="text-[var(--coral)]" /> New discount code
      </h2>
      {state.ok ? (
        <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          Coupon created and active.
        </p>
      ) : null}
      {state.error ? (
        <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      ) : null}

      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Code *</span>
          <input name="code" required placeholder="WELCOME10" className={`${field} uppercase`} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Type</span>
          <select
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className={field}
          >
            <option value="percent">Percent off</option>
            <option value="fixed">Fixed amount off</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">
            {type === 'percent' ? 'Percent (1–100)' : 'Amount'}
          </span>
          <input
            name="value"
            type="number"
            min="1"
            step={type === 'percent' ? '1' : '0.01'}
            required
            className={field}
          />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Applies to</span>
          <select name="scope" className={field}>
            <option value="all">Whole basket</option>
            <option value="experiences">Experiences only</option>
            <option value="stays">Stays only</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Currency (fixed codes)</span>
          <input name="currency" maxLength={3} defaultValue="EUR" className={field} />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Minimum basket</span>
          <input
            name="minSubtotal"
            type="number"
            min="0"
            step="0.01"
            defaultValue="0"
            className={field}
          />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Usage limit (optional)</span>
          <input
            name="maxRedemptions"
            type="number"
            min="0"
            placeholder="unlimited"
            className={field}
          />
        </label>
        <label className="block text-sm font-medium">
          <span className="mb-1.5 block text-[var(--muted)]">Valid until (optional)</span>
          <input name="validUntil" type="date" className={field} />
        </label>
        <label className="block text-sm font-medium sm:col-span-2">
          <span className="mb-1.5 block text-[var(--muted)]">Description</span>
          <input name="description" placeholder="Spring campaign — 10% off" className={field} />
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={pending} className="btn btn-dark disabled:opacity-60">
            {pending ? 'Creating…' : 'Create coupon'}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-sm font-semibold text-[var(--muted)]"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
